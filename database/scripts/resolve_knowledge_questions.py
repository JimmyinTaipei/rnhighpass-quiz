"""知識庫段落 → 相關考題的對應表。

讀 src/data/knowledge/question-slots.json(由 scripts/build-knowledge.mjs 從
每篇文章的 ::questions{...} 產生)，依規則比對 public/content-data/papers/*.json
靜態題庫，把題號寫進 src/data/knowledge/question-map.json。

S1 P3 起改讀 public/content-data/papers/（由 export_static_content.py --from-source 產生），
完全不連資料庫，0020 刪欄刪表後照常運作。

為什麼不在網頁執行期查:知識頁的考題是「編輯過的清單」,需要人工增刪
(pinned / excluded),而且每次開頁都跑正規表示式比對整個題庫太浪費。

規則:
  tag     題庫 dz 標籤,用 | 分隔表示「任一」
  adm     題庫 adm 標籤(護理行政:理論、公式、制度),用 | 分隔表示「任一」
  keyword 比對題幹與選項的正規表示式(不分大小寫)
  drug    題庫 drug 標籤(存為 tag_type='other'),任一符合;
          文章裡寫 group="..." 時,建置腳本已展開成 taxonomy.yml 登記的同義詞
  寫了多種規則時必須全部符合;新到舊排序,取 limit 題(預設 8)。

question-map.json 每個欄位的 pinned(手動加入)與 excluded(手動排除)
重跑時會保留,只有 auto 會被覆寫。

用法(在 rnhighpass-quiz/ 底下):
  database/.venv/bin/python database/scripts/resolve_knowledge_questions.py
"""

from __future__ import annotations

import json
import os
import re
import sys
from pathlib import Path

sys.path.insert(0, os.path.dirname(__file__))
from lib.collation import en_us_sort_key  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
PAPERS_DIR = ROOT / "public" / "content-data" / "papers"
SLOTS_FILE = ROOT / "src" / "data" / "knowledge" / "question-slots.json"
MAP_FILE = ROOT / "src" / "data" / "knowledge" / "question-map.json"
DEFAULT_LIMIT = 8


def load_questions() -> list[tuple[str, set[str], set[str], set[str], str]]:
    if not PAPERS_DIR.is_dir():
        raise FileNotFoundError("找不到 public/content-data/papers/，請先執行 export_static_content.py")
    raw_questions: list[dict] = []
    for pf in sorted(PAPERS_DIR.glob("*.json")):
        raw_questions.extend(json.loads(pf.read_text(encoding="utf-8")).get("questions", []))

    # 與原 Postgres ORDER BY q.exam_sitting desc, q.id desc 一致
    raw_questions.sort(
        key=lambda q: (en_us_sort_key(q["exam_sitting"]), en_us_sort_key(q["id"])),
        reverse=True,
    )

    prepared: list[tuple[str, set[str], set[str], set[str], str]] = []
    for q in raw_questions:
        # 送分題沒有標準答案,放在知識頁當練習會讓人困惑
        if q.get("answer") == "送分":
            continue
        dz: set[str] = set()
        adm: set[str] = set()
        other: set[str] = set()
        for t in q.get("tags", []):
            tt = t.get("tag_type")
            tv = t.get("tag_value")
            if not tv:
                continue
            if tt == "dz":
                dz.add(tv)
            elif tt == "adm":
                adm.add(tv)
            elif tt == "other":
                other.add(tv)
        text = f"{q['stem']} {q['option_a']} {q['option_b']} {q['option_c']} {q['option_d']}"
        prepared.append((q["id"], dz, adm, other, text))
    return prepared


def resolve(
    prepared: list[tuple[str, set[str], set[str], set[str], str]],
    slot: dict,
) -> list[str]:
    tag = slot.get("tag")
    adm = slot.get("adm")
    keyword = slot.get("keyword")
    drug = slot.get("drug")
    if not tag and not adm and not keyword and not drug:
        return []

    tag_set = {t.strip() for t in tag.split("|") if t.strip()} if tag else None
    adm_set = {t.strip() for t in adm.split("|") if t.strip()} if adm else None
    drug_set = set(drug) if drug else None
    kw_re = re.compile(keyword.replace(r"\y", r"\b"), re.IGNORECASE) if keyword else None
    limit = slot.get("limit") or DEFAULT_LIMIT

    out: list[str] = []
    for qid, q_dz, q_adm, q_other, text in prepared:
        if tag_set is not None and not (q_dz & tag_set):
            continue
        if adm_set is not None and not (q_adm & adm_set):
            continue
        if drug_set is not None and not (q_other & drug_set):
            continue
        if kw_re is not None and not kw_re.search(text):
            continue
        out.append(qid)
        if len(out) >= limit:
            break
    return out


def main():
    slots = json.loads(SLOTS_FILE.read_text(encoding="utf-8"))
    existing = json.loads(MAP_FILE.read_text(encoding="utf-8")) if MAP_FILE.exists() else {}

    prepared = load_questions()
    result = {}
    empty = []
    for slot in slots:
        key = slot["qkey"]
        prev = existing.get(key, {})
        auto = resolve(prepared, slot)
        entry = {"auto": auto}
        if prev.get("pinned"):
            entry["pinned"] = prev["pinned"]
        if prev.get("excluded"):
            entry["excluded"] = prev["excluded"]
        result[key] = entry
        # 有效題數要扣掉 excluded（和前端 questionIdsFor、knowledge-status.mjs 的算法一致）
        excluded = set(prev.get("excluded") or [])
        total = len((set(auto) | set(slot.get("ids") or []) | set(prev.get("pinned") or [])) - excluded)
        if total == 0:
            empty.append(key)
        print(f"{key:48s} {len(auto):3d} 題")

    dropped = sorted(set(existing) - set(result))
    MAP_FILE.write_text(
        json.dumps(result, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )

    print(f"\n寫入 {MAP_FILE}:{len(result)} 個欄位")
    if empty:
        print("⚠ 沒有任何題目的欄位(規則可能太嚴):")
        for k in empty:
            print("   ", k)
    if dropped:
        print("⚠ 以下欄位已不存在於文章中,已移除(若有 pinned/excluded 請確認):")
        for k in dropped:
            print("   ", k)


if __name__ == "__main__":
    main()
