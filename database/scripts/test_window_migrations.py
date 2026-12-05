"""Supabase 窗口：在正式庫用「一個交易」依序疊 0013 → 0020 與各自的測試，最後一律 ROLLBACK。

用法：database/.venv/bin/python database/scripts/test_window_migrations.py
不會留下任何變更（最後 rollback；任何一步失敗也 rollback）。
"""
import re
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from lib.db import get_connection  # noqa: E402

MIG = Path(__file__).resolve().parent.parent / "migrations"
STEPS = [
    ("0013_user_last_visit.sql", "test_0013_user_last_visit.sql"),
    ("0017_drop_user_answers.sql", "test_0017_drop_user_answers.sql"),
    ("0018_user_plans.sql", "test_0018_user_plans.sql"),
    ("0019_content_edits.sql", "test_0019_content_edits.sql"),
    ("0020_slim_content.sql", "test_0020_slim_content.sql"),
]
TX = re.compile(r"^(begin|commit|rollback);\s*$", re.I | re.M)
RESET = "reset role; select set_config('request.jwt.claim.sub', '', true), set_config('request.jwt.claims', '', true);"

FINAL_CHECKS = """
do $$
declare t text; missing text := '';
begin
  foreach t in array array['user_last_visit','user_plans','content_edits','user_paper_state','user_activity',
                           'user_favorites','user_knowledge_favorites','user_table_favorites','error_reports',
                           'admins','admin_edit_log'] loop
    if not has_table_privilege('service_role', 'public.' || t, 'select') then
      missing := missing || t || ' ';
    end if;
  end loop;
  if missing <> '' then
    raise exception 'FAIL: service_role cannot select: %', missing;
  end if;
  raise notice 'PASS: service_role can read all 11 backup tables (incl. new user_last_visit / user_plans / content_edits)';
end $$;
"""


def run(cur, conn, label, sql):
    t0 = time.time()
    cur.execute(sql)
    for n in conn.notices:
        print("   ", n.strip().replace("NOTICE:  ", ""))
    conn.notices.clear()
    print(f"  ok {label} ({time.time() - t0:.1f}s)")


def main():
    conn = get_connection()
    conn.autocommit = False
    cur = conn.cursor()
    cur.execute("set local statement_timeout = '300s'")
    cur.execute("select pg_size_pretty(pg_database_size(current_database()))")
    print("Database size before:", cur.fetchone()[0])
    try:
        for mig, test in STEPS:
            print(f"== {mig}")
            run(cur, conn, mig, TX.sub("", (MIG / mig).read_text()))
            run(cur, conn, test, TX.sub("", (MIG / test).read_text()))
            cur.execute(RESET)
        print("== final checks")
        run(cur, conn, "service_role grants", FINAL_CHECKS)
        print("\nALL STEPS PASSED")
    except Exception as e:  # noqa: BLE001
        for n in conn.notices:
            print("   ", n.strip())
        print("\nFAILED:", e)
        conn.rollback()
        sys.exit(1)
    finally:
        if not conn.closed:
            conn.rollback()
            print("ROLLBACK done")
            cur = conn.cursor()
            cur.execute("select to_regclass('public.user_answers') is not null, to_regclass('public.user_plans') is null, "
                        "(select count(*) from information_schema.columns where table_schema='public' and table_name='questions')")
            ua, up_absent, qcols = cur.fetchone()
            print(f"After rollback — user_answers exists: {ua} | user_plans absent: {up_absent} | questions cols: {qcols}")
            conn.rollback()
            conn.close()


if __name__ == "__main__":
    main()
