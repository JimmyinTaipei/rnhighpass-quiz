#!/usr/bin/env python3
"""從每日備份（backup/YYYY-MM-DD.ndjson.gz）預覽或還原使用者資料到 Supabase Postgres。

用法：
  # 1. 先用 wrangler 從 R2 下載（詳見 workers/backup/README.md），再用 --file 讀取（預設 dry-run）
  python database/scripts/restore_user_backup.py --date 2026-12-05 --file /tmp/backup-2026-12-05.ndjson.gz

  # 2. 只看某位使用者並對照目前資料庫列數（唯讀）
  python database/scripts/restore_user_backup.py --date 2026-12-05 --file /tmp/backup-2026-12-05.ndjson.gz \\
      --user <uuid> --compare-db

  # 3. 實際寫回（單一交易、依主鍵 upsert、重設 serial 序號）
  python database/scripts/restore_user_backup.py --date 2026-12-05 --file /tmp/backup-2026-12-05.ndjson.gz \\
      --user <uuid> --write

  # 4. 亦可直接透過 wrangler 下載到暫存檔後讀取（結束即自動刪除暫存檔）
  python database/scripts/restore_user_backup.py --date 2026-12-05 --from-r2 [--dry-run | --write]
"""

from __future__ import annotations

import argparse
from dataclasses import dataclass
import gzip
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
from typing import Any
import uuid

SCRIPT_DIR = Path(__file__).resolve().parent
REPO_ROOT = SCRIPT_DIR.parent.parent
BACKUP_WORKER_DIR = REPO_ROOT / "workers" / "backup"
DEFAULT_BUCKET = "rnhighpass-backup"

if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from lib.db import get_connection, upsert  # noqa: E402


@dataclass(frozen=True)
class RestoreTableSpec:
    name: str
    pk: tuple[str, ...]
    json_cols: tuple[str, ...] = ()
    serial_col: str | None = None
    user_col: str = "user_id"


# 還原順序：admins 優先，其餘各表均依 auth.users(id) 外鍵獨立存在
RESTORE_TABLE_SPECS: tuple[RestoreTableSpec, ...] = (
    RestoreTableSpec("admins", pk=("user_id",)),
    RestoreTableSpec("user_paper_state", pk=("user_id", "paper"), json_cols=("state",)),
    RestoreTableSpec("user_activity", pk=("user_id",), json_cols=("days",)),
    RestoreTableSpec("user_favorites", pk=("user_id", "question_id")),
    RestoreTableSpec("user_knowledge_favorites", pk=("user_id", "target")),
    RestoreTableSpec("user_table_favorites", pk=("user_id", "table_id")),
    RestoreTableSpec("user_last_visit", pk=("user_id",)),
    RestoreTableSpec("user_plans", pk=("id",), json_cols=("scope",)),
    RestoreTableSpec("error_reports", pk=("id",), serial_col="id"),
    RestoreTableSpec("admin_edit_log", pk=("id",), json_cols=("before", "after"), serial_col="id"),
    RestoreTableSpec("content_edits", pk=("id",), json_cols=("fields",), serial_col="id"),
)

TABLE_SPEC_BY_NAME: dict[str, RestoreTableSpec] = {s.name: s for s in RESTORE_TABLE_SPECS}
DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
ALLOWED_REPLICATION_ROLES = frozenset({"origin", "replica", "local"})


@dataclass
class ParsedBackup:
    meta: dict[str, Any]
    raw_counts: dict[str, int]
    rows_by_table: dict[str, list[dict[str, Any]]]
    auth_users: list[dict[str, Any]]
    unknown_tables: dict[str, int]


def open_ndjson(path: Path):
    """開啟 .ndjson.gz（偵測 gzip magic header 或副檔名）或純文字 .ndjson。"""
    with path.open("rb") as fh:
        magic = fh.read(2)
    if magic == b"\x1f\x8b" or path.suffix == ".gz":
        return gzip.open(path, "rt", encoding="utf-8")
    return path.open("r", encoding="utf-8")


def validate_date(date_str: str) -> str:
    if not DATE_RE.match(date_str):
        raise ValueError(f"日期格式須為 YYYY-MM-DD，收到：{date_str!r}")
    return date_str


def validate_uuid(user_str: str) -> str:
    try:
        return str(uuid.UUID(user_str))
    except ValueError as exc:
        raise ValueError(f"--user 不是合法的 UUID：{user_str!r}") from exc


