export interface ChangelogItem {
  text: string;
  /** 有的話，無 detail 時直接右側顯示「前往 →」；有 detail 時展開後在說明下方顯示 */
  href?: string;
  /** 選填：展開後多一段說明 */
  detail?: string;
}

export interface SiteAnnouncement {
  /** 獨立公告 ID（換新公告時改 ID，才會對已讀過舊公告的使用者再次顯示） */
  id: string;
  /** 公告內文 */
  text: string;
  /** 選填：公告可附帶前往連結 */
  href?: string;
  /** 選填：連結文字（預設「查看詳情」） */
  hrefLabel?: string;
}

/** 重要全站公告（跨頁顯示，按「知道了」標記此 ID 已讀；無公告時設為 null） */
export const SITE_ANNOUNCEMENT: SiteAnnouncement | null = null;

export interface ChangelogEntry {
  /** 選填版本鍵；省略時以 date 作為版本鍵 */
  id?: string;
  date: string;
  items: ChangelogItem[];
}

/** 取得單筆更新紀錄的版本鍵（優先用 id，否則用 date） */
export function changelogEntryKey(entry: ChangelogEntry): string {
  return entry.id ?? entry.date;
}

/** 最新一筆更新紀錄（供頂端版本更新通知橫條使用） */
export function latestChangelogEntry(): ChangelogEntry | null {
  return CHANGELOG[0] ?? null;
}

/**
 * 網站更新紀錄（新到舊，每次部署由 Opus 補一筆學生看得懂的變化）。
 */
export const CHANGELOG: readonly ChangelogEntry[] = [
  {
    id: "2026-12-24-early",
    date: "2026-12-24",
    items: [
      {
        text: "聖誕搶先開放：105–115 年護理師國考題，11 科 162 章，不登入也能刷",
        href: "/guide/start",
        detail: "第一次使用可以先看「怎麼開始」。登入後會記錄作答進度、錯題與收藏。2027/01/01 正式公開。",
      },
      {
        text: "章節頁可以直接下載多保命 PDF",
        href: "/subjects",
        detail: "在章節頁按「匯出 PDF」，可選 105–115 年或 110–115 年的題本與詳解。",
      },
    ],
  },
];
