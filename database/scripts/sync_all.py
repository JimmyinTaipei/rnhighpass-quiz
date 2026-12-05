"""
同步腳本（S1 P3 瘦身版）。

0020_slim_content.sql 套用後，Supabase 只保留外鍵、作答檢查與管理統計需要的精簡欄位與表：
  - subjects / exam_groups / chapters / topics
  - questions（僅 id、exam_group_id、primary_chapter_id、topic_id）
  - tables_（僅 id、subject_id）
  - sync_runs（寫入同步紀錄）

其餘題目全文、選項、詳解、比較表內容、標籤、圖片、筆記卡一律由 export_static_content.py
（預設 --from-source）直接從「多保命護理分章」匯出至 public/content-data/，不再進 Supabase。

緊急還原備援：若已執行 0020_slim_content_down.sql 重建舊欄位與 10 張內容表，
可執行 `sync_all.py --full` 一次把完整資料寫回資料庫。

用法：
    cd database && .venv/bin/python scripts/sync_all.py          # 預設：同步 0020 瘦身後的表與欄
    cd database && .venv/bin/python scripts/sync_all.py --full   # 僅限執行過 0020_down 後的完整回補
"""
from __future__ import annotations

import argparse
import shutil
import subprocess
import sys
from collections import defaultdict
from datetime import datetime, timezone
from pathlib import Path

import psycopg2.extras

sys.path.insert(0, str(Path(__file__).resolve().parent))

from lib.common import EXAM_GROUPS, list_subject_dirs, validate_source_paths  # noqa: E402
from lib.db import get_connection, upsert  # noqa: E402
from lib.id_allocator import (  # noqa: E402
    allocate_chapter_ids,
    allocate_topic_ids,
    load_existing_id_maps,
)
from lib.parse_chapters import natural_key_from, parse_all_chapters  # noqa: E402
from lib.parse_tables import parse_all_tables  # noqa: E402

QUIZ_ROOT = Path(__file__).resolve().parents[2]
META_JSON_PATH = QUIZ_ROOT / "public" / "content-data" / "meta.json"


def check_table_merge() -> None:
    """C2：已合併的表格對必須逐格相同，否則不同步(docs/specs/table-merge.md 3.3)"""
    if not shutil.which("node"):
        print("⚠ 找不到 node，略過表格合併檢查")
        return
    r = subprocess.run(["node", "scripts/table-merge.mjs", "check"], cwd=QUIZ_ROOT)
    if r.returncode != 0:
        raise SystemExit("表格合併檢查失敗，先修正再同步(node scripts/table-merge.mjs check)")


def has_column(cur, table: str, column: str) -> bool:
    cur.execute(
        """
        select 1
        from information_schema.columns
        where table_schema = 'public' and table_name = %s and column_name = %s
        """,
        (table, column),
    )
    return cur.fetchone() is not None


