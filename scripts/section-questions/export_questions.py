"""從 public/content-data/papers/ 匯出段落考題分配要用的題目文字(id、題幹、選項、考點)到工作目錄的 questions.json。

S1 P3 起改讀靜態檔，不連資料庫（0020 刪欄後照常運作）。

用法(在 rnhighpass-quiz/)：
  database/.venv/bin/python scripts/section-questions/export_questions.py <工作目錄>
"""

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
PAPERS_DIR = ROOT / "public" / "content-data" / "papers"
FIELDS = ("id", "stem", "option_a", "option_b", "option_c", "option_d", "key_point")

out_dir = Path(sys.argv[1])
out_dir.mkdir(parents=True, exist_ok=True)
if not PAPERS_DIR.is_dir():
    raise FileNotFoundError("找不到 public/content-data/papers/，請先執行 export_static_content.py")

rows = []
for pf in sorted(PAPERS_DIR.glob("*.json")):
    for q in json.loads(pf.read_text(encoding="utf-8")).get("questions", []):
        rows.append({k: q.get(k) for k in FIELDS})

(out_dir / "questions.json").write_text(json.dumps(rows, ensure_ascii=False), encoding="utf-8")
print(f"{len(rows)} 題 → {out_dir / 'questions.json'}")
