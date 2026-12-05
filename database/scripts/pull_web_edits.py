"""
網頁上（dev mode）改過的題目與比較表 → 寫回本地來源檔，讓本地檔案維持唯一真實來源。

S1 P2（migration 0019）起，網頁編輯不再改寫 questions / tables_ 的 edited_fields，
而是寫入 content_edits（applied_at is null 為待套用修改）。
這支腳本讀出所有 applied_at is null 的紀錄，把改過的欄位寫回：
  題目：01_exam_papers 與 02_chaptered 裡同一題的每一份（02 有跨章複本）
        stem → ques:、option_a–d →（A）–（D）、answer → ans:、
        詳解 → sol:（改的是四段拆開的欄位時，與原題其餘分段合併後照
        「考點／正解為何對(錯)／其餘選項為何錯(對)／延伸提醒」重組）
  比較表：tables/**/<檔>.json 的 title、reason、headers、rows
寫回後逐題用 sync_all 的解析器重讀一次，確認讀出來跟待套用修改一致，才在 content_edits 填入 applied_at。
寫回的內容記在 多保命護理分章/analysis/題目修正紀錄.md。

用法（在 rnhighpass-quiz/）：
  database/.venv/bin/python database/scripts/pull_web_edits.py            # 預覽（預設 --dry-run）
  database/.venv/bin/python database/scripts/pull_web_edits.py --dry-run  # 同上，只預覽不寫入
  database/.venv/bin/python database/scripts/pull_web_edits.py --write    # 寫回本地並填入 applied_at
寫回後請跑 sync_all.py 與 ./database/scripts/export_all_static.sh 重新匯出靜態檔，
並在 多保命護理分章 跑 02_sync_01_to_02.py --dry-run 確認無差異。
"""

from __future__ import annotations

import argparse
import json
import sys
from datetime import datetime
from pathlib import Path
from typing import Any

import psycopg2

sys.path.insert(0, str(Path(__file__).resolve().parent))
from lib.common import CHAPTERED_BOOKS_DIR, EXAM_PAPERS_DIR, SOURCE_ROOT, TABLES_DIR  # noqa: E402
from lib.db import get_connection  # noqa: E402
from lib.parse_chapters import FIELD_PREFIXES, parse_question_block  # noqa: E402

LOG_PATH = SOURCE_ROOT / "analysis" / "題目修正紀錄.md"
SPLIT_FIELDS = ["key_point", "correct_reason", "wrong_options_reason", "extra_notes"]
QUESTION_EDITABLE_FIELDS = {
    "stem",
    "option_a",
    "option_b",
    "option_c",
    "option_d",
    "answer",
    "explanation_text",
    *SPLIT_FIELDS,
}
TABLE_EDITABLE_FIELDS = {"title", "reason", "headers", "rows"}


def sol_from(merged: dict[str, Any], edited: set[str], old_sol: str) -> str | None:
    """新的 sol 文字；詳解沒改時回傳 None"""
    if edited & set(SPLIT_FIELDS):
        # 問「何者錯誤」的題目用「正解為何錯／其餘選項為何對」，沿用原本的措辭
        wrong_style = "正解為何錯：" in old_sol
        parts = [
            ("考點：", merged.get("key_point")),
            ("正解為何錯：" if wrong_style else "正解為何對：", merged.get("correct_reason")),
            ("其餘選項為何對：" if wrong_style else "其餘選項為何錯：", merged.get("wrong_options_reason")),
            ("延伸提醒：", merged.get("extra_notes")),
        ]
        return "\n".join(f"{m}{v}" for m, v in parts if v)
    if "explanation_text" in edited:
        return merged.get("explanation_text") or ""
    return None


def field_lines(prefix: str, text: str) -> list[str]:
    """多行欄位：第一行接在前綴後面，之後每行前面一個空白（同題庫寫法）"""
    lines = text.split("\n")
    return [prefix + lines[0]] + [" " + ln.strip() for ln in lines[1:]]