def load_backup_file(
    path: Path,
    *,
    expected_date: str | None = None,
    user_id: str | None = None,
    only_tables: set[str] | None = None,
) -> ParsedBackup:
    if not path.is_file():
        raise FileNotFoundError(f"找不到備份檔：{path}")

    meta: dict[str, Any] | None = None
    raw_counts: dict[str, int] = {}
    rows_by_table: dict[str, list[dict[str, Any]]] = {s.name: [] for s in RESTORE_TABLE_SPECS}
    auth_users: list[dict[str, Any]] = []
    unknown_tables: dict[str, int] = {}

    with open_ndjson(path) as fh:
        for lineno, raw_line in enumerate(fh, start=1):
            line = raw_line.strip()
            if not line:
                continue
            try:
                obj = json.loads(line)
            except json.JSONDecodeError as exc:
                raise ValueError(f"第 {lineno} 行 JSON 解析失敗：{exc}") from exc

            if not isinstance(obj, dict):
                raise ValueError(f"第 {lineno} 行格式錯誤：必須為 JSON 物件")

            if lineno == 1:
                if obj.get("type") != "meta":
                    raise ValueError("第一行必須是 meta（type == 'meta'）")
                if obj.get("version") != 1:
                    raise ValueError(f"不支援的備份格式版本：{obj.get('version')!r}")
                meta = obj
                if expected_date and meta.get("date") != expected_date:
                    raise ValueError(
                        f"備份檔日期不符：--date 為 {expected_date}，但檔案 meta.date 為 {meta.get('date')}"
                    )
                continue

            table = obj.get("table")
            row = obj.get("row")
            if not isinstance(table, str) or not isinstance(row, dict):
                raise ValueError(f"第 {lineno} 行缺少合法的 table / row 欄位")

            raw_counts[table] = raw_counts.get(table, 0) + 1

            if table == "auth_users":
                if user_id is None or row.get("id") == user_id:
                    auth_users.append(row)
                continue

            spec = TABLE_SPEC_BY_NAME.get(table)
            if spec is None:
                unknown_tables[table] = unknown_tables.get(table, 0) + 1
                continue

            if only_tables is not None and table not in only_tables:
                continue

            if user_id is not None and row.get(spec.user_col) != user_id:
                continue

            rows_by_table[table].append(row)

    if meta is None:
        raise ValueError("備份檔為空或缺少 meta 行")

    # 核對實際讀到的各表列數與 meta.counts 一致，防止檔案截斷或損毀
    meta_counts = meta.get("counts")
    if isinstance(meta_counts, dict):
        mismatches: list[str] = []
        all_keys = set(meta_counts.keys()) | set(raw_counts.keys())
        for k in sorted(all_keys):
            expected = int(meta_counts.get(k, 0))
            actual = raw_counts.get(k, 0)
            if expected != actual:
                mismatches.append(f"{k}: meta={expected}, actual={actual}")
        if mismatches:
            raise ValueError("備份檔列數與 meta.counts 不一致（檔案可能截斷）：" + "; ".join(mismatches))

    return ParsedBackup(
        meta=meta,
        raw_counts=raw_counts,
        rows_by_table=rows_by_table,
        auth_users=auth_users,
        unknown_tables=unknown_tables,
    )


def table_exists(cur, table_name: str) -> bool:
    cur.execute("select to_regclass(%s)", (f"public.{table_name}",))
    return cur.fetchone()[0] is not None


def get_table_columns(cur, table_name: str) -> list[str]:
    cur.execute(
        """
        select column_name
        from information_schema.columns
        where table_schema = 'public' and table_name = %s
        order by ordinal_position
        """,
        (table_name,),
    )
    return [r[0] for r in cur.fetchall()]


def compare_with_db(
    cur,
    backup: ParsedBackup,
    *,
    user_id: str | None = None,
) -> dict[str, int | None]:
    """唯讀查詢目前資料庫各表列數，與備份檔對照。不存在的表回傳 None。"""
    db_counts: dict[str, int | None] = {}
    if user_id:
        cur.execute("select count(*) from auth.users where id = %s", (user_id,))
    else:
        cur.execute("select count(*) from auth.users")
    db_counts["auth_users"] = int(cur.fetchone()[0])

    for spec in RESTORE_TABLE_SPECS:
        if not table_exists(cur, spec.name):
            db_counts[spec.name] = None
            continue
        if user_id:
            cur.execute(
                f'select count(*) from public."{spec.name}" where "{spec.user_col}" = %s',
                (user_id,),
            )
        else:
            cur.execute(f'select count(*) from public."{spec.name}"')
        db_counts[spec.name] = int(cur.fetchone()[0])
    return db_counts


