"""跨章收錄題在各章的位置 → src/data/cross-placement.json。

規格 A（docs/specs/question-sources.md）第六節：章節頁每個小節先列主章題，再列
「跨章收錄」區塊。資料庫的 question_chapters 只記「題目 ↔ 章」，不記收在那一章的
哪一節；分章題本裡跨章題實際是放在目標章的某個 H2／H3 底下，這支腳本把那個位置
匯出來，章節頁用 natural_key 對到 topic。

主章那一份的判斷與 sync_all.py 相同：所在檔案的章節全名 = chap: 的那一份；
都對不到時取第一份。其餘出現位置都算跨章收錄。

輸出：{ "章節全名": { "natural_key": [題號, ...] } }，題號依出現順序、同節去重。
建置期資料，跟著 git 提交；來源題本改過（或新梯次匯入）後重跑。

用法（在 rnhighpass-quiz/ 底下）：
  database/.venv/bin/python database/scripts/export_cross_placement.py
"""

import json
import os
import sys
from collections import defaultdict

sys.path.insert(0, os.path.dirname(__file__))
from lib.parse_chapters import natural_key_from, parse_all_chapters  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT_FILE = os.path.join(ROOT, "src", "data", "cross-placement.json")


def main():
    _subjects, chapters, _topics, questions = parse_all_chapters()
    full_title = {(c["subject_id"], c["chapter_no"]): c["full_title"] for c in chapters}

    occs_by_id = defaultdict(list)
    for q in questions:
        occs_by_id[q["id"]].append(q)

    out = defaultdict(lambda: defaultdict(list))
    total = 0
    for occs in occs_by_id.values():
        home = next(
            (o for o in occs if full_title.get((o["_subject_id"], o["_chapter_no"])) == o["chap"]),
            occs[0],
        )
        for o in occs:
            if o is home or o.get("topic_key") is None:
                continue
            ft = full_title[(o["_subject_id"], o["_chapter_no"])]
            if ft == full_title[(home["_subject_id"], home["_chapter_no"])]:
                continue  # 同一章出現兩次：不算跨章
            bucket = out[ft][natural_key_from(o["topic_key"])]
            if o["id"] not in bucket:
                bucket.append(o["id"])
                total += 1

    data = {ft: dict(keys) for ft, keys in sorted(out.items())}
    with open(OUT_FILE, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
        f.write("\n")
    print(f"{len(data)} 章、{total} 題次跨章收錄 → {os.path.relpath(OUT_FILE, ROOT)}")


if __name__ == "__main__":
    main()
