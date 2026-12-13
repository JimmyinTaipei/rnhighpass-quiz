"""把網站讀取題目、章節、標籤、比較表、考點筆記所需的靜態 JSON 匯出至 public/content-data/。

對應規格：docs/specs/s1-static-content.md 第四節、第五節 P1／P3。
P3 起預設改為 --from-source：直接用 database/scripts/lib/parse_*.py 從「多保命護理分章」
來源檔產生，完全不連資料庫；同時暫時保留 --from-supabase 選項作為過渡期備援（預定發布
後一週移除）。

輸出目錄：public/content-data/（可用 --out-dir 指定其他目錄做比對）
  - meta.json                subjects、chapters、exam_groups、exam_papers、topics、三個題數 view、sittings、chapter_trends
  - trends.json              國考趨勢彙總（近 10 年各科／各章逐年主章題數、5 年增減、升溫／降溫／新出現章節、各年梯次資訊）
  - papers/<考卷>.json        每份考卷的完整題目（questions 全部欄位 + tags、chapters、table_ids、images）
  - chapters/<chapter_id>.json 該章 topics、主章題目、跨章收錄題（加速章節頁讀取）、考點筆記（cards + bullets）
  - tables.json              全部比較表（tables_ 全部欄位 + question_ids）
  - tags.json                疾病標籤（dz）→ 題號清單、en_US 排序順序、limit 1000 標籤樣本
  - version.json             匯出時間、各檔 SHA-256 雜湊、題數與各類筆數（內容沒變時逐位元穩定，D7）

用法（在 rnhighpass-quiz/ 底下）：
    database/.venv/bin/python database/scripts/export_static_content.py                # 預設 --from-source
    database/.venv/bin/python database/scripts/export_static_content.py --from-source  # 明確指定從分章題本匯出
    database/.venv/bin/python database/scripts/export_static_content.py --from-supabase # 過渡期備援：從 Supabase 唯讀匯出
"""

from __future__ import annotations

import argparse
import hashlib
import json
import sys
from collections import Counter, defaultdict
from datetime import datetime, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

PROJECT_ROOT = Path(__file__).resolve().parents[2]
DEFAULT_OUT_DIR = PROJECT_ROOT / "public" / "content-data"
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


def sitting_year(exam_sitting: str) -> int:
    """從梯次字串抽出民國年（如 '115-3' → 115）。"""
    return int(exam_sitting.split("-", 1)[0])


def build_chapter_trends(
    chapters: list[dict],
    questions_by_chapter: dict[int, list[dict]],
    sittings: list[str],
) -> dict:
    """計算各章主章題的國考出題趨勢（A-4）：歷年、近 5 年、前 5 年與逐年題數。"""
    years = sorted({sitting_year(s) for s in sittings})
    if not years:
        return {"years": [], "recent_years": [0, 0], "prev_years": [0, 0], "chapters": {}}

    latest_year = years[-1]
    recent_from = latest_year - 4
    recent_to = latest_year
    prev_from = latest_year - 9
    prev_to = latest_year - 5

    chapter_entries: dict[str, dict] = {}
    for ch in sorted(chapters, key=lambda c: int(c["id"])):
        cid = int(ch["id"])
        main_qs = questions_by_chapter.get(cid, [])
        per_year = Counter(sitting_year(q["exam_sitting"]) for q in main_qs)
        by_year = [per_year.get(y, 0) for y in years]
        recent5 = sum(cnt for y, cnt in per_year.items() if recent_from <= y <= recent_to)
        prev5 = sum(cnt for y, cnt in per_year.items() if prev_from <= y <= prev_to)
        chapter_entries[str(cid)] = {
            "total": len(main_qs),
            "recent5": recent5,
            "prev5": prev5,
            "by_year": by_year,
        }

    return {
        "years": years,
        "recent_years": [recent_from, recent_to],
        "prev_years": [prev_from, prev_to],
        "chapters": chapter_entries,
    }