def rewrite_block(block: list[str], fields: dict[str, Any]) -> tuple[list[str], dict[str, Any], set[str]]:
    """將 content_edits.fields 套到單題 markdown 區塊，回傳 (新區塊, 合併後預期值, 實際編輯欄集合)。"""
    old = parse_question_block(block)
    edited = {k for k in fields if k in QUESTION_EDITABLE_FIELDS}
    merged = {**old, **{k: fields[k] for k in edited}}
    new_sol = sol_from(merged, edited, old["explanation_text"])

    out: list[str] = []
    i = 0
    while i < len(block):
        ln = block[i]
        # 這一欄佔幾行：直到下一個欄位前綴或選項行
        j = i + 1
        while (
            j < len(block)
            and not any(block[j].startswith(p) for p in FIELD_PREFIXES)
            and not block[j].startswith("（")
        ):
            j += 1
        if ln.startswith("ques: ") and "stem" in edited:
            # ques 後面的圖片行（![…]、>、*）要留著
            tail = [x for x in block[i + 1 : j] if x.startswith(("![", ">", "*"))]
            out += field_lines("ques: ", merged["stem"]) + tail
        elif ln.startswith("（") and ln[1:2] in "ABCD" and f"option_{ln[1].lower()}" in edited:
            out.append(f"（{ln[1]}）{merged[f'option_{ln[1].lower()}']}")
        elif ln.startswith("ans: ") and "answer" in edited:
            out.append(f"ans: {merged['answer']}")
        elif ln.startswith("sol: ") and new_sol is not None:
            out += field_lines("sol: ", new_sol)
        else:
            out += block[i:j]
        i = j
    return out, merged, edited


def matches(parsed: dict[str, Any], expected: dict[str, Any], edited: set[str]) -> bool:
    for f in edited:
        if f in SPLIT_FIELDS or f == "explanation_text":
            continue  # 詳解用重組後的全文／四段比
        if (parsed.get(f) or "").strip() != (expected.get(f) or "").strip():
            return False
    sol_edited = edited & {"explanation_text", *SPLIT_FIELDS}
    if sol_edited:
        for f in SPLIT_FIELDS if sol_edited - {"explanation_text"} else ["explanation_text"]:
            if (parsed.get(f) or "").strip() != (expected.get(f) or "").strip():
                return False
    return True


def rewrite_files(
    question_edits: dict[str, dict[str, Any]],
    write: bool,
    *,
    exam_papers_dir: Path = EXAM_PAPERS_DIR,
    chaptered_books_dir: Path = CHAPTERED_BOOKS_DIR,
) -> tuple[dict[str, int], set[str], list[str]]:
    """回傳 ({題號: 改了幾份}, 在本地有找到的題號集合, 驗證失敗清單)"""
    copies: dict[str, int] = {}
    seen: set[str] = set()
    failures: list[str] = []
    paths = sorted([*exam_papers_dir.glob("*/*.md"), *chaptered_books_dir.glob("*/*.md")])
    for path in paths:
        lines = path.read_text(encoding="utf-8").split("\n")
        out: list[str] = []
        i = 0
        changed = False
        while i < len(lines):
            if not lines[i].startswith("ID: ") or lines[i][4:].strip() not in question_edits:
                out.append(lines[i])
                i += 1
                continue
            qid = lines[i][4:].strip()
            seen.add(qid)
            j = i + 1
            while j < len(lines) and not lines[j].startswith(("ID: ", "#")):
                j += 1
            # 區塊尾巴的空行不算在區塊內
            k = j
            while k > i + 1 and lines[k - 1].strip() == "":
                k -= 1
            edit = question_edits[qid]
            new_block, expected, edited = rewrite_block(lines[i:k], edit["fields"])
            check = parse_question_block(new_block)
            if not matches(check, expected, edited):
                failures.append(f"{qid}({path.name})：寫回後重讀跟 content_edits 不一致，沒有寫入")
                new_block = lines[i:k]
            elif new_block != lines[i:k]:
                changed = True
                copies[qid] = copies.get(qid, 0) + 1
            out += new_block + lines[k:j]
            i = j
        if changed and write:
            path.write_text("\n".join(out), encoding="utf-8")
    return copies, seen, failures


def merged_kb_primary(tables_dir: Path = TABLES_DIR) -> dict[str, str]:
    """merge-ledger.json 裡已合併、主檔在知識頁的 PDF 表：table_id → kb 表 ID"""
    ledger = tables_dir / "merge-ledger.json"
    if not ledger.exists():
        return {}
    pairs = json.loads(ledger.read_text(encoding="utf-8")).get("pairs", [])
    return {p["pdf"]: p["kb"] for p in pairs if p.get("status") == "merged" and p.get("primary") == "kb"}


