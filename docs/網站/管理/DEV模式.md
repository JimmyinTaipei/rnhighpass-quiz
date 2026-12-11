# DEV模式

> 對應程式：`src/lib/dev-mode.ts`、`src/proxy.ts`、`src/components/admin/DevToggle.tsx`、`src/app/(site)/dev/`、`src/app/(site)/admin/ui/page.tsx`
> 改了要連帶更新：[後台改題](後台改題.md)、[元件](../UI/元件.md)
> 最後核對：2026-12-11（依程式 commit 4e2e5253）

## 是什麼

讓授權管理者看到內容維護操作，也提供本機介面預覽

## 出現在哪

- 管理者可用的 DEV 切換
- 本機預覽頁與元件展示

## 規則

- 站內 DEV 內容操作與本機展示各有入口
- 正式環境限制開發路由，管理操作還須伺服器確認權限

## 資料存哪

- 啟用狀態依 DEV 設定與 cookie；管理身分由帳號核對
- 3,000 人時的讀寫量：未估