def subject_exam_group(order_index: int) -> str:
    """與 src/lib/subject-groups.ts 的 subjectGroup 一致：11 科對應五考科代碼。"""
    if order_index <= 4:
        return "BM"
    if order_index <= 6:
        return "FA"
    if order_index == 7:
        return "MS"
    if order_index <= 9:
        return "OP"
    return "PC"


def build_trends_summary(
    subjects: list[dict],
    chapters: list[dict],
    exam_papers: list[dict],
    chapter_trends: dict,
) -> dict:
    """依 build_chapter_trends 結果彙總國考趨勢頁（/exams/trends）所需的靜態資料。

    口徑：一律為主章題（S2，與 ChapterTrend.yearly 完全一致），不查資料庫。
    """
    all_years: list[int] = list(chapter_trends.get("years") or [])
    recent_years: list[int] = list(chapter_trends.get("recent_years") or [0, 0])
    prev_years: list[int] = list(chapter_trends.get("prev_years") or [0, 0])
    ct_chapters: dict[str, dict] = chapter_trends.get("chapters") or {}

    ten_indices = [
        i for i, y in enumerate(all_years) if prev_years[0] <= y <= recent_years[1]
    ]
    ten_years = [all_years[i] for i in ten_indices]
    ten_year_set = set(ten_years)

    # 近 10 年各年梯次與總題數（來自 exam_papers，用於頁尾註明補考與每卷題數改制）
    sittings_by_year: dict[int, set[str]] = defaultdict(set)
    paper_total_by_year: dict[int, int] = defaultdict(int)
    for p in exam_papers:
        y = sitting_year(p["exam_sitting"])
        if y not in ten_year_set:
            continue
        sk = sitting_key(p["exam_sitting"], bool(p["is_makeup"]))
        sittings_by_year[y].add(sk)
        paper_total_by_year[y] += int(p["question_count"])

    year_details = []
    for y in ten_years:
        year_sittings = sorted(sittings_by_year.get(y, set()))
        year_details.append(
            {
                "year": y,
                "sittings": year_sittings,
                "hasMakeup": any(s.endswith("m") for s in year_sittings),
                "totalQuestions": paper_total_by_year.get(y, 0),
            }
        )

    subjects_sorted = sorted(subjects, key=lambda s: (int(s["order_index"]), s["id"]))
    subject_meta: dict[str, dict] = {}
    for s in subjects_sorted:
        oi = int(s["order_index"])
        subject_meta[s["id"]] = {
            "id": s["id"],
            "name": s["name"],
            "orderIndex": oi,
            "examGroupId": subject_exam_group(oi),
        }

    chapters_sorted = sorted(
        chapters,
        key=lambda c: (
            subject_meta.get(c["subject_id"], {}).get("orderIndex", 999),
            int(c["order_index"]),
            int(c["id"]),
        ),
    )

    subj_acc: dict[str, dict] = {
        s["id"]: {
            **subject_meta[s["id"]],
            "chapterCount": 0,
            "total": 0,
            "tenYearTotal": 0,
            "recent5": 0,
            "prev5": 0,
            "byYear": [0] * len(ten_years),
        }
        for s in subjects_sorted
    }

    chapter_rows: list[dict] = []
    total_questions = 0
    prev5_total = 0
    recent5_total = 0

    for ch in chapters_sorted:
        cid = int(ch["id"])
        sid = ch["subject_id"]
        sm = subject_meta[sid]
        entry = ct_chapters.get(str(cid)) or {
            "total": 0,
            "recent5": 0,
            "prev5": 0,
            "by_year": [0] * len(all_years),
        }
        raw_by_year = entry.get("by_year") or []
        ten_by_year = [
            int(raw_by_year[i]) if i < len(raw_by_year) else 0 for i in ten_indices
        ]
        total = int(entry.get("total", 0))
        recent5 = int(entry.get("recent5", 0))
        prev5 = int(entry.get("prev5", 0))
        ten_total = sum(ten_by_year)
        diff = recent5 - prev5
        pct = round(diff / prev5, 4) if prev5 > 0 else None

        chapter_rows.append(
            {
                "id": cid,
                "subjectId": sid,
                "subjectName": sm["name"],
                "examGroupId": sm["examGroupId"],
                "chapterNo": ch["chapter_no"],
                "title": ch["title"],
                "orderIndex": int(ch["order_index"]),
                "total": total,
                "tenYearTotal": ten_total,
                "recent5": recent5,
                "prev5": prev5,
                "diff": diff,
                "pct": pct,
                "byYear": ten_by_year,
            }
        )

        acc = subj_acc[sid]
        acc["chapterCount"] += 1
        acc["total"] += total
        acc["tenYearTotal"] += ten_total
        acc["recent5"] += recent5
        acc["prev5"] += prev5
        for idx, cnt in enumerate(ten_by_year):
            acc["byYear"][idx] += cnt

        total_questions += total
        prev5_total += prev5
        recent5_total += recent5

    subject_rows: list[dict] = []
    for s in subjects_sorted:
        acc = subj_acc[s["id"]]
        diff = acc["recent5"] - acc["prev5"]
        pct = round(diff / acc["prev5"], 4) if acc["prev5"] > 0 else None
        subject_rows.append(
            {
                **acc,
                "diff": diff,
                "pct": pct,
            }
        )

    rising_top_ids = [
        r["id"]
        for r in sorted(
            (r for r in chapter_rows if r["diff"] > 0),
            key=lambda r: (-r["diff"], -r["recent5"], r["id"]),
        )[:10]
    ]
    falling_top_ids = [
        r["id"]
        for r in sorted(
            (r for r in chapter_rows if r["diff"] < 0),
            key=lambda r: (r["diff"], -r["prev5"], r["id"]),
        )[:10]
    ]
    emerging_ids = [
        r["id"]
        for r in sorted(
            (r for r in chapter_rows if r["prev5"] == 0 and r["recent5"] >= 2),
            key=lambda r: (-r["recent5"], r["id"]),
        )
    ]

    return {
        "allYears": all_years,
        "tenYears": ten_years,
        "recentYears": recent_years,
        "prevYears": prev_years,
        "yearDetails": year_details,
        "totalQuestions": total_questions,
        "prev5Total": prev5_total,
        "recent5Total": recent5_total,
        "subjects": subject_rows,
        "chapters": chapter_rows,
        "risingTopIds": rising_top_ids,
        "fallingTopIds": falling_top_ids,
        "emergingIds": emerging_ids,
    }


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


