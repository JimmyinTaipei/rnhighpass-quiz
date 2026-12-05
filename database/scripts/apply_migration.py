"""套用一支 migration 到正式庫（檔案本身含 begin/commit），接著跑對應的 test_ 檔（測試內含 rollback）。

用法：database/.venv/bin/python database/scripts/apply_migration.py 0013_user_last_visit.sql [test_0013_user_last_visit.sql]
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from lib.db import get_connection  # noqa: E402

MIG = Path(__file__).resolve().parent.parent / "migrations"


def run_file(conn, name):
    cur = conn.cursor()
    cur.execute((MIG / name).read_text())
    for n in conn.notices:
        print("   ", n.strip().replace("NOTICE:  ", ""))
    conn.notices.clear()
    print(f"  ok {name}")


def main():
    conn = get_connection()
    conn.autocommit = True  # 檔案自己的 begin/commit/rollback 決定交易
    run_file(conn, sys.argv[1])
    for t in sys.argv[2:]:
        run_file(conn, t)
    conn.close()


if __name__ == "__main__":
    main()