def sync_in_cursor(cur, *, full: bool = False) -> dict[str, int]:
    """在既有 cursor／交易內執行同步（便於交易內測試與主流程共用）。"""
    is_full_schema = has_column(cur, "questions", "stem")
    if not full and is_full_schema:
        raise SystemExit(
            "錯誤：資料庫的 questions 仍含完整欄位（尚未套用 0020_slim_content.sql）。\n"
            "請先於維護窗口套用 database/migrations/0020_slim_content.sql，再執行精簡版 sync_all.py；\n"
            "若剛執行過 0020_slim_content_down.sql 要完整回補所有舊表與欄位，請加上 --full。"
        )
    if full and not is_full_schema:
        raise SystemExit(
            "錯誤：資料庫已是 0020 瘦身後結構（缺少 questions.stem），無法執行 --full。\n"
            "請先套用 database/migrations/0020_slim_content_down.sql，或改跑預設精簡模式。"
        )

    counts: dict[str, int] = {}

    print("解析來源檔案...")
    subjects = list_subject_dirs()
    _subjects2, chapters, topics_by_chapter, questions = parse_all_chapters()
    tables, question_tables_from_apply, seen_qt, ref_to_table_id = parse_all_tables()

    if full:
        from lib.parse_cards import parse_all_cards
        from lib.parse_images import parse_all_images

        cards, bullets, concept_nodes, concepts, concept_questions = parse_all_cards()
        images = parse_all_images()
    else:
        cards = bullets = concept_nodes = concepts = concept_questions = images = []

    # ---------- subjects / exam_groups ----------
    counts["subjects"] = upsert(
        cur, "subjects",
        [{"id": s["id"], "name": s["name"], "order_index": s["order_index"]} for s in subjects],
        conflict_cols=["id"],
    )
    counts["exam_groups"] = upsert(
        cur, "exam_groups",
        [{"id": k, "name": v} for k, v in EXAM_GROUPS.items()],
        conflict_cols=["id"],
    )

    # ---------- chapters（保留既有 DB ID，新章節與 --from-source 共用同一套配號規則） ----------
    meta_chapter_ids, meta_topic_ids = load_existing_id_maps(META_JSON_PATH)
    cur.execute("select id, subject_id, chapter_no from chapters")
    db_chapter_ids = {(subj, ch_no): int(pk) for pk, subj, ch_no in cur.fetchall()}
    existing_chapter_ids = {**meta_chapter_ids, **db_chapter_ids}
    chapter_id_plan = allocate_chapter_ids(chapters, existing_chapter_ids)

    existing_ch_rows = []
    new_ch_rows = []
    for c in chapters:
        key = (c["subject_id"], c["chapter_no"])
        base = {
            "subject_id": c["subject_id"],
            "chapter_no": c["chapter_no"],
            "title": c["title"],
            "full_title": c["full_title"],
            "order_index": c["order_index"],
        }
        if key in db_chapter_ids:
            existing_ch_rows.append(base)
        else:
            new_ch_rows.append({"id": chapter_id_plan[key], **base})

    ch_written = upsert(cur, "chapters", existing_ch_rows, conflict_cols=["subject_id", "chapter_no"])
    if new_ch_rows:
        ch_written += upsert(cur, "chapters", new_ch_rows, conflict_cols=["id"])
        cur.execute(
            "select setval(pg_get_serial_sequence('chapters', 'id'), "
            "greatest((select coalesce(max(id), 1) from chapters), (select last_value from chapters_id_seq)), true)"
        )
    counts["chapters"] = ch_written

    cur.execute("select id, subject_id, chapter_no, full_title from chapters")
    chapter_pk_by_subj_no = {}
    chapter_pk_by_full_title = {}
    chapter_key_to_full_title = {}
    for pk, subject_id, chapter_no, full_title in cur.fetchall():
        chapter_pk_by_subj_no[(subject_id, chapter_no)] = pk
        chapter_pk_by_full_title[full_title] = pk
        chapter_key_to_full_title[(subject_id, chapter_no)] = full_title

    # ---------- topics (level 2 then level 3, for self-referencing FK) ----------
    cur.execute("select id, chapter_id, natural_key from topics")
    db_topic_ids = {(int(cid), nk): int(pk) for pk, cid, nk in cur.fetchall()}
    existing_topic_ids = {**meta_topic_ids, **db_topic_ids}
    topic_id_plan = allocate_topic_ids(topics_by_chapter, chapter_pk_by_subj_no, existing_topic_ids)

    lvl2_existing = []
    lvl2_new = []
    lvl3_source = []
    for chapter_key, topics in topics_by_chapter.items():
        chapter_id = chapter_pk_by_subj_no[chapter_key]
        for t in topics:
            if t["level"] == 2:
                base = {
                    "chapter_id": chapter_id,
                    "parent_topic_id": None,
                    "level": 2,
                    "heading_text": t["heading_text"],
                    "is_empty": t["is_empty"],
                    "order_index": t["order_index"],
                    "natural_key": t["natural_key"],
                }
                tkey = (chapter_id, t["natural_key"])
                if tkey in db_topic_ids:
                    lvl2_existing.append(base)
                else:
                    lvl2_new.append({"id": topic_id_plan[tkey], **base})
            else:
                lvl3_source.append((chapter_key, t))

    topic_count = upsert(cur, "topics", lvl2_existing, conflict_cols=["chapter_id", "natural_key"])
    if lvl2_new:
        topic_count += upsert(cur, "topics", lvl2_new, conflict_cols=["id"])

    cur.execute("select id, chapter_id, natural_key from topics")
    topic_pk = {(int(chapter_id), natural_key): int(pk) for pk, chapter_id, natural_key in cur.fetchall()}

    lvl3_existing = []
    lvl3_new = []
    for chapter_key, t in lvl3_source:
        chapter_id = chapter_pk_by_subj_no[chapter_key]
        parent_natural_key = natural_key_from(t["parent_key"])
        parent_id = topic_pk.get((chapter_id, parent_natural_key))
        base = {
            "chapter_id": chapter_id,
            "parent_topic_id": parent_id,
            "level": 3,
            "heading_text": t["heading_text"],
            "is_empty": t["is_empty"],
            "order_index": t["order_index"],
            "natural_key": t["natural_key"],
        }
        tkey = (chapter_id, t["natural_key"])
        if tkey in db_topic_ids:
            lvl3_existing.append(base)
        else:
            lvl3_new.append({"id": topic_id_plan[tkey], **base})

    topic_count += upsert(cur, "topics", lvl3_existing, conflict_cols=["chapter_id", "natural_key"])
    if lvl3_new:
        topic_count += upsert(cur, "topics", lvl3_new, conflict_cols=["id"])
    if lvl2_new or lvl3_new:
        cur.execute(
            "select setval(pg_get_serial_sequence('topics', 'id'), "
            "greatest((select coalesce(max(id), 1) from topics), (select last_value from topics_id_seq)), true)"
        )
    counts["topics"] = topic_count

    cur.execute("select id, chapter_id, natural_key from topics")
    topic_pk = {(int(chapter_id), natural_key): int(pk) for pk, chapter_id, natural_key in cur.fetchall()}

    # ---------- questions: pick canonical occurrence per question id ----------
    occurrences_by_id = defaultdict(list)
    for q in questions:
        occurrences_by_id[q["id"]].append(q)

    canonical = {}
    for qid, occs in occurrences_by_id.items():
        home = None
        for occ in occs:
            full_title = chapter_key_to_full_title.get((occ["_subject_id"], occ["_chapter_no"]))
            if full_title == occ["chap"]:
                home = occ
                break
        canonical[qid] = home or occs[0]

    known_question_ids = set(canonical.keys())

    question_rows = []
    for qid, occ in canonical.items():
        chapter_id = chapter_pk_by_subj_no.get((occ["_subject_id"], occ["_chapter_no"]))
        topic_id = None
        if occ.get("topic_key") is not None and chapter_id is not None:
            topic_id = topic_pk.get((chapter_id, natural_key_from(occ["topic_key"])))
        row = {
            "id": qid,
            "exam_group_id": occ["exam_group_id"],
            "primary_chapter_id": chapter_id,
            "topic_id": topic_id,
        }
        if full:
            row.update({
                "source_text": occ["source_text"],
                "exam_sitting": occ["exam_sitting"],
                "is_makeup": occ["is_makeup"],
                "question_no": occ["question_no"],
                "stem": occ["stem"],
                "option_a": occ["option_a"],
                "option_b": occ["option_b"],
                "option_c": occ["option_c"],
                "option_d": occ["option_d"],
                "answer": occ["answer"],
                "explanation_text": occ["explanation_text"],
                "key_point": occ["key_point"],
                "correct_reason": occ["correct_reason"],
                "wrong_options_reason": occ["wrong_options_reason"],
                "extra_notes": occ["extra_notes"],
                "ref": occ["ref"],
            })
        question_rows.append(row)

    counts["questions"] = upsert(cur, "questions", question_rows, conflict_cols=["id"])

    # ---------- tables_ ----------
    if full:
        counts["tables_"] = upsert(
            cur, "tables_",
            [{
                "id": t["id"], "title": t["title"], "reason": t["reason"],
                "scope": t["scope"], "subject_id": t["subject_id"],
                "headers": t["headers"], "rows": t["rows"],
            } for t in tables],
            conflict_cols=["id"], json_cols=("headers", "rows"),
        )
    else:
        counts["tables_"] = upsert(
            cur, "tables_",
            [{"id": t["id"], "subject_id": t["subject_id"]} for t in tables],
            conflict_cols=["id"],
        )

    # ---------- --full 僅供 0020_slim_content_down.sql 後完整回補 10 張舊內容表 ----------
    if full:
        textbook_ref_rows = []
        for c in chapters:
            chapter_id = chapter_pk_by_subj_no[(c["subject_id"], c["chapter_no"])]
            for name, label in c["textbook_refs"]:
                textbook_ref_rows.append({
                    "chapter_id": chapter_id,
                    "textbook_name": name,
                    "textbook_chapter_label": label,
                })
        counts["textbook_refs"] = upsert(
            cur, "textbook_refs", textbook_ref_rows,
            conflict_cols=["chapter_id", "textbook_name"],
        )

        qc_pairs = set()
        question_tag_rows = []
        question_table_rows = [
            r for r in question_tables_from_apply if r["question_id"] in known_question_ids
        ]
        skipped_qtable = len(question_tables_from_apply) - len(question_table_rows)
        if skipped_qtable:
            print(f"警告：{skipped_qtable} 筆表格 apply_to_ids 的 question_id 在題庫中找不到，已略過")

        for qid, occs in occurrences_by_id.items():
            all_chap_names = set()
            seen_tags_q = set()
            table_refs = set()
            for occ in occs:
                for name in occ["xchap"]:
                    all_chap_names.add(name)
                for tag_type, tag_value in occ["tags"]:
                    if (tag_type, tag_value) not in seen_tags_q:
                        seen_tags_q.add((tag_type, tag_value))
                        question_tag_rows.append({
                            "question_id": qid, "tag_type": tag_type, "tag_value": tag_value,
                        })
                if occ["table_path"]:
                    table_refs.add(occ["table_path"])

            for name in all_chap_names:
                chapter_id = chapter_pk_by_full_title.get(name)
                if chapter_id is not None:
                    qc_pairs.add((qid, chapter_id))

            for ref in table_refs:
                table_id = ref_to_table_id.get(ref)
                if table_id and (qid, table_id) not in seen_qt:
                    seen_qt.add((qid, table_id))
                    question_table_rows.append({"question_id": qid, "table_id": table_id})

        counts["question_chapters"] = upsert(
            cur, "question_chapters",
            [{"question_id": qid, "chapter_id": cid} for qid, cid in qc_pairs],
            conflict_cols=["question_id", "chapter_id"],
        )
        counts["question_tags"] = upsert(
            cur, "question_tags", question_tag_rows,
            conflict_cols=["question_id", "tag_type", "tag_value"],
        )
        counts["question_tables"] = upsert(
            cur, "question_tables", question_table_rows,
            conflict_cols=["question_id", "table_id"],
        )

        orphan_images = 0
        image_rows = []
        for i in images:
            qid = i["question_id"]
            if qid is not None and qid not in known_question_ids:
                orphan_images += 1
                qid = None
            image_rows.append({
                "filename": i["filename"], "question_id": qid,
                "option_letter": i["option_letter"], "caption": i["caption"],
                "reason": i["reason"], "ai_image_prompt": i["ai_image_prompt"],
                "image_type": i["image_type"], "source_kind": i["source_kind"],
                "storage_path": i["storage_path"],
            })
        if orphan_images:
            print(f"警告：{orphan_images} 張圖片引用的 question_id 在題庫中找不到，已改存為 NULL")
        counts["images"] = upsert(
            cur, "images", image_rows, conflict_cols=["filename"],
        )

        card_rows = []
        for c in cards:
            chapter_id = chapter_pk_by_subj_no.get((c["subject_id"], c["_chapter_no"]))
            card_rows.append({
                "node_id": c["node_id"], "subject_id": c["subject_id"],
                "chapter_id": chapter_id, "card_title": c["card_title"],
                "card_subtitle": c["card_subtitle"], "status": c["status"],
            })
        counts["knowledge_cards"] = upsert(
            cur, "knowledge_cards", card_rows, conflict_cols=["node_id"],
        )
        counts["card_bullets"] = upsert(
            cur, "card_bullets", bullets,
            conflict_cols=["card_node_id", "ordinal"],
        )

        node_rows = []
        for n in concept_nodes:
            chapter_id = chapter_pk_by_subj_no.get((n["subject_id"], n["_chapter_no"]))
            node_rows.append({
                "node_id": n["node_id"], "node_path": n["node_path"],
                "subject_id": n["subject_id"], "chapter_id": chapter_id,
            })
        counts["concept_nodes"] = upsert(
            cur, "concept_nodes", node_rows, conflict_cols=["node_id"],
        )
        counts["concepts"] = upsert(
            cur, "concepts", concepts, conflict_cols=["node_id", "concept_id"],
        )
        cq_rows = [cq for cq in concept_questions if cq["question_id"] in known_question_ids]
        skipped_cq = len(concept_questions) - len(cq_rows)
        counts["concept_questions"] = upsert(
            cur, "concept_questions", cq_rows,
            conflict_cols=["node_id", "concept_id", "question_id"],
        )
        if skipped_cq:
            print(f"警告：{skipped_cq} 筆 concept_questions 的 question_id 在題庫中找不到，已略過")

    # ---------- sync_runs ----------
    cur.execute(
        "insert into sync_runs (started_at, finished_at, table_counts, note) values (%s, %s, %s, %s)",
        (
            datetime.now(timezone.utc),
            datetime.now(timezone.utc),
            psycopg2.extras.Json(counts),
            "sync_all.py --full" if full else "sync_all.py (slim)",
        ),
    )

    return counts


def main(argv: list[str] | None = None) -> None:
    ap = argparse.ArgumentParser(
        description="將分章題本同步至 Supabase（S1 P3 預設僅同步 0020 瘦身後的表與欄）。",
    )
    ap.add_argument(
        "--full",
        action="store_true",
        help="完整同步全部舊表與欄位（僅限執行 0020_slim_content_down.sql 後還原用）",
    )
    args = ap.parse_args(argv)

    validate_source_paths()
    check_table_merge()
    conn = get_connection()
    cur = conn.cursor()

    try:
        counts = sync_in_cursor(cur, full=args.full)
        conn.commit()
        print("\n同步完成，各表寫入筆數：")
        for k, v in counts.items():
            print(f"  {k}: {v}")
        print(
            "\n下一步：執行 ./database/scripts/export_all_static.sh 重新匯出全部靜態檔（離線從分章題本產生），"
            "再重新建置部署網站。"
        )
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


if __name__ == "__main__":
    main()