def table_files(tables_dir: Path = TABLES_DIR) -> dict[str, Path]:
    out: dict[str, Path] = {}
    for p in tables_dir.rglob("*.json"):
        try:
            data = json.loads(p.read_text(encoding="utf-8"))
        except (json.JSONDecodeError, UnicodeDecodeError):
            continue
        if isinstance(data, dict) and data.get("table_id"):
            out[data["table_id"]] = p
    return out


def fetch_pending_edits(cur) -> tuple[dict[str, dict[str, Any]], dict[str, dict[str, Any]]]:
    """從 content_edits 讀取所有 applied_at is null 的待套用修改，依 kind 與 target_id 合併。"""
    cur.execute(
        "select id, kind, target_id, fields, created_at "
        "from content_edits "
        "where applied_at is null "
        "order by id asc"
    )
    questions: dict[str, dict[str, Any]] = {}
    tables: dict[str, dict[str, Any]] = {}

    for edit_id, kind, target_id, fields, created_at in cur.fetchall():
        if not isinstance(fields, dict):
            continue
        bucket = questions if kind == "question" else tables if kind == "table" else None
        if bucket is None:
            continue
        allowed = QUESTION_EDITABLE_FIELDS if kind == "question" else TABLE_EDITABLE_FIELDS
        filtered = {k: v for k, v in fields.items() if k in allowed}
        if not filtered:
            continue
        entry = bucket.get(target_id)
        if entry is None:
            bucket[target_id] = {
                "target_id": target_id,
                "fields": dict(filtered),
                "edit_ids": [edit_id],
                "edited_at": created_at,
            }
        else:
            entry["fields"].update(filtered)
            entry["edit_ids"].append(edit_id)
            if created_at and (entry["edited_at"] is None or created_at > entry["edited_at"]):
                entry["edited_at"] = created_at

    return dict(sorted(questions.items())), dict(sorted(tables.items()))


