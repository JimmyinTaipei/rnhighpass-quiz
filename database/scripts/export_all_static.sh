#!/usr/bin/env bash
# 依序重新匯出網站所需的全部靜態題庫資料（S1 P3 起全離線，不連資料庫）。
# 先由 export_static_content.py（預設 --from-source）從分章題本產生 public/content-data/（含 trends.json），
# 再依序由靜態內容與來源題本衍生刷題索引、本機搜尋包、模擬考卷、跨章位置、
# 章節考點總覽（chapter-outline.json）、知識頁段落題槽（question-slots.json / question-map.json）
# 與相關考題／章節段落對照。
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"

PYTHON="${PY:-}"
if [[ -z "$PYTHON" && -x "$REPO_ROOT/database/.venv/bin/python" ]]; then
  PYTHON="$REPO_ROOT/database/.venv/bin/python"
fi
if [[ -z "$PYTHON" ]]; then
  COMMON_GIT_DIR="$(git -C "$REPO_ROOT" rev-parse --git-common-dir 2>/dev/null || true)"
  if [[ -n "$COMMON_GIT_DIR" ]]; then
    if [[ "$COMMON_GIT_DIR" == /* ]]; then
      MAIN_ROOT="$(cd "$COMMON_GIT_DIR/.." && pwd)"
    else
      MAIN_ROOT="$(cd "$REPO_ROOT/$COMMON_GIT_DIR/.." && pwd)"
    fi
    if [[ -x "$MAIN_ROOT/database/.venv/bin/python" ]]; then
      PYTHON="$MAIN_ROOT/database/.venv/bin/python"
    fi
  fi
fi

if [[ -z "$PYTHON" ]]; then
  echo "找不到 database/.venv/bin/python；請先建立 venv 或以 PY=... 指定 Python 路徑" >&2
  exit 1
fi

NODE="${NODE:-$(command -v node || true)}"
if [[ -z "$NODE" && -x "$HOME/.nvm/versions/node/v22.19.0/bin/node" ]]; then
  NODE="$HOME/.nvm/versions/node/v22.19.0/bin/node"
fi
if [[ -z "$NODE" ]]; then
  echo "找不到 node；請先加入 PATH 或以 NODE=... 指定 Node 路徑" >&2
  exit 1
fi

SECTION_TMP="$(mktemp -d)"
trap 'rm -rf "$SECTION_TMP"' EXIT

cd "$REPO_ROOT"

echo "=== [1/10] export_static_content.py ==="
"$PYTHON" database/scripts/export_static_content.py "$@"

echo ""
echo "=== [2/10] export_quiz_index.py ==="
"$PYTHON" database/scripts/export_quiz_index.py

echo ""
echo "=== [3/10] export_search_index.py ==="
"$PYTHON" database/scripts/export_search_index.py

echo ""
echo "=== [4/10] export_mock_papers.py ==="
"$PYTHON" database/scripts/export_mock_papers.py

echo ""
echo "=== [5/10] export_cross_placement.py ==="
"$PYTHON" database/scripts/export_cross_placement.py

echo ""
echo "=== [6/10] export_chapter_outline.py ==="
"$PYTHON" database/scripts/export_chapter_outline.py

echo ""
echo "=== [7/10] resolve_knowledge_questions.py ==="
"$PYTHON" database/scripts/resolve_knowledge_questions.py

echo ""
echo "=== [8/10] section-questions + build-knowledge.mjs ==="
"$PYTHON" scripts/section-questions/export_questions.py "$SECTION_TMP"
"$PYTHON" scripts/section-questions/classify.py "$REPO_ROOT" "$SECTION_TMP"
"$PYTHON" scripts/section-questions/apply.py "$REPO_ROOT" "$SECTION_TMP"
"$NODE" scripts/build-knowledge.mjs
# 補齊新插入段落題槽在 question-map.json 的欄位
"$PYTHON" database/scripts/resolve_knowledge_questions.py

echo ""
echo "=== [9/10] export_knowledge_questions.py ==="
"$PYTHON" database/scripts/export_knowledge_questions.py

echo ""
echo "=== [10/10] chapter-section-map.mjs ==="
"$NODE" scripts/chapter-section-map.mjs

echo ""
echo "全部靜態檔與知識庫題槽匯出完成。請確認 git diff，重新建置驗證後再部署。"
