"""與 Postgres en_US.UTF-8（ICU/CLDR UCA）一致的字串排序鍵。

背景：
  Supabase Postgres 的資料庫 collation 是 Linux en_US.UTF-8（CLDR/ICU 排序，
  拉丁字母先於中文字、106-2_makeup_* 排在 106-2_MS_* 之前），
  但 macOS 內建 BSD libc 的 locale.strxfrm 與 Linux/ICU 不一致（中文字會排到英文前）。
  這裡優先呼叫 macOS 系統內建的 /usr/lib/libicucore.dylib（零外部套件），
  Linux 等環境則退回 glibc locale en_US.UTF-8（與 Postgres 相同），
  確保匯出的 JSON 排序與 P1 從 Supabase 匯出的結果逐字一致（D7）。
"""

from __future__ import annotations

import ctypes
import locale
import sys
from functools import lru_cache
from typing import Callable


def _build_sort_key_fn() -> Callable[[str], object]:
    if sys.platform == "darwin":
        try:
            icu = ctypes.CDLL("/usr/lib/libicucore.dylib")
            icu.ucol_open.argtypes = [ctypes.c_char_p, ctypes.POINTER(ctypes.c_int)]
            icu.ucol_open.restype = ctypes.c_void_p
            icu.ucol_getSortKey.argtypes = [
                ctypes.c_void_p,
                ctypes.c_void_p,
                ctypes.c_int32,
                ctypes.c_char_p,
                ctypes.c_int32,
            ]
            icu.ucol_getSortKey.restype = ctypes.c_int32

            err = ctypes.c_int(0)
            coll = icu.ucol_open(b"en_US", ctypes.byref(err))
            if coll and err.value <= 0:
                @lru_cache(maxsize=65536)
                def _icu_key(s: str) -> bytes:
                    u16 = s.encode("utf-16-le")
                    ulen = len(u16) // 2
                    buf_len = max(64, len(u16) * 4)
                    buf = ctypes.create_string_buffer(buf_len)
                    needed = icu.ucol_getSortKey(coll, u16, ulen, buf, buf_len)
                    if needed > buf_len:
                        buf = ctypes.create_string_buffer(needed)
                        needed = icu.ucol_getSortKey(coll, u16, ulen, buf, needed)
                    return buf.raw[:needed]

                return _icu_key
        except OSError:
            pass

    for loc in ("en_US.UTF-8", "en_US.utf8"):
        try:
            locale.setlocale(locale.LC_COLLATE, loc)

            @lru_cache(maxsize=65536)
            def _locale_key(s: str) -> str:
                return locale.strxfrm(s)

            return _locale_key
        except locale.Error:
            continue

    raise RuntimeError("找不到可用的 en_US collation（需要 macOS libicucore 或 en_US.UTF-8 locale）")


en_us_sort_key = _build_sort_key_fn()


def en_us_nullable_sort_key(s: str | None) -> tuple[int, object]:
    """對齊 Postgres 預設 ORDER BY ... ASC NULLS LAST。"""
    if s is None:
        return (1, b"" if sys.platform == "darwin" else "")
    return (0, en_us_sort_key(s))