def write_if_changed(path: Path, content: str, base_root: Path) -> tuple[int, str]:
    raw = content.encode("utf-8")
    if len(raw) > MAX_SINGLE_FILE_BYTES:
        rel = path.relative_to(base_root) if path.is_relative_to(base_root) else path
        raise RuntimeError(
            f"單檔超過 5 MB 上限：{rel} = {len(raw) / (1024 * 1024):.2f} MB"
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


def load_dataset_from_supabase() -> dict:
    """過渡期備援（P1 原路徑）：從 Supabase 唯讀查詢全部靜態內容。"""
    from lib.db import get_connection  # 延遲載入，確保 --from-source 完全不依賴 psycopg2/.env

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
                "SELECT table_id, chapter_id, question_count FROM table_chapter_counts"
                " ORDER BY table_id, chapter_id"
            )
            table_chapter_counts = [
                {"chapter_id": int(cid), "question_count": int(cnt), "table_id": tid}
                for tid, cid, cnt in cur.fetchall()
            ]

            questions = fetch_json_rows(
                cur,
                "SELECT row_to_json(t) FROM (SELECT * FROM questions ORDER BY id) t",
            )
            all_tags = fetch_json_rows(
                cur,
                "SELECT row_to_json(t) FROM (SELECT * FROM question_tags ORDER BY id) t",
            )

            cur.execute(
                "SELECT tag_value, question_id FROM question_tags"
                " WHERE tag_type = 'dz'"
                " ORDER BY tag_value, ctid"
            )
            dz_rows = cur.fetchall()

            cur.execute(
                "SELECT tag_value FROM question_tags WHERE tag_type = 'dz' LIMIT 1000"
            )
            dz_sample_counter = Counter(r[0] for r in cur.fetchall())

            cur.execute(
                "SELECT question_id, chapter_id FROM question_chapters ORDER BY question_id, chapter_id"
            )
            q_chapter_rows = cur.fetchall()

            cur.execute(
                "SELECT question_id, table_id FROM question_tables ORDER BY question_id, table_id"
            )
            q_table_rows = cur.fetchall()

            tables = fetch_json_rows(
                cur,
                "SELECT row_to_json(t) FROM ("
                "  SELECT * FROM tables_ ORDER BY scope, subject_id, title, id"
                ") t",
            )
            images = fetch_json_rows(
                cur,
                "SELECT row_to_json(t) FROM ("
                "  SELECT id, filename, question_id, option_letter, caption, image_type, source_kind, storage_path"
                "  FROM images"
                "  ORDER BY question_id, filename, id"
                ") t",
            )
    finally:
        conn.close()

    return {
        "subjects": subjects,
        "chapters": chapters,
        "exam_groups": exam_groups,
        "exam_papers": exam_papers,
        "topics": topics,
        "chapter_question_counts": chapter_question_counts,
        "table_chapter_counts": table_chapter_counts,
        "questions": questions,
        "all_tags": all_tags,
        "dz_rows": dz_rows,
        "dz_sample_counter": dz_sample_counter,
        "q_chapter_rows": q_chapter_rows,
        "q_table_rows": q_table_rows,
        "tables": tables,
        "images": images,
    }


