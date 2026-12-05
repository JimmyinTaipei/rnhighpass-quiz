"""把搜尋頁要用的「本機搜尋包」從 public/content-data/ 靜態內容匯出成靜態檔(2026-12-04 搜尋整合)。

搜尋頁改成在瀏覽器的 Web Worker 裡查(仿後醫)：第一次搜尋時下載該科的包，之後全部在裝置上比對，
Supabase 不再承受搜尋量(3,000 人考前同時搜尋時，ilike 全表掃描會拖慢整個資料庫)。
靜態檔放 Cloudflare 靜態資產，不算 Worker 請求、也不算 Supabase 流量。

S1 P3 起改讀 public/content-data/（由 export_static_content.py --from-source 產生），
完全不連資料庫，0020 刪欄刪表後照常運作。

輸出(public/search-data/)：
    q-<科目序號>.json   題目：題號、來源、章節、梯次、題幹、選項、答案、詳解各欄(展開題目直接用，不再查資料庫)
    notes.json          章節筆記：卡片標題＋條目純文字
    tables.json         比較表：標題、說明、表頭、內容，以及歸屬科目與章節(同 src/lib/table-placement.ts)
    src/data/search-meta.json         科目、章節名稱、梯次清單(畫面顯示用，打包進前端，不用另外下載)
    src/data/search-index-version.ts  各檔內容雜湊，前端用來避開瀏覽器快取

知識庫的搜尋包沿用 public/knowledge-data/search.json(node scripts/build-knowledge.mjs 產生)。
章節的算法與 export_quiz_index.py 一致：走 topics.chapter_id(主章)。

什麼時候要重跑：新梯次匯入、題目改章節或改詳解、筆記或比較表改過之後(透過 export_all_static.sh)

用法(在 rnhighpass-quiz/ 底下)：
    database/.venv/bin/python database/scripts/export_search_index.py
"""

from __future__ import annotations

import gzip
import hashlib
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from lib.collation import en_us_sort_key  # noqa: E402

PROJECT_ROOT = Path(__file__).resolve().parents[2]
CONTENT_DIR = PROJECT_ROOT / "public" / "content-data"
OUT_DIR = PROJECT_ROOT / "public" / "search-data"
OUT_VERSION = PROJECT_ROOT / "src" / "data" / "search-index-version.ts"
OUT_META = PROJECT_ROOT / "src" / "data" / "search-meta.json"
UNCATEGORIZED = "uncategorized"  # 與 src/lib/notebook.ts 的 UNCATEGORIZED 一致


def sitting_key(sitting: str, makeup: bool) -> str:
    return f"{sitting}m" if makeup else sitting


def dump(obj) -> str:
    return json.dumps(obj, ensure_ascii=False, separators=(",", ":"))


def write(name: str, payload: str, versions: dict, sizes: list) -> None:
    path = OUT_DIR / name
    path.write_text(payload, encoding="utf-8")
    raw = payload.encode("utf-8")
    versions[name] = hashlib.sha256(raw).hexdigest()[:10]
    sizes.append((name, len(raw), len(gzip.compress(raw, 9))))


def place_tables(tables, counts, chapters, subjects):
    """同 src/lib/table-placement.ts 的 placeTables：引用題數最多的章節是主章，其他有引用的是次章"""
    chapter_by_id = {c[0]: c for c in chapters}
    subject_order = {s[0]: s[2] for s in subjects}

    def rank(chapter_id):
        c = chapter_by_id.get(chapter_id)
        if not c:
            return float("inf")
        return subject_order.get(c[1], 99) * 10_000 + c[4]

    by_table: dict[str, list] = {}
    for table_id, chapter_id, n in counts:
        if chapter_id in chapter_by_id:
            by_table.setdefault(table_id, []).append((chapter_id, n))
    placed = {}
    for table_id, _title, subject_id in tables:
        refs = sorted(by_table.get(table_id, []), key=lambda r: (-r[1], rank(r[0])))
        primary = refs[0] if refs else None
        placed[table_id] = (
            chapter_by_id[primary[0]][1] if primary else (subject_id or UNCATEGORIZED),
            [r[0] for r in refs],
        )
    return placed


