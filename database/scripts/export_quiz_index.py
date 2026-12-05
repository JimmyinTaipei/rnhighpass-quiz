"""把刷題頁算題數要用的「題目索引」從 public/content-data/ 靜態內容匯出成靜態檔。

刷題頁一改條件就要即時顯示「符合 N 題」(仿後醫)。如果每次都查 Supabase，
3,000 人使用時流量會吃掉免費額度，所以改成部署時一起放上 Cloudflare 的靜態檔：
每題只有「題目 ID、章節、梯次」三個欄位，不含題幹、選項、答案與詳解。

S1 P3 起改讀 public/content-data/（由 export_static_content.py --from-source 產生），
完全不連資料庫，0020 刪欄後照常運作。
章節的算法與 getQuestionsForScope(src/lib/content/static-source.ts) 一致：走 topics.chapter_id(主章)。

輸出：
    public/quiz-index.json         {"sittings": [...], "subjects": {科目 id: [[題目 id, 章節 id, 梯次序號], ...]}}
    src/data/quiz-index-version.ts  內容雜湊，前端用來避開瀏覽器快取

什麼時候要重跑：新梯次匯入、題目改章節之後(透過 export_all_static.sh，先跑 export_static_content.py)

用法(在 rnhighpass-quiz/ 底下)：
    database/.venv/bin/python database/scripts/export_quiz_index.py
"""

from __future__ import annotations

import hashlib
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from lib.collation import en_us_sort_key  # noqa: E402

PROJECT_ROOT = Path(__file__).resolve().parents[2]
CONTENT_DIR = PROJECT_ROOT / "public" / "content-data"
OUT_JSON = PROJECT_ROOT / "public" / "quiz-index.json"
OUT_VERSION = PROJECT_ROOT / "src" / "data" / "quiz-index-version.ts"


def sitting_key(sitting: str, makeup: bool) -> str:
    # 與 src/lib/sitting-filter.ts 的 sittingKey 一致：補考加 m
    return f"{sitting}m" if makeup else sitting


def main() -> None:
    meta_path = CONTENT_DIR / "meta.json"
    if not meta_path.exists():
        raise FileNotFoundError("找不到 public/content-data/meta.json，請先執行 export_static_content.py")
    meta = json.loads(meta_path.read_text(encoding="utf-8"))
    chapter_subject = {int(c["id"]): c["subject_id"] for c in meta["chapters"]}

    rows: list[tuple[str, str, int, str, bool]] = []
    for ch in meta["chapters"]:
        cid = int(ch["id"])
        ch_file = CONTENT_DIR / "chapters" / f"{cid}.json"
        if not ch_file.exists():
            continue
        ch_data = json.loads(ch_file.read_text(encoding="utf-8"))
        subject_id = chapter_subject[cid]
        for q in ch_data["questions"]:
            rows.append((subject_id, q["id"], cid, q["exam_sitting"], bool(q["is_makeup"])))

    rows.sort(key=lambda r: (en_us_sort_key(r[0]), en_us_sort_key(r[1])))

    sittings = sorted({sitting_key(s, m) for _, _, _, s, m in rows})
    index = {k: i for i, k in enumerate(sittings)}
    subjects: dict[str, list] = {}
    for subject_id, qid, chapter_id, sitting, makeup in rows:
        subjects.setdefault(subject_id, []).append([qid, chapter_id, index[sitting_key(sitting, makeup)]])

    payload = json.dumps({"sittings": sittings, "subjects": subjects}, ensure_ascii=False, separators=(",", ":"))
    OUT_JSON.write_text(payload + "\n", encoding="utf-8")
    digest = hashlib.sha256(payload.encode("utf-8")).hexdigest()[:10]
    OUT_VERSION.write_text(
        "// 由 database/scripts/export_quiz_index.py 產生，不要手改\n"
        f'export const QUIZ_INDEX_VERSION = "{digest}";\n',
        encoding="utf-8",
    )
    total = sum(len(v) for v in subjects.values())
    print(f"{total} 題、{len(subjects)} 科、{len(sittings)} 個梯次 → {OUT_JSON.relative_to(PROJECT_ROOT)}({OUT_JSON.stat().st_size / 1024:.0f} KB)")
    for s, items in subjects.items():
        print(f"  {s}: {len(items)}")


if __name__ == "__main__":
    main()