def restore_into_cursor(
    cur,
    rows_by_table: dict[str, list[dict[str, Any]]],
) -> dict[str, int]:
    """在呼叫端已開啟的交易 cursor 中，依主鍵將各表資料 upsert 寫回並重設 bigserial 序號。"""
    written: dict[str, int] = {}

    for spec in RESTORE_TABLE_SPECS:
        rows = rows_by_table.get(spec.name, [])
        if not rows:
            written[spec.name] = 0
            continue

        if not table_exists(cur, spec.name):
            raise RuntimeError(
                f"目標資料庫缺少資料表 public.{spec.name}（備份中有 {len(rows)} 列），無法還原"
            )

        db_cols = get_table_columns(cur, spec.name)
        db_col_set = set(db_cols)

        # 以第一列的欄位為基準，並確認所有列欄位一致且皆存在於目標資料表
        row_cols = [c for c in db_cols if c in rows[0]]
        extra_cols = sorted(set(rows[0].keys()) - db_col_set)
        if extra_cols:
            raise RuntimeError(
                f"表 public.{spec.name} 備份含有資料庫不存在的欄位：{extra_cols}"
            )
        missing_pk = [c for c in spec.pk if c not in row_cols]
        if missing_pk:
            raise RuntimeError(
                f"表 public.{spec.name} 備份缺少主鍵欄位：{missing_pk}"
            )

        normalized_rows = [{c: row.get(c) for c in row_cols} for row in rows]
        # #13：error_reports 有 BEFORE INSERT 限流與 created_at := now() 觸發器（0022／0023），
        # 維運還原歷史備份時僅對 error_reports 暫切 session_replication_role = 'replica'，
        # 完整保留備份的 created_at 且容許跨多日累積超過 20 筆的歷史回報；寫完立即恢復原角色。
        prev_role: str | None = None
        if spec.name == "error_reports":
            cur.execute("show session_replication_role")
            role_row = cur.fetchone()
            prev_role = str(role_row[0]).strip().lower() if role_row else "origin"
            if prev_role not in ALLOWED_REPLICATION_ROLES:
                raise RuntimeError(f"非預期的 session_replication_role：{prev_role!r}")
            cur.execute("set local session_replication_role = 'replica'")

        try:
            count = upsert(
                cur,
                spec.name,
                normalized_rows,
                conflict_cols=list(spec.pk),
                json_cols=spec.json_cols,
            )
        except Exception:
            if prev_role is not None:
                try:
                    cur.execute(f"set local session_replication_role = '{prev_role}'")
                except Exception:
                    # 若 Postgres 交易已進入 aborted 狀態，外層 rollback 會自動復原 SET LOCAL，不掩蓋原始錯誤
                    pass
            raise
        else:
            if prev_role is not None:
                cur.execute(f"set local session_replication_role = '{prev_role}'")

        written[spec.name] = count

        if spec.serial_col:
            cur.execute(
                f"""
                select setval(
                  pg_get_serial_sequence(%s, %s),
                  greatest(coalesce((select max("{spec.serial_col}") from public."{spec.name}"), 1), 1),
                  (select max("{spec.serial_col}") from public."{spec.name}") is not null
                )
                """,
                (f"public.{spec.name}", spec.serial_col),
            )

    return written


def fetch_from_r2(date_str: str, dest: Path, *, local: bool, bucket: str) -> None:
    obj_path = f"{bucket}/backup/{date_str}.ndjson.gz"
    mode_flag = "--local" if local else "--remote"
    cmd = ["npx", "wrangler", "r2", "object", "get", obj_path, mode_flag, "--file", str(dest)]
    cwd = BACKUP_WORKER_DIR if BACKUP_WORKER_DIR.is_dir() else REPO_ROOT
    res = subprocess.run(cmd, cwd=cwd, capture_output=True, text=True)
    if res.returncode != 0:
        detail = (res.stderr or res.stdout or "").strip()
        raise RuntimeError(f"wrangler 下載 R2 物件失敗（{obj_path}）：{detail}")


def resolve_local_file(date_str: str) -> Path | None:
    candidates = [
        Path(f"backup/{date_str}.ndjson.gz"),
        Path(f"backup-{date_str}.ndjson.gz"),
        Path(f"/tmp/backup-{date_str}.ndjson.gz"),
    ]
    for p in candidates:
        if p.is_file():
            return p
    return None