def main() -> None:
    meta_path = CONTENT_DIR / "meta.json"
    tables_path = CONTENT_DIR / "tables.json"
    if not meta_path.exists() or not tables_path.exists():
        raise FileNotFoundError("找不到 public/content-data/ 靜態檔，請先執行 export_static_content.py")

    meta_raw = json.loads(meta_path.read_text(encoding="utf-8"))
    tables_raw = json.loads(tables_path.read_text(encoding="utf-8"))["tables"]

    subjects = sorted(
        [(s["id"], s["name"], int(s["order_index"])) for s in meta_raw["subjects"]],
        key=lambda s: s[2],
    )
    chapters = sorted(
        [(int(c["id"]), c["subject_id"], c["chapter_no"], c["title"], int(c["order_index"])) for c in meta_raw["chapters"]],
        key=lambda c: (en_us_sort_key(c[1]), c[4]),
    )
    chapter_subject = {c[0]: c[1] for c in chapters}

    questions = []
    cards = []
    for cid, subject_id, *_ in chapters:
        ch_file = CONTENT_DIR / "chapters" / f"{cid}.json"
        if not ch_file.exists():
            continue
        ch_data = json.loads(ch_file.read_text(encoding="utf-8"))
        for q in ch_data["questions"]:
            questions.append((
                subject_id,
                q["id"],
                q["source_text"],
                cid,
                q["exam_sitting"],
                bool(q["is_makeup"]),
                q["stem"],
                q["option_a"],
                q["option_b"],
                q["option_c"],
                q["option_d"],
                q["answer"],
                q["key_point"],
                q["correct_reason"],
                q["wrong_options_reason"],
                q["extra_notes"],
                q["explanation_text"],
            ))
        for card in ch_data["cards"]:
            if card.get("chapter_id") is not None:
                cards.append((
                    card["node_id"],
                    card["card_title"],
                    int(card["chapter_id"]),
                    card["subject_id"],
                    card.get("bullets", []),
                ))

    questions.sort(key=lambda r: (en_us_sort_key(r[0]), en_us_sort_key(r[1])))
    cards.sort(key=lambda c: en_us_sort_key(c[0]))

    tables = sorted(
        [
            (t["id"], t["title"], t["reason"], t["headers"], t["rows"], t["subject_id"])
            for t in tables_raw
        ],
        key=lambda t: en_us_sort_key(t[0]),
    )
    counts = [
        (r["table_id"], int(r["chapter_id"]), int(r["question_count"]))
        for r in meta_raw.get("table_chapter_counts", [])
    ]

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    versions: dict[str, str] = {}
    sizes: list = []

    sittings = sorted({sitting_key(s, m) for _, _, _, _, s, m, *_ in questions})
    sitting_index = {k: i for i, k in enumerate(sittings)}
    subject_file = {s[0]: f"q-{s[2]:02d}.json" for s in subjects}

    # 題目：每科一包。詳解四欄都有時不另存 explanation_text(搜尋時由四欄接起來，內容相同)
    by_subject: dict[str, list] = {}
    for (subject_id, qid, source, chapter_id, sitting, makeup, stem, a, b, c, d, answer,
         key_point, correct, wrong, extra, explanation) in questions:
        split = [key_point, correct, wrong, extra]
        by_subject.setdefault(subject_id, []).append([
            qid, source, chapter_id, sitting_index[sitting_key(sitting, makeup)],
            stem or "", a or "", b or "", c or "", d or "", answer or "",
            *[x or "" for x in split],
            "" if any(split) else (explanation or ""),
        ])
    counts_by_subject = {}
    for subject_id, rows in by_subject.items():
        write(subject_file[subject_id], dump(rows), versions, sizes)
        counts_by_subject[subject_id] = len(rows)

    # 章節筆記：一張卡一筆(標題＋條目接起來)
    notes = [
        [node_id, title, chapter_id, subject_id, "\n".join(b or "" for b in bullets)]
        for node_id, title, chapter_id, subject_id, bullets in cards
    ]
    write("notes.json", dump(notes), versions, sizes)

    # 比較表：歸屬同比較表頁(主章、次章)，一張表一筆
    placed = place_tables([(t[0], t[1], t[5]) for t in tables], counts, chapters, subjects)
    table_rows = []
    for table_id, title, reason, headers, rows, _subject in tables:
        subject_id, chapter_ids = placed[table_id]
        cells = [" · ".join(str(x) for x in row) for row in (rows or [])]
        table_rows.append([table_id, title, subject_id, chapter_ids, reason or "", " · ".join(headers or []), "\n".join(cells)])
    write("tables.json", dump(table_rows), versions, sizes)

    meta = {
        "subjects": [[s[0], s[1], subject_file[s[0]], counts_by_subject.get(s[0], 0)] for s in subjects if s[0] in by_subject],
        "chapters": {str(c[0]): [c[1], c[2], c[3]] for c in chapters},
        "sittings": sittings,
    }
    OUT_META.write_text(dump(meta) + "\n", encoding="utf-8")

    OUT_VERSION.write_text(
        "// 由 database/scripts/export_search_index.py 產生，不要手改\n"
        f"export const SEARCH_INDEX_VERSIONS: Record<string, string> = {json.dumps(versions, ensure_ascii=False, indent=2)};\n",
        encoding="utf-8",
    )

    total_raw = sum(s[1] for s in sizes)
    total_gz = sum(s[2] for s in sizes)
    print(f"{len(questions)} 題、{len(notes)} 則筆記、{len(table_rows)} 張比較表 → {OUT_DIR.relative_to(PROJECT_ROOT)}")
    for name, raw, gz in sizes:
        print(f"  {name:12} {raw / 1024:7.0f} KB(壓縮後 {gz / 1024:5.0f} KB)")
    print(f"  合計         {total_raw / 1024:7.0f} KB(壓縮後 {total_gz / 1024:5.0f} KB)")


if __name__ == "__main__":
    main()