def load_dataset_from_source(id_map_meta_path: Path) -> dict:
    """直接從「多保命護理分章」解析全部靜態內容（S1 P3，完全不連資料庫）。"""
    from lib.collation import en_us_nullable_sort_key, en_us_sort_key
    from lib.common import EXAM_GROUPS, list_subject_dirs, validate_source_paths
    from lib.id_allocator import allocate_chapter_ids, allocate_topic_ids, load_existing_id_maps
    from lib.parse_chapters import natural_key_from, parse_all_chapters
    from lib.parse_images import parse_all_images
    from lib.parse_tables import parse_all_tables

    validate_source_paths()

    subjects_raw = list_subject_dirs()
    _subjects2, chapters_raw, topics_by_chapter, questions_raw = parse_all_chapters()
    tables_raw, question_tables_from_apply, _seen_qt, ref_to_table_id = parse_all_tables()
    images_raw = parse_all_images()

    existing_chapter_ids, existing_topic_ids = load_existing_id_maps(id_map_meta_path)
    chapter_pk_by_subj_no = allocate_chapter_ids(chapters_raw, existing_chapter_ids)
    topic_pk = allocate_topic_ids(topics_by_chapter, chapter_pk_by_subj_no, existing_topic_ids)

    # ---------- subjects / exam_groups ----------
    subjects = sorted(
        [
            {"id": s["id"], "name": s["name"], "order_index": int(s["order_index"])}
            for s in subjects_raw
        ],
        key=lambda s: (s["order_index"], en_us_sort_key(s["id"])),
    )

    exam_groups = sorted(
        [{"id": k, "name": v} for k, v in EXAM_GROUPS.items()],
        key=lambda g: en_us_sort_key(g["id"]),
    )

    # ---------- chapters ----------
    chapters = []
    chapter_pk_by_full_title: dict[str, int] = {}
    chapter_key_to_full_title: dict[tuple[str, str], str] = {}
    for ch in chapters_raw:
        ck = (ch["subject_id"], ch["chapter_no"])
        cid = chapter_pk_by_subj_no[ck]
        chapter_pk_by_full_title[ch["full_title"]] = cid
        chapter_key_to_full_title[ck] = ch["full_title"]
        chapters.append(
            {
                "id": cid,
                "subject_id": ch["subject_id"],
                "chapter_no": ch["chapter_no"],
                "title": ch["title"],
                "full_title": ch["full_title"],
                "order_index": int(ch["order_index"]),
            }
        )
    chapters.sort(key=lambda c: (en_us_sort_key(c["subject_id"]), c["order_index"], c["id"]))

    # ---------- topics ----------
    topics = []
    topic_to_chapter: dict[int, int] = {}
    for ck, ts in topics_by_chapter.items():
        cid = chapter_pk_by_subj_no[ck]
        for t in ts:
            tid = topic_pk[(cid, t["natural_key"])]
            parent_id = (
                topic_pk.get((cid, natural_key_from(t["parent_key"])))
                if t["level"] == 3
                else None
            )
            topic_to_chapter[tid] = cid
            topics.append(
                {
                    "id": tid,
                    "chapter_id": cid,
                    "parent_topic_id": parent_id,
                    "level": int(t["level"]),
                    "heading_text": t["heading_text"],
                    "is_empty": bool(t["is_empty"]),
                    "order_index": int(t["order_index"]),
                    "natural_key": t["natural_key"],
                }
            )
    topics.sort(key=lambda t: (t["chapter_id"], t["order_index"], t["id"]))

    # ---------- questions（主章挑選規則與 sync_all.py 完全相同） ----------
    occurrences_by_id: dict[str, list[dict]] = defaultdict(list)
    for q in questions_raw:
        occurrences_by_id[q["id"]].append(q)

    canonical: dict[str, dict] = {}
    for qid, occs in occurrences_by_id.items():
        home = None
        for occ in occs:
            ft = chapter_key_to_full_title.get((occ["_subject_id"], occ["_chapter_no"]))
            if ft == occ["chap"]:
                home = occ
                break
        canonical[qid] = home or occs[0]

    known_question_ids = set(canonical.keys())

    questions = []
    question_topic_id: dict[str, int | None] = {}
    for qid, occ in canonical.items():
        cid = chapter_pk_by_subj_no.get((occ["_subject_id"], occ["_chapter_no"]))
        tid = None
        if occ.get("topic_key") is not None and cid is not None:
            tid = topic_pk.get((cid, natural_key_from(occ["topic_key"])))
        question_topic_id[qid] = tid
        questions.append(
            {
                "id": qid,
                "source_text": occ["source_text"],
                "exam_sitting": occ["exam_sitting"],
                "is_makeup": bool(occ["is_makeup"]),
                "exam_group_id": occ["exam_group_id"],
                "question_no": int(occ["question_no"]),
                "primary_chapter_id": cid,
                "topic_id": tid,
                "stem": occ["stem"],
                "option_a": occ["option_a"],
                "option_b": occ["option_b"],
                "option_c": occ["option_c"],
                "option_d": occ["option_d"],
                "answer": occ["answer"],
                "explanation_text": occ["explanation_text"],
                "ref": occ["ref"],
                "key_point": occ["key_point"],
                "correct_reason": occ["correct_reason"],
                "wrong_options_reason": occ["wrong_options_reason"],
                "extra_notes": occ["extra_notes"],
                "edited_fields": [],
                "edited_at": None,
            }
        )
    questions.sort(key=lambda q: en_us_sort_key(q["id"]))

    # ---------- exam_papers / chapter_question_counts ----------
    paper_counter: Counter[tuple[str, str, bool]] = Counter()
    ch_q_counter: Counter[int] = Counter()
    for q in questions:
        paper_counter[(q["exam_sitting"], q["exam_group_id"], q["is_makeup"])] += 1
        tid = q["topic_id"]
        if tid is not None and tid in topic_to_chapter:
            ch_q_counter[topic_to_chapter[tid]] += 1

    exam_papers = [
        {
            "exam_sitting": sitting,
            "exam_group_id": group_id,
            "is_makeup": is_makeup,
            "question_count": cnt,
        }
        for (sitting, group_id, is_makeup), cnt in sorted(
            paper_counter.items(),
            key=lambda item: (
                en_us_sort_key(item[0][0]),
                item[0][2],
                en_us_sort_key(item[0][1]),
            ),
        )
    ]

    chapter_question_counts = [
        [cid, cnt] for cid, cnt in sorted(ch_q_counter.items())
    ]

    # ---------- question_chapters / question_tags / question_tables ----------
    qc_pairs: set[tuple[str, int]] = set()
    qt_pairs: set[tuple[str, str]] = {
        (r["question_id"], r["table_id"])
        for r in question_tables_from_apply
        if r["question_id"] in known_question_ids
    }

    all_tags: list[dict] = []
    dz_pairs: list[tuple[str, str]] = []
    tag_seq = 0

    for q in questions:
        qid = q["id"]
        occs = occurrences_by_id[qid]

        seen_tags_for_q: set[tuple[str, str]] = set()
        for occ in occs:
            for name in occ["xchap"]:
                cid = chapter_pk_by_full_title.get(name)
                if cid is not None:
                    qc_pairs.add((qid, cid))

            for tag_type, tag_value in occ["tags"]:
                pair = (tag_type, tag_value)
                if pair in seen_tags_for_q:
                    continue
                seen_tags_for_q.add(pair)
                tag_seq += 1
                all_tags.append(
                    {
                        "id": tag_seq,
                        "question_id": qid,
                        "tag_type": tag_type,
                        "tag_value": tag_value,
                    }
                )
                if tag_type == "dz":
                    dz_pairs.append((tag_value, qid))

            if occ["table_path"]:
                tid = ref_to_table_id.get(occ["table_path"])
                if tid:
                    qt_pairs.add((qid, tid))

    q_chapter_rows = sorted(qc_pairs, key=lambda p: (en_us_sort_key(p[0]), p[1]))
    q_table_rows = sorted(qt_pairs, key=lambda p: (en_us_sort_key(p[0]), en_us_sort_key(p[1])))

    # 疾病標籤索引：對齊 en_US 順序，同標籤內依題號 en_US 確定排序（不再依賴 Postgres heap ctid）
    dz_rows = sorted(dz_pairs, key=lambda p: (en_us_sort_key(p[0]), en_us_sort_key(p[1])))
    # 示範樣本：依 idx_question_tags_value (tag_type='dz', tag_value) 索引前 1000 筆統計，與 P1 一致
    dz_sample_counter = Counter(tag_val for tag_val, _qid in dz_rows[:1000])

    # ---------- tables_ & table_chapter_counts ----------
    tables = sorted(
        [
            {
                "id": t["id"],
                "title": t["title"],
                "reason": t["reason"],
                "scope": t["scope"],
                "subject_id": t["subject_id"],
                "headers": t["headers"],
                "rows": t["rows"],
                "edited_fields": [],
                "edited_at": None,
            }
            for t in tables_raw
        ],
        key=lambda t: (
            en_us_sort_key(t["scope"]),
            en_us_nullable_sort_key(t["subject_id"]),
            en_us_sort_key(t["title"]),
            en_us_sort_key(t["id"]),
        ),
    )

    tc_counter: Counter[tuple[str, int]] = Counter()
    for qid, table_id in q_table_rows:
        tid = question_topic_id.get(qid)
        if tid is not None and tid in topic_to_chapter:
            tc_counter[(table_id, topic_to_chapter[tid])] += 1

    table_chapter_counts = [
        {"chapter_id": cid, "question_count": cnt, "table_id": table_id}
        for (table_id, cid), cnt in sorted(
            tc_counter.items(),
            key=lambda item: (en_us_sort_key(item[0][0]), item[0][1]),
        )
    ]

    # ---------- images ----------
    images = []
    for idx, img in enumerate(images_raw, start=1):
        qid = img["question_id"]
        if qid is not None and qid not in known_question_ids:
            qid = None
        images.append(
            {
                "id": idx,
                "filename": img["filename"],
                "question_id": qid,
                "option_letter": img["option_letter"],
                "caption": img["caption"],
                "image_type": img["image_type"],
                "source_kind": img["source_kind"],
                "storage_path": img["storage_path"],
            }
        )
    images.sort(
        key=lambda im: (
            en_us_nullable_sort_key(im["question_id"]),
            en_us_sort_key(im["filename"]),
            im["id"],
        )
    )

    return {
        "subjects": subjects,
        "chapters": chapters,
        "exam_groups": exam_groups,
        "exam_papers": exam_papers,
        "topics": topics,
        "chapter_question_counts": chapter_question_counts,
        "table_chapter_counts": table_chapter_counts,
        "questions": questions,
        "all_tags": all_tags,
        "dz_rows": dz_rows,
        "dz_sample_counter": dz_sample_counter,
        "q_chapter_rows": q_chapter_rows,
        "q_table_rows": q_table_rows,
        "tables": tables,
        "images": images,
    }