def print_summary(
    backup: ParsedBackup,
    *,
    source_label: str,
    user_id: str | None,
    only_tables: set[str] | None,
    db_counts: dict[str, int | None] | None,
) -> None:
    meta = backup.meta
    skipped = meta.get("skipped") or []
    print(f"備份來源：{source_label}")
    print(
        f"備份版本：v{meta.get('version')}｜日期：{meta.get('date')}｜產生時間：{meta.get('generated_at')}"
    )
    print(f"備份時略過的表：{', '.join(skipped) if skipped else '無'}")
    if user_id:
        print(f"篩選使用者：{user_id}")
    if only_tables:
        print(f"篩選資料表：{', '.join(sorted(only_tables))}")
    print()

    header = f"{'資料表':<28} {'備份總列數':>10} {'預計寫回':>10}"
    if db_counts is not None:
        header += f" {'資料庫現有':>10} {'比對':>8}"
    header += "  備註"
    print(header)
    print("-" * len(header) + "------------")

    # auth_users 單獨列在最前面（只供對照，不寫回 public 表）
    auth_raw = backup.raw_counts.get("auth_users", 0)
    auth_matched = len(backup.auth_users)
    line = f"{'auth_users':<28} {auth_raw:>10} {'(不寫入)':>10}"
    if db_counts is not None:
        db_val = db_counts.get("auth_users")
        db_s = str(db_val) if db_val is not None else "MISSING"
        diff = "OK" if db_val == auth_matched else f"diff({auth_matched - (db_val or 0):+d})"
        line += f" {db_s:>10} {diff:>8}"
    line += f"  帳號對照清單（符合 {auth_matched} 筆）"
    print(line)

    total_to_write = 0
    for spec in RESTORE_TABLE_SPECS:
        raw_n = backup.raw_counts.get(spec.name, 0)
        write_n = len(backup.rows_by_table.get(spec.name, []))
        total_to_write += write_n

        notes: list[str] = []
        if spec.name in skipped:
            notes.append("備份時表不存在（已略過）")
        elif only_tables is not None and spec.name not in only_tables:
            notes.append("未在 --tables 內")
        elif write_n == 0:
            notes.append("無需寫入")
        else:
            notes.append(f"upsert ({', '.join(spec.pk)})")

        row_line = f"{spec.name:<28} {raw_n:>10} {write_n:>10}"
        if db_counts is not None:
            db_val = db_counts.get(spec.name)
            if db_val is None:
                db_s = "MISSING"
                diff = "OK" if write_n == 0 else "NO_TBL"
            else:
                db_s = str(db_val)
                diff = "OK" if db_val == write_n else f"diff({write_n - db_val:+d})"
            row_line += f" {db_s:>10} {diff:>8}"
        row_line += "  " + "；".join(notes)
        print(row_line)

    if backup.unknown_tables:
        print()
        print("警告：備份中含有未定義還原規則的資料表：")
        for tbl, cnt in sorted(backup.unknown_tables.items()):
            print(f"  - {tbl}: {cnt} 列")

    print()
    print(f"預計寫回總列數：{total_to_write} 列")


def build_parser() -> argparse.ArgumentParser:
    p = argparse.ArgumentParser(
        description="從每日備份（backup/YYYY-MM-DD.ndjson.gz）預覽或還原使用者資料（預設 dry-run）。"
    )
    p.add_argument("--date", help="備份日期（YYYY-MM-DD，台北時間）")
    p.add_argument("--file", type=Path, help="本機備份檔路徑（.ndjson.gz 或 .ndjson）")
    p.add_argument("--user", help="只還原指定使用者的 UUID（依 user_id 篩選）")
    p.add_argument(
        "--tables",
        help="只還原指定資料表（逗號分隔，例如 user_paper_state,user_activity）",
    )
    p.add_argument(
        "--bucket",
        default=DEFAULT_BUCKET,
        help=f"搭配 --from-r2 / --local-r2 使用的 R2 bucket 名稱（預設 {DEFAULT_BUCKET}）",
    )

    fetch_group = p.add_mutually_exclusive_group()
    fetch_group.add_argument(
        "--from-r2",
        action="store_true",
        help="透過 wrangler r2 object get --remote 暫存下載指定日期的備份檔",
    )
    fetch_group.add_argument(
        "--local-r2",
        action="store_true",
        help="透過 wrangler r2 object get --local 從本機模擬 R2 下載指定日期的備份檔",
    )

    mode_group = p.add_mutually_exclusive_group()
    mode_group.add_argument(
        "--dry-run",
        action="store_true",
        help="只預覽各表預計寫回列數，不寫入資料庫（預設行為）",
    )
    mode_group.add_argument(
        "--write",
        action="store_true",
        help="實際寫回資料庫（單一交易、依主鍵 upsert）",
    )

    p.add_argument(
        "--compare-db",
        action="store_true",
        help="連線資料庫（唯讀）對照備份列數與目前資料庫列數",
    )
    return p


