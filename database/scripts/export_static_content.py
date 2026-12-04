"""把網站讀取題目、章節、標籤、比較表、考點筆記所需的靜態 JSON 從 Supabase 匯出。

對應規格：docs/specs/s1-static-content.md 第四節、第五節 P1。
P1 先從 Supabase 唯讀匯出（D6），保證輸出與線上資料庫逐字相同；P3 再改為直接讀分章題本。

輸出目錄：public/content-data/
  - meta.json                subjects、chapters、exam_groups、exam_papers、topics、三個題數 view、sittings
  - papers/<考卷>.json        每份考卷的完整題目（questions 全部欄位 + tags、chapters、table_ids、images）
  - chapters/<chapter_id>.json 該章 topics、主章題目、跨章收錄題（加速章節頁讀取）、考點筆記（cards + bullets）
  - tables.json              全部比較表（tables_ 全部欄位 + question_ids）
  - tags.json                疾病標籤（dz）→ 題號清單、Postgres 排序順序、limit 1000 標籤樣本
  - version.json             匯出時間、各檔 SHA-256 雜湊、題數與各類筆數（內容沒變時逐位元穩定，D7）

用法（在 rnhighpass-quiz/ 底下）：
    database/.venv/bin/python database/scripts/export_static_content.py
"""

from __future__ import annotations

import hashlib
import json
import sys
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from lib.db import get_connection  # noqa: E402

PROJECT_ROOT = Path(__file__).resolve().parents[2]
OUT_DIR = PROJECT_ROOT / "public" / "content-data"
CROSS_PLACEMENT_FILE = PROJECT_ROOT / "src" / "data" / "cross-placement.json"
MAX_SINGLE_FILE_BYTES = 5 * 1024 * 1024  # 規格第四節規則 2：單檔不超過 5 MB


def paper_of(question_id: str) -> str:
    """規格第四節規則 1：考卷＝題號最後一個 '_' 之前的部分（如 105-1_FA_073 → 105-1_FA）。"""
    idx = question_id.rfind("_")
    if idx <= 0:
        raise ValueError(f"題號格式異常（找不到 '_'）：{question_id}")
    return question_id[:idx]


def sitting_key(exam_sitting: str, is_makeup: bool) -> str:
    """與 src/lib/sitting-filter.ts 的 sittingKey 一致：補考加 m。"""
    return f"{exam_sitting}m" if is_makeup else exam_sitting


def dump_compact(obj: object) -> str:
    """穩定、精簡 JSON（鍵排序、無多餘空白、結尾換行；D7）。"""
    return json.dumps(obj, ensure_ascii=False, sort_keys=True, separators=(",", ":")) + "\n"


def dump_pretty(obj: object) -> str:
    """穩定、可讀 JSON（給 version.json 用；D7）。"""
    return json.dumps(obj, ensure_ascii=False, sort_keys=True, indent=2) + "\n"


def load_cross_placement() -> dict[str, dict[str, list[str]]]:
    if not CROSS_PLACEMENT_FILE.exists():
        return {}
    return json.loads(CROSS_PLACEMENT_FILE.read_text(encoding="utf-8"))


def write_if_changed(path: Path, content: str) -> tuple[int, str]:
    raw = content.encode("utf-8")
    if len(raw) > MAX_SINGLE_FILE_BYTES:
        raise RuntimeError(
            f"單檔超過 5 MB 上限：{path.relative_to(PROJECT_ROOT)} = {len(raw) / (1024 * 1024):.2f} MB"
        )
    digest = hashlib.sha256(raw).hexdigest()
    path.parent.mkdir(parents=True, exist_ok=True)
    if not path.exists() or path.read_bytes() != raw:
        path.write_bytes(raw)
    return len(raw), digest


def remove_stale_json(directory: Path, expected_names: set[str]) -> int:
    removed = 0
    if not directory.exists():
        return 0
    for existing in sorted(directory.glob("*.json")):
        if existing.name not in expected_names:
            existing.unlink()
            removed += 1
    return removed


