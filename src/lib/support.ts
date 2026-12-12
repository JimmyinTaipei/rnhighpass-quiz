/** 每個金額使用獨立的綠界付款頁，自訂金額在站外輸入 */
export const SUPPORT_AMOUNTS = [100, 300, 500, 1000, "custom"] as const;
export type SupportAmount = (typeof SUPPORT_AMOUNTS)[number];
export const SUPPORT_URLS: Record<SupportAmount, string> = {
  100: "https://p.ecpay.com.tw/DBBBECA",
  300: "https://p.ecpay.com.tw/D94E00C",
  500: "https://p.ecpay.com.tw/254F3C5",
  1000: "https://p.ecpay.com.tw/6AD0710",
  custom: "https://p.ecpay.com.tw/95CE59D",
};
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
