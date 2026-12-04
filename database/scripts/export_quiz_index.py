"""把刷題頁算題數要用的「題目索引」從 Supabase 匯出成靜態檔。

刷題頁一改條件就要即時顯示「符合 N 題」(仿後醫)。如果每次都查 Supabase，
3,000 人使用時流量會吃掉免費額度，所以改成部署時一起放上 Cloudflare 的靜態檔：
每題只有「題目 ID、章節、梯次」三個欄位，不含題幹、選項、答案與詳解。

章節的算法與 getQuestionsForScope(src/lib/data.ts)一致：走 topics.chapter_id(主章)。

輸出：
    public/quiz-index.json         {"sittings": [...], "subjects": {科目 id: [[題目 id, 章節 id, 梯次序號], ...]}}
    src/data/quiz-index-version.ts  內容雜湊，前端用來避開瀏覽器快取

什麼時候要重跑：新梯次匯入、題目改章節之後(docs/new-sitting-import.md 的最後一步)

用法(在 database/ 底下)：
    .venv/bin/python scripts/export_quiz_index.py
"""

import hashlib
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from lib.db import get_connection  # noqa: E402

PROJECT_ROOT = Path(__file__).resolve().parents[2]
OUT_JSON = PROJECT_ROOT / "public" / "quiz-index.json"
OUT_VERSION = PROJECT_ROOT / "src" / "data" / "quiz-index-version.ts"

SQL = """
    select c.subject_id, q.id, t.chapter_id, q.exam_sitting, q.is_makeup
    from questions q
    join topics t on t.id = q.topic_id
    join chapters c on c.id = t.chapter_id
    order by c.subject_id, q.id
"""


def sitting_key(sitting: str, makeup: bool) -> str:
    # 與 src/lib/sitting-filter.ts 的 sittingKey 一致：補考加 m
    return f"{sitting}m" if makeup else sitting


def main() -> None:
    with get_connection() as conn, conn.cursor() as cur:
        cur.execute(SQL)
        rows = cur.fetchall()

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