def fetch_json_rows(cur, sql: str) -> list[dict]:
    cur.execute(sql)
    return [row[0] for row in cur.fetchall()]


def main() -> None:
    conn = get_connection()
    # 嚴格唯讀，絕不對正式資料庫寫入；UTC 與 PostgREST 一致，確保 timestamptz 序列化逐字相同
    conn.set_session(readonly=True, autocommit=True)
    try:
        with conn.cursor() as cur:
            cur.execute("SET TIME ZONE 'UTC'")

            subjects = fetch_json_rows(
                cur,
                "SELECT row_to_json(t) FROM (SELECT * FROM subjects ORDER BY order_index, id) t",
            )
            chapters = fetch_json_rows(
                cur,
                "SELECT row_to_json(t) FROM (SELECT * FROM chapters ORDER BY subject_id, order_index, id) t",
            )
            exam_groups = fetch_json_rows(
                cur,
                "SELECT row_to_json(t) FROM (SELECT * FROM exam_groups ORDER BY id) t",
            )
            exam_papers = fetch_json_rows(
                cur,
                "SELECT row_to_json(t) FROM ("
                "  SELECT exam_sitting, exam_group_id, is_makeup, question_count"
                "  FROM exam_papers"
                "  ORDER BY exam_sitting, is_makeup, exam_group_id"
                ") t",
            )
            topics = fetch_json_rows(
                cur,
                "SELECT row_to_json(t) FROM (SELECT * FROM topics ORDER BY chapter_id, order_index, id) t",
            )

            cur.execute(
                "SELECT chapter_id, question_count FROM chapter_question_counts ORDER BY chapter_id"
            )
            chapter_question_counts = [[int(cid), int(cnt)] for cid, cnt in cur.fetchall()]

            cur.execute(
                "SELECT chapter_id, card_count FROM chapter_card_counts ORDER BY chapter_id"
            )
            chapter_card_counts = [[int(cid), int(cnt)] for cid, cnt in cur.fetchall()]

            cur.execute(
                "SELECT table_id, chapter_id, question_count FROM table_chapter_counts"
                " ORDER BY table_id, chapter_id"
            )
            table_chapter_counts = [
                {"chapter_id": int(cid), "question_count": int(cnt), "table_id": tid}
                for tid, cid, cnt in cur.fetchall()
            ]

            # 照 Postgres 預設 en_US.UTF-8 排序取全部題目（與 data.ts 的 .order("id") 完全一致）
            questions = fetch_json_rows(
                cur,
                "SELECT row_to_json(t) FROM (SELECT * FROM questions ORDER BY id) t",
            )

            # question_tags 照插入序 id 排序（與分章題本原始標籤順序及 Postgres Bitmap Heap Scan 一致）
            all_tags = fetch_json_rows(
                cur,
                "SELECT row_to_json(t) FROM ("
                "  SELECT * FROM question_tags ORDER BY id"
                ") t",
            )

            # 疾病標籤索引：照 idx_question_tags_value (tag_type, tag_value) + ctid，
            # 與 PostgREST .eq("tag_type", "dz").eq("tag_value", tag).limit(max) 順序一致
            cur.execute(
                "SELECT tag_value, question_id FROM question_tags"
                " WHERE tag_type = 'dz'"
                " ORDER BY tag_value, ctid"
            )
            dz_rows = cur.fetchall()

            # 疾病標籤示範樣本：與 getDiseaseTagSample 的 limit(1000) 查詢完全一致
            cur.execute(
                "SELECT tag_value FROM question_tags WHERE tag_type = 'dz' LIMIT 1000"
            )
            dz_sample_counter = Counter(r[0] for r in cur.fetchall())

            # question_chapters 照 PK (question_id, chapter_id) 排序
            cur.execute(
                "SELECT question_id, chapter_id FROM question_chapters ORDER BY question_id, chapter_id"
            )
            q_chapter_rows = cur.fetchall()

            # question_tables 照 PK (question_id, table_id) 排序
            cur.execute(
                "SELECT question_id, table_id FROM question_tables ORDER BY question_id, table_id"
            )
            q_table_rows = cur.fetchall()

            # tables_ 照 getAllTables 的 order("scope").order("subject_id").order("title") 排序
            tables = fetch_json_rows(
                cur,
                "SELECT row_to_json(t) FROM ("
                "  SELECT * FROM tables_ ORDER BY scope, subject_id, title, id"
                ") t",
            )

            # images 照 (question_id, filename, id) 排序
            images = fetch_json_rows(
                cur,
                "SELECT row_to_json(t) FROM ("
                "  SELECT id, filename, question_id, option_letter, caption, image_type, source_kind, storage_path"
                "  FROM images"
                "  ORDER BY question_id, filename, id"
                ") t",
            )

            # knowledge_cards + card_bullets 照 getCardsByChapter 排序
            cards = fetch_json_rows(
                cur,
                "SELECT row_to_json(t) FROM (SELECT * FROM knowledge_cards ORDER BY node_id) t",
            )
            cur.execute(
                "SELECT card_node_id, ordinal, bullet_text FROM card_bullets ORDER BY card_node_id, ordinal, id"
            )
            bullet_rows = cur.fetchall()
    finally:
        conn.close()

    # ---------- 整理關聯資料 ----------

    tags_by_q: dict[str, list[dict]] = {}
    for tag in all_tags:
        tags_by_q.setdefault(tag["question_id"], []).append(tag)

    chapters_by_q: dict[str, list[int]] = {}
    for qid, cid in q_chapter_rows:
        chapters_by_q.setdefault(qid, []).append(int(cid))

    tables_by_q: dict[str, list[str]] = {}
    questions_by_table: dict[str, list[str]] = {}
    for qid, tid in q_table_rows:
        tables_by_q.setdefault(qid, []).append(tid)
        questions_by_table.setdefault(tid, []).append(qid)

    images_by_q: dict[str, list[dict]] = {}
    for img in images:
        qid = img.get("question_id")
        if qid is not None:
            images_by_q.setdefault(qid, []).append(img)

    bullets_by_card: dict[str, list[str]] = {}
    for card_node_id, _ordinal, bullet_text in bullet_rows:
        bullets_by_card.setdefault(card_node_id, []).append(bullet_text)

    cards_by_chapter: dict[int, list[dict]] = {}
    for card in cards:
        cid = card.get("chapter_id")
        if cid is None:
            continue
        cards_by_chapter.setdefault(int(cid), []).append(
            {
                "node_id": card["node_id"],
                "subject_id": card["subject_id"],
                "chapter_id": card["chapter_id"],
                "card_title": card["card_title"],
                "card_subtitle": card["card_subtitle"],
                "status": card["status"],
                "bullets": bullets_by_card.get(card["node_id"], []),
            }
        )

    topics_by_chapter: dict[int, list[dict]] = {}
    topic_to_chapter: dict[int, int] = {}
    for topic in topics:
        cid = int(topic["chapter_id"])
        topics_by_chapter.setdefault(cid, []).append(topic)
        topic_to_chapter[int(topic["id"])] = cid

    # 組合每題完整資料（保留 questions 全部欄位 + tags、chapters、table_ids、images）
    # 並記錄在 Postgres ORDER BY id 下的名次，供後續保持一致順序
    enriched_by_id: dict[str, dict] = {}
    pg_id_rank: dict[str, int] = {}
    questions_by_paper: dict[str, list[dict]] = {}
    questions_by_chapter: dict[int, list[dict]] = {}

    for rank, q in enumerate(questions):
        qid = q["id"]
        pg_id_rank[qid] = rank
        entry = {
            **q,
            "tags": tags_by_q.get(qid, []),
            "chapters": chapters_by_q.get(qid, []),
            "table_ids": tables_by_q.get(qid, []),
            "images": images_by_q.get(qid, []),
        }
        enriched_by_id[qid] = entry

        paper = paper_of(qid)
        questions_by_paper.setdefault(paper, []).append(entry)

        tid = q.get("topic_id")
        if tid is not None and int(tid) in topic_to_chapter:
            questions_by_chapter.setdefault(topic_to_chapter[int(tid)], []).append(entry)

    # 驗證每份考卷對應規則與 exam_papers view 一致
    expected_papers_from_view = {
        (f"{p['exam_sitting']}_makeup_{p['exam_group_id']}" if p["is_makeup"] else f"{p['exam_sitting']}_{p['exam_group_id']}")
        for p in exam_papers
    }
    actual_papers = set(questions_by_paper.keys())
    if expected_papers_from_view != actual_papers:
        raise RuntimeError(
            f"exam_papers 與題號考卷前綴不一致："
            f"view-only={sorted(expected_papers_from_view - actual_papers)}, "
            f"id-only={sorted(actual_papers - expected_papers_from_view)}"
        )

    sittings = sorted({sitting_key(p["exam_sitting"], bool(p["is_makeup"])) for p in exam_papers})

    # ---------- 寫入各靜態檔 ----------

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    file_hashes: dict[str, str] = {}
    file_sizes: list[tuple[str, int]] = []

    def emit(rel: str, obj: object, *, pretty: bool = False) -> None:
        text = dump_pretty(obj) if pretty else dump_compact(obj)
        size, digest = write_if_changed(OUT_DIR / rel, text)
        file_hashes[rel] = digest
        file_sizes.append((rel, size))

    # 1. meta.json
    emit(
        "meta.json",
        {
            "subjects": subjects,
            "chapters": chapters,
            "exam_groups": exam_groups,
            "exam_papers": exam_papers,
            "topics": topics,
            "chapter_question_counts": chapter_question_counts,
            "chapter_card_counts": chapter_card_counts,
            "table_chapter_counts": table_chapter_counts,
            "sittings": sittings,
        },
    )

    # 2. papers/<考卷>.json（卷內依 question_no 排序，與 getMockExamPaper 一致）
    expected_paper_files: set[str] = set()
    for paper in sorted(questions_by_paper.keys()):
        paper_questions = sorted(
            questions_by_paper[paper],
            key=lambda q: (q["question_no"], pg_id_rank[q["id"]]),
        )
        fname = f"{paper}.json"
        expected_paper_files.add(fname)
        emit(
            f"papers/{fname}",
            {
                "paper": paper,
                "questions": paper_questions,
            },
        )
    removed_papers = remove_stale_json(OUT_DIR / "papers", expected_paper_files)

    # 3. chapters/<chapter_id>.json
    # 主章題目依 Postgres ORDER BY id 排序；另附該章 cross-placement.json 參照到的跨章題
    # （加速章節頁讀取，避免額外展開幾十份考卷檔；若跨章對照更新而未重匯仍會退回讀 papers/）
    cross_placement = load_cross_placement()
    expected_chapter_files: set[str] = set()
    for ch in sorted(chapters, key=lambda c: int(c["id"])):
        cid = int(ch["id"])
        main_qs = questions_by_chapter.get(cid, [])  # 已依 Postgres ORDER BY id 排序
        main_ids = {q["id"] for q in main_qs}

        cross_map = cross_placement.get(ch["full_title"], {})
        cross_id_set = {
            qid
            for id_list in cross_map.values()
            for qid in id_list
            if qid not in main_ids and qid in enriched_by_id
        }
        cross_qs = [
            enriched_by_id[qid]
            for qid in sorted(cross_id_set, key=lambda x: pg_id_rank[x])
        ]

        fname = f"{cid}.json"
        expected_chapter_files.add(fname)
        emit(
            f"chapters/{fname}",
            {
                "chapter_id": cid,
                "topics": topics_by_chapter.get(cid, []),
                "questions": main_qs,
                "cross_questions": cross_qs,
                "cards": cards_by_chapter.get(cid, []),
            },
        )
    removed_chapters = remove_stale_json(OUT_DIR / "chapters", expected_chapter_files)

    # 4. tables.json（順序維持 Postgres ORDER BY scope, subject_id, title, id）
    table_entries = []
    for tbl in tables:
        qids = sorted(
            questions_by_table.get(tbl["id"], []),
            key=lambda x: pg_id_rank.get(x, 10**9),
        )
        table_entries.append({**tbl, "question_ids": qids})
    emit("tables.json", {"tables": table_entries})

    # 5. tags.json（另存每題的 dz 標籤清單，維持 question_tags.id 原始順序以逐字對齊 Supabase）
    dz_by_tag: dict[str, list[str]] = {}
    dz_tag_order: list[str] = []
    for tag_value, qid in dz_rows:
        if tag_value not in dz_by_tag:
            dz_by_tag[tag_value] = []
            dz_tag_order.append(tag_value)
        dz_by_tag[tag_value].append(qid)

    dz_by_question: dict[str, list[str]] = {}
    for tag in all_tags:
        if tag["tag_type"] == "dz":
            dz_by_question.setdefault(tag["question_id"], []).append(tag["tag_value"])

    dz_sample = [[tag, cnt] for tag, cnt in sorted(dz_sample_counter.items())]
    emit(
        "tags.json",
        {
            "by_question": dz_by_question,
            "by_tag": dz_by_tag,
            "by_tag_order": dz_tag_order,
            "sample": dz_sample,
        },
    )

    # 6. version.json（若各檔雜湊與總計都沒變，沿用原 exported_at 以維持 D7 逐位元穩定）
    counts = {
        "subjects": len(subjects),
        "chapters": len(chapters),
        "topics": len(topics),
        "questions": len(questions),
        "exam_papers": len(exam_papers),
        "tables": len(tables),
        "cards": len(cards),
        "disease_tags": len(dz_by_tag),
    }
    version_path = OUT_DIR / "version.json"
    exported_at = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    if version_path.exists():
        try:
            prev = json.loads(version_path.read_text(encoding="utf-8"))
            if (
                prev.get("files") == file_hashes
                and prev.get("counts") == counts
                and prev.get("question_count") == len(questions)
                and isinstance(prev.get("exported_at"), str)
            ):
                exported_at = prev["exported_at"]
        except Exception:
            pass

    version_payload = {
        "exported_at": exported_at,
        "question_count": len(questions),
        "counts": counts,
        "files": file_hashes,
    }
    v_size, _ = write_if_changed(version_path, dump_pretty(version_payload))
    file_sizes.append(("version.json", v_size))

    # ---------- 摘要輸出 ----------

    total_bytes = sum(sz for _, sz in file_sizes)
    largest = sorted(file_sizes, key=lambda x: (-x[1], x[0]))[:5]
    print(
        f"匯出完成 → {OUT_DIR.relative_to(PROJECT_ROOT)}/\n"
        f"  檔案數：{len(file_sizes)} 個（papers {len(expected_paper_files)}、chapters {len(expected_chapter_files)}、其餘 4）\n"
        f"  總大小：{total_bytes / (1024 * 1024):.2f} MB（{total_bytes:,} bytes）\n"
        f"  題數：{len(questions)}、章節：{len(chapters)}、主題：{len(topics)}、比較表：{len(tables)}、筆記卡：{len(cards)}、疾病標籤：{len(dz_by_tag)}"
    )
    if removed_papers or removed_chapters:
        print(f"  已清除過期檔案：papers {removed_papers}、chapters {removed_chapters}")
    print("  最大 5 個檔案：")
    for rel, sz in largest:
        print(f"    {rel:<32} {sz / 1024:>8.1f} KB ({sz / (1024 * 1024):.2f} MB)")


if __name__ == "__main__":
    main()