def write_static_bundle(dataset: dict, out_dir: Path, source_label: str) -> None:
    subjects = dataset["subjects"]
    chapters = dataset["chapters"]
    exam_groups = dataset["exam_groups"]
    exam_papers = dataset["exam_papers"]
    topics = dataset["topics"]
    chapter_question_counts = dataset["chapter_question_counts"]
    table_chapter_counts = dataset["table_chapter_counts"]
    questions = dataset["questions"]
    all_tags = dataset["all_tags"]
    dz_rows = dataset["dz_rows"]
    dz_sample_counter = dataset["dz_sample_counter"]
    q_chapter_rows = dataset["q_chapter_rows"]
    q_table_rows = dataset["q_table_rows"]
    tables = dataset["tables"]
    images = dataset["images"]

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

    topics_by_chapter: dict[int, list[dict]] = {}
    topic_to_chapter: dict[int, int] = {}
    for topic in topics:
        cid = int(topic["chapter_id"])
        topics_by_chapter.setdefault(cid, []).append(topic)
        topic_to_chapter[int(topic["id"])] = cid

    # 組合每題完整資料（保留 questions 全部欄位 + tags、chapters、table_ids、images）
    # 並記錄在 en_US ORDER BY id 下的名次，供後續保持一致順序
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

    # 驗證每份考卷對應規則與 exam_papers 一致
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
    chapter_trends = build_chapter_trends(chapters, questions_by_chapter, sittings)
    trends_summary = build_trends_summary(subjects, chapters, exam_papers, chapter_trends)

    # ---------- 寫入各靜態檔 ----------

    out_dir.mkdir(parents=True, exist_ok=True)
    file_hashes: dict[str, str] = {}
    file_sizes: list[tuple[str, int]] = []

    def emit(rel: str, obj: object, *, pretty: bool = False) -> None:
        text = dump_pretty(obj) if pretty else dump_compact(obj)
        size, digest = write_if_changed(out_dir / rel, text, PROJECT_ROOT)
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
            "table_chapter_counts": table_chapter_counts,
            "sittings": sittings,
            "chapter_trends": chapter_trends,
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
    removed_papers = remove_stale_json(out_dir / "papers", expected_paper_files)

    # 3. chapters/<chapter_id>.json
    cross_placement = load_cross_placement()
    expected_chapter_files: set[str] = set()
    for ch in sorted(chapters, key=lambda c: int(c["id"])):
        cid = int(ch["id"])
        main_qs = questions_by_chapter.get(cid, [])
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
            },
        )
    removed_chapters = remove_stale_json(out_dir / "chapters", expected_chapter_files)

    # 4. tables.json
    table_entries = []
    for tbl in tables:
        qids = sorted(
            questions_by_table.get(tbl["id"], []),
            key=lambda x: pg_id_rank.get(x, 10**9),
        )
        table_entries.append({**tbl, "question_ids": qids})
    emit("tables.json", {"tables": table_entries})

    # 5. tags.json
    dz_by_tag: dict[str, list[str]] = {}
    dz_tag_order: list[str] = []
    for tag_value, qid in dz_rows:
        if tag_value not in dz_by_tag:
            dz_by_tag[tag_value] = []
            dz_tag_order.append(tag_value)
        dz_by_tag[tag_value].append(qid)

    # 疾病頁（/diseases/<tag>）最多顯示 60 題：最新梯次在前，同梯次依題號升冪
    def _newest_first(qid: str) -> tuple[int, int, str]:
        sitting = qid.split("_", 1)[0]
        year, _, num = sitting.partition("-")
        try:
            return (-int(year), -int(num or 0), qid)
        except ValueError:
            return (0, 0, qid)

    for tag_value in dz_by_tag:
        dz_by_tag[tag_value].sort(key=_newest_first)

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

    # 5b. disease-tags.json：疾病索引側欄的搜尋用（19c）。[[疾病名, 題數], ...]，題數多的在前、同題數依名稱，
    # 題數口徑同 by_tag 的長度（和側欄原本的「N 題」一致）。瀏覽器只下載這個小檔，不碰 380 KB 的 tags.json
    emit(
        "disease-tags.json",
        sorted(([tag, len(qids)] for tag, qids in dz_by_tag.items()), key=lambda r: (-r[1], r[0])),
    )

    # 5c. trends.json：國考趨勢分析頁（/exams/trends）靜態彙總（主章題 S2 口徑）
    emit("trends.json", trends_summary)

    # 6. version.json（若各檔雜湊與總計都沒變，沿用原 exported_at 以維持 D7 逐位元穩定）
    counts = {
        "subjects": len(subjects),
        "chapters": len(chapters),
        "topics": len(topics),
        "questions": len(questions),
        "exam_papers": len(exam_papers),
        "tables": len(tables),
        "disease_tags": len(dz_by_tag),
    }
    version_path = out_dir / "version.json"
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
    v_size, _ = write_if_changed(version_path, dump_pretty(version_payload), PROJECT_ROOT)
    file_sizes.append(("version.json", v_size))

    # ---------- 摘要輸出 ----------

    total_bytes = sum(sz for _, sz in file_sizes)
    largest = sorted(file_sizes, key=lambda x: (-x[1], x[0]))[:5]
    rel_out = out_dir.relative_to(PROJECT_ROOT) if out_dir.is_relative_to(PROJECT_ROOT) else out_dir
    other_count = len(file_sizes) - len(expected_paper_files) - len(expected_chapter_files)
    print(
        f"匯出完成（來源：{source_label}）→ {rel_out}/\n"
        f"  檔案數：{len(file_sizes)} 個（papers {len(expected_paper_files)}、chapters {len(expected_chapter_files)}、其餘 {other_count}）\n"
        f"  總大小：{total_bytes / (1024 * 1024):.2f} MB（{total_bytes:,} bytes）\n"
        f"  題數：{len(questions)}、章節：{len(chapters)}、主題：{len(topics)}、比較表：{len(tables)}、疾病標籤：{len(dz_by_tag)}"
    )
    if removed_papers or removed_chapters:
        print(f"  已清除過期檔案：papers {removed_papers}、chapters {removed_chapters}")
    print("  最大 5 個檔案：")
    for rel, sz in largest:
        print(f"    {rel:<32} {sz / 1024:>8.1f} KB ({sz / (1024 * 1024):.2f} MB)")


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    ap = argparse.ArgumentParser(
        description="匯出網站靜態內容檔至 public/content-data/（預設直接從分章題本產生，不連資料庫）。",
    )
    src = ap.add_mutually_exclusive_group()
    src.add_argument(
        "--from-source",
        action="store_true",
        help="從「多保命護理分章」來源檔產生，不連資料庫（預設）",
    )
    src.add_argument(
        "--from-supabase",
        action="store_true",
        help="過渡期備援：從 Supabase 唯讀查詢匯出（僅 0020 尚未套用時可用）",
    )
    ap.add_argument(
        "--out-dir",
        type=Path,
        default=DEFAULT_OUT_DIR,
        help="輸出目錄（預設 public/content-data）",
    )
    ap.add_argument(
        "--id-map-from",
        type=Path,
        default=None,
        help="沿用既有 chapters/topics ID 的 meta.json 路徑（預設 public/content-data/meta.json）",
    )
    return ap.parse_args(argv)


def main(argv: list[str] | None = None) -> None:
    args = parse_args(argv)
    out_dir = args.out_dir.resolve()

    if args.from_supabase:
        dataset = load_dataset_from_supabase()
        write_static_bundle(dataset, out_dir, "Supabase（--from-supabase）")
    else:
        id_map_path = (
            args.id_map_from.resolve()
            if args.id_map_from is not None
            else (DEFAULT_OUT_DIR / "meta.json")
        )
        dataset = load_dataset_from_source(id_map_path)
        write_static_bundle(dataset, out_dir, "分章題本（--from-source）")


if __name__ == "__main__":
    main()
