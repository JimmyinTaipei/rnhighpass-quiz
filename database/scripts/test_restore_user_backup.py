#!/usr/bin/env python3
"""16d #13 單元測試：以假 cursor 驗證 restore_user_backup.py 僅包住 error_reports 切換 replica 模式（不連資料庫）。

執行：python3 database/scripts/test_restore_user_backup.py
"""

from __future__ import annotations

import importlib.util
from pathlib import Path
import sys
import types
import unittest
from unittest import mock

SCRIPT_DIR = Path(__file__).resolve().parent


def load_restore_module():
    """載入 restore_user_backup.py；若本機 Python 未裝 psycopg2 / dotenv，以最小 stub 取代以便離線測邏輯。"""
    if str(SCRIPT_DIR) not in sys.path:
        sys.path.insert(0, str(SCRIPT_DIR))

    if "psycopg2" not in sys.modules:
        fake_psycopg2 = types.ModuleType("psycopg2")
        fake_extras = types.ModuleType("psycopg2.extras")
        fake_extras.Json = lambda v: v
        fake_extras.execute_values = lambda cur, sql, values, page_size=500: cur.execute(sql, values)
        fake_psycopg2.extras = fake_extras
        fake_psycopg2.connect = lambda *a, **kw: (_ for _ in ()).throw(
            AssertionError("單元測試絕不可連資料庫")
        )
        sys.modules["psycopg2"] = fake_psycopg2
        sys.modules["psycopg2.extras"] = fake_extras

    if "dotenv" not in sys.modules:
        fake_dotenv = types.ModuleType("dotenv")
        fake_dotenv.load_dotenv = lambda *a, **kw: False
        sys.modules["dotenv"] = fake_dotenv

    spec = importlib.util.spec_from_file_location(
        "restore_user_backup_under_test",
        SCRIPT_DIR / "restore_user_backup.py",
    )
    assert spec and spec.loader
    mod = importlib.util.module_from_spec(spec)
    sys.modules[spec.name] = mod
    spec.loader.exec_module(mod)
    return mod


TABLE_COLUMNS: dict[str, list[str]] = {
    "user_favorites": ["user_id", "question_id", "created_at"],
    "error_reports": [
        "id",
        "user_id",
        "question_id",
        "table_id",
        "category",
        "message",
        "page_path",
        "status",
        "admin_note",
        "resolved_at",
        "created_at",
    ],
    "content_edits": ["id", "kind", "target_id", "fields", "user_id", "created_at", "applied_at"],
}


class FakeCursor:
    def __init__(
        self,
        *,
        initial_role: str = "origin",
        fail_on_table: str | None = None,
        abort_tx_on_fail: bool = False,
    ):
        self.role = initial_role
        self.fail_on_table = fail_on_table
        self.abort_tx_on_fail = abort_tx_on_fail
        self.aborted = False
        self.events: list[tuple[str, str]] = []
        self._next_fetchone = None
        self._next_fetchall: list[tuple[str]] = []

    def execute(self, sql: str, params=None):
        norm = " ".join(sql.strip().lower().split())
        if self.aborted:
            raise RuntimeError("current transaction is aborted")

        if norm == "show session_replication_role":
            self._next_fetchone = (self.role,)
            self.events.append(("show_role", self.role))
            return

        if norm.startswith("set local session_replication_role ="):
            val = norm.split("=", 1)[1].strip().strip("'")
            self.role = val
            self.events.append(("set_role", val))
            return

        if norm.startswith("select to_regclass"):
            tbl = params[0].split(".", 1)[1]
            self._next_fetchone = (f"public.{tbl}" if tbl in TABLE_COLUMNS else None,)
            return

        if "from information_schema.columns" in norm:
            tbl = params[0]
            self._next_fetchall = [(c,) for c in TABLE_COLUMNS[tbl]]
            return

        if norm.startswith("select setval("):
            tbl = params[0].split(".", 1)[1]
            self.events.append(("setval", f"{tbl}@{self.role}"))
            self._next_fetchone = (1,)
            return

        if norm.startswith('insert into "'):
            tbl = norm.split('"', 2)[1]
            self.events.append(("upsert", f"{tbl}@{self.role}"))
            if self.fail_on_table == tbl:
                if self.abort_tx_on_fail:
                    self.aborted = True
                raise RuntimeError(f"boom on {tbl}")
            return

        raise AssertionError(f"Unexpected SQL in test: {sql}")

    def fetchone(self):
        return self._next_fetchone

    def fetchall(self):
        return self._next_fetchall


class RestoreUserBackupReplicationRoleTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.mod = load_restore_module()
        cls.db_mod = sys.modules["lib.db"]

    def setUp(self):
        patcher = mock.patch.object(
            self.db_mod.psycopg2.extras,
            "execute_values",
            side_effect=lambda cur, sql, values, page_size=500: cur.execute(sql, values),
        )
        patcher.start()
        self.addCleanup(patcher.stop)

    def test_only_error_reports_uses_replica_role_and_restores_before_next_table(self):
        cur = FakeCursor(initial_role="origin")
        rows_by_table = {
            "user_favorites": [
                {"user_id": "u1", "question_id": "115-3_BM_001", "created_at": "2026-01-01T00:00:00Z"}
            ],
            "error_reports": [
                {
                    "id": i,
                    "user_id": "u1",
                    "question_id": None,
                    "table_id": None,
                    "category": "site",
                    "message": f"historical report #{i}",
                    "page_path": "/quiz",
                    "status": "new",
                    "admin_note": None,
                    "resolved_at": None,
                    "created_at": f"2026-01-{i:02d}T00:00:00Z",
                }
                for i in range(1, 26)
            ],
            "content_edits": [
                {
                    "id": 1,
                    "kind": "question",
                    "target_id": "115-3_BM_001",
                    "fields": {"answer": "A"},
                    "user_id": "u1",
                    "created_at": "2026-02-01T00:00:00Z",
                    "applied_at": None,
                }
            ],
        }

        written = self.mod.restore_into_cursor(cur, rows_by_table)
        self.assertEqual(written["user_favorites"], 1)
        self.assertEqual(written["error_reports"], 25)
        self.assertEqual(written["content_edits"], 1)
        self.assertEqual(cur.role, "origin")

        self.assertEqual(
            cur.events,
            [
                ("upsert", "user_favorites@origin"),
                ("show_role", "origin"),
                ("set_role", "replica"),
                ("upsert", "error_reports@replica"),
                ("set_role", "origin"),
                ("setval", "error_reports@origin"),
                ("upsert", "content_edits@origin"),
                ("setval", "content_edits@origin"),
            ],
        )

    def test_error_reports_failure_restores_role_and_preserves_original_error(self):
        # 情況 1：交易未 aborted，切回原角色後仍拋出原始錯誤
        cur_ok_cleanup = FakeCursor(initial_role="origin", fail_on_table="error_reports", abort_tx_on_fail=False)
        rows = {
            "error_reports": [
                {
                    "id": 1,
                    "user_id": "u1",
                    "category": "site",
                    "message": "broken row",
                    "created_at": "2026-01-02T00:00:00Z",
                }
            ]
        }
        with self.assertRaisesRegex(RuntimeError, "boom on error_reports"):
            self.mod.restore_into_cursor(cur_ok_cleanup, rows)
        self.assertEqual(cur_ok_cleanup.role, "origin")

        # 情況 2：Postgres 交易進入 aborted 狀態時，不讓復原語句掩蓋原始錯誤
        cur_aborted = FakeCursor(initial_role="origin", fail_on_table="error_reports", abort_tx_on_fail=True)
        with self.assertRaisesRegex(RuntimeError, "boom on error_reports"):
            self.mod.restore_into_cursor(cur_aborted, rows)

    def test_unexpected_replication_role_is_rejected(self):
        cur = FakeCursor(initial_role="invalid_role; drop table x")
        rows = {
            "error_reports": [
                {
                    "id": 1,
                    "user_id": "u1",
                    "category": "site",
                    "message": "historical",
                    "created_at": "2026-01-02T00:00:00Z",
                }
            ]
        }
        with self.assertRaisesRegex(RuntimeError, "非預期的 session_replication_role"):
            self.mod.restore_into_cursor(cur, rows)


if __name__ == "__main__":
    unittest.main(verbosity=2)
