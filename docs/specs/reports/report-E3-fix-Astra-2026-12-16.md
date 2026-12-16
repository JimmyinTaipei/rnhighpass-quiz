# E3 修正驗證｜Astra，2026-12-16

從 main `b2527afc` 建立 `astra-e3-fix`。未合併、未部署、未連正式資料庫。截圖位於工作區 `../e3-截圖-astra-2026-12-16/`，下文以 run 目錄標示。

驗證使用 Next 16.4.6 本機 dev（127.0.0.1:3416）、獨立無頭 Chrome（CDP 9416）、實際 Supabase SDK 與本機記憶體 HTTP 替身（127.0.0.1:54123，假會員、收藏、回報與作答 RPC）。測的是介面、瀏覽紀錄、請求與 cookie 行為，未驗證真實 OAuth、RLS 或遠端持久化。腳本支援 `node scripts/e3-member-check.mjs 9416 9.2 http://127.0.0.1:3416`，或用 `E3_BASE_URL` 指定測試站。

## 1．E3-9.2 離線登出

- 原因：鎖定的 @supabase/auth-js 2.116.0 在 GoTrueClient._signOut 收到一般網路錯誤時，先執行 removeCurrentSession → _removeSession，再回傳 error。瀏覽器 cookie 已刪，SIGNED_OUT 讓 ViewerProvider 重查身分，登出按鈕和對話框跟著卸載。動態 import 失敗本身只會進原 catch，沒有清除 session。
- 改法：離線時直接顯示錯誤。其餘由 Server Action 使用請求專屬的 SSR client，暫存 SDK 要寫的 cookie，signOut 成功才套用。請求拋錯或回報失敗都保留對話框、資料和重試按鈕。原本成功後才做的清理及跨頁廣播不變。
- 驗證：原版 9.2 失敗（run-6T7lQ1/92stats.jpg）。修後同腳本顯示「登出失敗，請檢查網路後再試」，復網重開 /stats 仍登入（run-qrp7fv/92retry.jpg、92stats.jpg）。另在同一對話框復網後模擬 Auth 503，navigator.onLine 為 true，session cookie 仍在，按鈕可用；改回 204 再按即清掉 cookie，統計頁要求登入（run-lj2rXE/92server.jpg、92success.jpg）。