def run_pull(
    cur,
    *,
    write: bool,
    exam_papers_dir: Path = EXAM_PAPERS_DIR,
    chaptered_books_dir: Path = CHAPTERED_BOOKS_DIR,
    tables_dir: Path = TABLES_DIR,
    log_path: Path = LOG_PATH,
) -> dict[str, Any]:
    """執行拉回邏輯（不含 conn.commit()，由呼叫端決定是否 commit 或 rollback）。"""
    questions, tables = fetch_pending_edits(cur)

    print(f"待套用修改：題目 {len(questions)} 題、比較表 {len(tables)} 張")
    for qid, r in questions.items():
        ts = f"（最後修改 {r['edited_at']:%Y-%m-%d %H:%M}）" if r["edited_at"] else ""
        print(f"  {qid}：{', '.join(sorted(r['fields']))}{ts}")
    for tid, r in tables.items():
        ts = f"（最後修改 {r['edited_at']:%Y-%m-%d %H:%M}）" if r["edited_at"] else ""
        print(f"  比較表 {tid}：{', '.join(sorted(r['fields']))}{ts}")

    if not questions and not tables:
        return {
            "questions": 0,
            "tables": 0,
            "copies": {},
            "failures": [],
            "done_q": [],
            "done_t": [],
            "applied_edit_ids": [],
        }

    copies, seen_q, failures = rewrite_files(
        questions,
        write,
        exam_papers_dir=exam_papers_dir,
        chaptered_books_dir=chaptered_books_dir,
    )
    not_found_q = sorted(set(questions) - seen_q)
    for qid in not_found_q:
        failures.append(f"{qid}：在本地來源檔（01_exam_papers／02_chaptered）找不到這一題")
    already_synced_q = sorted(seen_q - set(copies))

    tfiles = table_files(tables_dir)
    kb_primary = merged_kb_primary(tables_dir)
    failed_t: set[str] = set()
    written_t: dict[str, list[str]] = {}
    for tid, r in tables.items():
        p = tfiles.get(tid)
        if not p:
            failures.append(f"比較表 {tid}：找不到本地 JSON")
            failed_t.add(tid)
            continue
        fields_to_apply = dict(r["fields"])
        if tid in kb_primary and {"headers", "rows"} & set(fields_to_apply):
            # C2：內容主檔在知識頁，網頁上對表格內容的修改不寫回（網頁也已關閉這類表的編輯）
            failures.append(
                f"比較表 {tid}：已和知識庫表格 {kb_primary[tid]} 合併、主檔在知識頁，表格內容的修改請改在知識頁"
            )
            fields_to_apply.pop("headers", None)
            fields_to_apply.pop("rows", None)
            if not fields_to_apply:
                failed_t.add(tid)
                continue
        data = json.loads(p.read_text(encoding="utf-8"))
        for f, val in fields_to_apply.items():
            data[f] = val
        written_t[tid] = sorted(fields_to_apply)
        if write:
            p.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    for qid in already_synced_q:
        if not any(f.startswith(qid + "(") for f in failures):
            print(f"  {qid}：本地檔案已經跟 content_edits 一樣")
    for f in failures:
        print("  ⚠", f)
    print(f"寫回：{len(copies)} 題（{sum(copies.values())} 份，含 02 跨章複本）、比較表 {len(written_t)} 張")

    if not write:
        print("\n預覽模式（--dry-run），沒有寫入檔案也沒有更新 applied_at。確認後加 --write")
        return {
            "questions": len(questions),
            "tables": len(tables),
            "copies": copies,
            "failures": failures,
            "done_q": [],
            "done_t": [],
            "applied_edit_ids": [],
        }

    done_q = [
        q
        for q in questions
        if q in seen_q and not any(f.startswith(q + "(") for f in failures)
    ]
    done_t = [t for t in tables if t in written_t and t not in failed_t]
    applied_edit_ids = [
        eid for q in done_q for eid in questions[q]["edit_ids"]
    ] + [
        eid for t in done_t for eid in tables[t]["edit_ids"]
    ]

    if applied_edit_ids:
        cur.execute(
            "update content_edits set applied_at = now() "
            "where id = any(%s) and applied_at is null",
            (applied_edit_ids,),
        )

    if done_q or done_t:
        log_path.parent.mkdir(parents=True, exist_ok=True)
        stamp = datetime.now().strftime("%Y-%m-%d %H:%M")
        with log_path.open("a", encoding="utf-8") as fh:
            fh.write(f"\n## {stamp} 網頁編輯寫回(pull_web_edits.py)\n\n")
            for q in done_q:
                fh.write(f"- {q}：{', '.join(sorted(questions[q]['fields']))}\n")
            for t in done_t:
                fh.write(f"- 比較表 {t}：{', '.join(written_t[t])}\n")

    print(
        f"已標記 applied_at：{len(done_q)} 題、{len(done_t)} 張表（共 {len(applied_edit_ids)} 筆 content_edits）；"
        f"紀錄寫在 {log_path}"
    )
    print("下一步：執行 sync_all.py 與 ./database/scripts/export_all_static.sh 重新匯出靜態檔。")

    return {
        "questions": len(questions),
        "tables": len(tables),
        "copies": copies,
        "failures": failures,
        "done_q": done_q,
        "done_t": done_t,
        "applied_edit_ids": applied_edit_ids,
    }


def main():
    ap = argparse.ArgumentParser(
        description=__doc__,
        formatter_class=argparse.RawDescriptionHelpFormatter,
    )
    mode = ap.add_mutually_exclusive_group()
    mode.add_argument(
        "--dry-run",
        action="store_true",
        help="預覽模式（預設）：只列出待套用修改，不寫回檔案也不填 applied_at",
    )
    mode.add_argument(
        "--write",
        action="store_true",
        help="寫回本地來源檔並在 content_edits 填入 applied_at",
    )
    args = ap.parse_args()

    conn = get_connection()
    try:
        cur = conn.cursor()
        try:
            run_pull(cur, write=args.write)
        except psycopg2.errors.UndefinedTable:
            conn.rollback()
            print(
                "錯誤：content_edits 資料表尚未建立（請先套用 database/migrations/0019_content_edits.sql）",
                file=sys.stderr,
            )
            sys.exit(1)
        if args.write:
            conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


if __name__ == "__main__":
    main()
