"""穩定的 chapters.id 與 topics.id 對應與配置（供 --from-source 與 sync_all.py 共用）。

背景：
- 網站網址（/chapters/<id>）、quiz-index.json 與管理統計（admin_content_heat）都使用
  既有的 chapters.id（325..486）與 topics.id（5695..8541）。
- S1 P3 後 export_static_content.py 預設 --from-source 不連資料庫；讀取已 commit 的
  public/content-data/meta.json 即可完整保留所有既有章節與主題 ID。
- 若未來分章題本新增章節或小節，export_static_content.py 與 sync_all.py 共用這份規則，
  依確定順序從 max_id + 1 配號，確保靜態檔與 Supabase 內的 ID 永遠一致。
"""

from __future__ import annotations

import json
from pathlib import Path

from .parse_chapters import natural_key_from

# 若全新環境尚未有 meta.json，沿用目前正式庫的起始編號（162*2+1 與 2847*2+1）
DEFAULT_CHAPTER_START_ID = 325
DEFAULT_TOPIC_START_ID = 5695


def load_existing_id_maps(
    meta_path: Path,
) -> tuple[dict[tuple[str, str], int], dict[tuple[int, str], int]]:
    """從既有的 public/content-data/meta.json 讀取 chapter 與 topic ID 對照表。"""
    chapter_ids: dict[tuple[str, str], int] = {}
    topic_ids: dict[tuple[int, str], int] = {}
    if not meta_path.exists():
        return chapter_ids, topic_ids

    data = json.loads(meta_path.read_text(encoding="utf-8"))
    for ch in data.get("chapters", []):
        chapter_ids[(ch["subject_id"], ch["chapter_no"])] = int(ch["id"])
    for tp in data.get("topics", []):
        topic_ids[(int(tp["chapter_id"]), tp["natural_key"])] = int(tp["id"])
    return chapter_ids, topic_ids


def allocate_chapter_ids(
    chapters: list[dict],
    existing: dict[tuple[str, str], int],
) -> dict[tuple[str, str], int]:
    """保留既有 (subject_id, chapter_no) -> id；新章節依來源順序從 max+1 配置。"""
    result = dict(existing)
    next_id = max(result.values(), default=DEFAULT_CHAPTER_START_ID - 1) + 1
    for ch in chapters:
        key = (ch["subject_id"], ch["chapter_no"])
        if key not in result:
            result[key] = next_id
            next_id += 1
    return result


def allocate_topic_ids(
    topics_by_chapter: dict[tuple[str, str], list[dict]],
    chapter_pk_by_key: dict[tuple[str, str], int],
    existing: dict[tuple[int, str], int],
) -> dict[tuple[int, str], int]:
    """保留既有 (chapter_id, natural_key) -> id；新主題依 level 2 再 level 3 順序從 max+1 配置。"""
    result = dict(existing)
    next_id = max(result.values(), default=DEFAULT_TOPIC_START_ID - 1) + 1

    # 先 level 2、再 level 3，與 sync_all.py 既有插入順序完全一致
    for level in (2, 3):
        for chapter_key, topics in topics_by_chapter.items():
            chapter_id = chapter_pk_by_key[chapter_key]
            for t in topics:
                if t["level"] != level:
                    continue
                tkey = (chapter_id, t["natural_key"])
                if tkey not in result:
                    result[tkey] = next_id
                    next_id += 1
    return result


def resolve_topic_id(
    chapter_id: int | None,
    topic_key,
    topic_pk: dict[tuple[int, str], int],
) -> int | None:
    if chapter_id is None or topic_key is None:
        return None
    return topic_pk.get((chapter_id, natural_key_from(topic_key)))
