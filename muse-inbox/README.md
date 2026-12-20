# Muse 檔案暫存區（`muse-inbox/`）

本資料夾專門接收 Muse 自動產出與回傳的草稿、查核報告與附件。

## 安全與隔離說明

- 位於 `rnhighpass-quiz/muse-inbox/`，獨立於 `src/`、`content/`、`public/`、`docs/`，**不會干擾 Next.js 建置、`build-knowledge.mjs` 或其他檢查腳本**
- `.gitignore` 已忽略本資料夾內除本 `README.md` 以外的所有檔案與子資料夾：
  - 不會造成 `git status` 雜亂或被誤 commit 進正式站
  - 切換分支、`git checkout` 或 `git pull` 皆不會覆蓋或刪除裡面已回傳的檔案

## 建議子資料夾

- `lab/`：檢查與檢驗擴充線的 Muse 稿件與醫學查核報告（例：`r3-ct-scan.md`、`medical-review-r2.md`）
- `other/`：其他不屬於檢驗線的 Muse 回傳檔案