def main(argv: list[str] | None = None) -> int:
    parser = build_parser()
    args = parser.parse_args(argv)

    if not args.date and not args.file:
        parser.error("請至少指定 --date YYYY-MM-DD 或 --file <路徑>")
    if (args.from_r2 or args.local_r2) and not args.date:
        parser.error("使用 --from-r2 或 --local-r2 時必須指定 --date YYYY-MM-DD")

    expected_date = validate_date(args.date) if args.date else None
    user_id = validate_uuid(args.user) if args.user else None

    only_tables: set[str] | None = None
    if args.tables:
        only_tables = {t.strip() for t in args.tables.split(",") if t.strip()}
        unknown = sorted(only_tables - set(TABLE_SPEC_BY_NAME.keys()))
        if unknown:
            parser.error(f"--tables 包含不認識的資料表：{', '.join(unknown)}")

    with tempfile.TemporaryDirectory(prefix="rnhighpass-restore-") as tmpdir:
        if args.file:
            backup_path = args.file
            source_label = str(backup_path)
        elif args.from_r2 or args.local_r2:
            assert expected_date is not None
            backup_path = Path(tmpdir) / f"{expected_date}.ndjson.gz"
            fetch_from_r2(expected_date, backup_path, local=args.local_r2, bucket=args.bucket)
            mode_txt = "local R2" if args.local_r2 else "remote R2"
            source_label = f"{mode_txt}:{args.bucket}/backup/{expected_date}.ndjson.gz"
        else:
            assert expected_date is not None
            found = resolve_local_file(expected_date)
            if found is None:
                print(
                    f"錯誤：本機找不到 {expected_date} 的備份檔。\n"
                    f"請先用以下指令從 R2 下載，再以 --file 指定，或加上 --from-r2：\n"
                    f"  cd workers/backup && npx wrangler r2 object get "
                    f"{args.bucket}/backup/{expected_date}.ndjson.gz --remote "
                    f"--file /tmp/backup-{expected_date}.ndjson.gz\n"
                    f"  python database/scripts/restore_user_backup.py "
                    f"--date {expected_date} --file /tmp/backup-{expected_date}.ndjson.gz",
                    file=sys.stderr,
                )
                return 2
            backup_path = found
            source_label = str(backup_path)

        backup = load_backup_file(
            backup_path,
            expected_date=expected_date,
            user_id=user_id,
            only_tables=only_tables,
        )

        db_counts: dict[str, int | None] | None = None
        if args.compare_db:
            conn = get_connection()
            try:
                with conn.cursor() as cur:
                    db_counts = compare_with_db(cur, backup, user_id=user_id)
            finally:
                conn.close()

        print_summary(
            backup,
            source_label=source_label,
            user_id=user_id,
            only_tables=only_tables,
            db_counts=db_counts,
        )

        if not args.write:
            print("目前為 dry-run 模式，未寫入資料庫；確認無誤後加上 --write 才會執行還原。")
            return 0

        if backup.unknown_tables:
            print("錯誤：備份檔含未知資料表，--write 模式中止以免遺漏資料。", file=sys.stderr)
            return 1

        conn = get_connection()
        try:
            with conn.cursor() as cur:
                written = restore_into_cursor(cur, backup.rows_by_table)
            conn.commit()
        except Exception:
            conn.rollback()
            raise
        finally:
            conn.close()

        total_written = sum(written.values())
        print(f"還原完成（單一交易已 commit）：共寫回 {total_written} 列。")
        for spec in RESTORE_TABLE_SPECS:
            n = written.get(spec.name, 0)
            if n > 0:
                print(f"  - {spec.name}: {n} 列")
        return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except (ValueError, FileNotFoundError, RuntimeError) as err:
        print(f"錯誤：{err}", file=sys.stderr)
        raise SystemExit(1)
