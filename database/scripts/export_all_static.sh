#!/usr/bin/env bash
# 依序重新匯出網站所需的全部靜態題庫資料（S1 P3 起全離線，不連資料庫）。
# 先由 export_static_content.py（預設 --from-source）從分章題本產生 public/content-data/，
# 再依序由靜態內容衍生刷題索引、本機搜尋包與模擬考卷。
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

cd "$REPO_ROOT"

echo "=== [1/4] export_static_content.py ==="
"$PYTHON" database/scripts/export_static_content.py "$@"

echo ""
echo "=== [2/4] export_quiz_index.py ==="
"$PYTHON" database/scripts/export_quiz_index.py

echo ""
echo "=== [3/4] export_search_index.py ==="
"$PYTHON" database/scripts/export_search_index.py

echo ""
echo "=== [4/4] export_mock_papers.py ==="
"$PYTHON" database/scripts/export_mock_papers.py

echo ""
echo "全部靜態檔匯出完成。請確認 git diff，重新建置驗證後再部署。"
