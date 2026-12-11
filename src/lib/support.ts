// 贊助頁（/support）的設定。綠界連結還在申請：拿到之後只改 SUPPORT_URL 這一個常數，
// 贊助頁的按鈕就會自動啟用（批次 D 33c）。

/** 贊助連結（綠界）。null＝申請中，按鈕停用並寫「贊助連結申請中」 */
export const SUPPORT_URL: string | null = null;

/** 金額選項（新台幣）；null 代表「自訂」（到綠界頁面自行輸入） */
export const SUPPORT_AMOUNTS: readonly (number | null)[] = [100, 300, 500, 1000, null];
export const SUPPORT_DEFAULT_AMOUNT = 300;

export const SUPPORT_CONTACT = {
  email: "jimmyni312@gmail.com",
  threads: { label: "@rnhighpass", href: "https://www.threads.com/@rnhighpass" },
  instagram: { label: "@rnhighpass", href: "https://www.instagram.com/rnhighpass/" },
  ownerThreads: { label: "@jimmyni312", href: "https://www.threads.com/@jimmyni312" },
} as const;

/** 每月、每年的維運花費（約數，以各服務帳單為準） */
export const SUPPORT_COSTS: readonly { item: string; amount: string; when: string }[] = [
  { item: "Cloudflare Workers 付費方案（網站主機）", amount: "約 US$5／月（約 NT$160）", when: "每月固定" },
  { item: "網域", amount: "約 NT$350／年", when: "每年一次" },
  {
    item: "Supabase 付費版（資料庫）",
    amount: "約 US$25／月（約 NT$800）",
    when: "考季：每年約 5–7 月（考前三個月），讓考前人多時登入、存紀錄不會卡",
  },
];
