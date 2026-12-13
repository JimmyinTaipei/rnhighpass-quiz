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
    id: "2026-12-13-b",
    date: "2026-12-13",
    items: [
      {
        text: "新增「國考章節趨勢」分析頁：可切換「佔比（%）／題數」與「近 5 年／近 3 年／近 10 年」，直接查看單科章節熱度圖、全站升溫／降溫排行，並可展開各科 80/20 集中度與四象限策略分析",
        href: "/exams/trends",
      },
    ],
  },
  {
    id: "2026-12-13",
    date: "2026-12-13",
    items: [
      { text: "首頁與做題統計的「最需要加強的章節」前面加上科目標籤，「各科目前錯題」的長條改成各科自己的顏色", href: "/stats" },
      { text: "疾病頁的題目清單，同一梯次會先照考科（基醫、基護行政、內外、產兒、精社）排，再照題號排", href: "/diseases" },
    ],
  },
  {
    id: "2026-12-12-c",
    date: "2026-12-12",
    items: [
      { text: "沒登入也能直接做章節、疾病、知識頁的考題，可以對答案、看詳解；離開後這輪不會保存，登入後才會記錄進度與錯題" },
    ],
  },
  {
    id: "2026-12-12-b",
    date: "2026-12-12",
    items: [
      { text: "贊助頁可以直接選金額前往綠界贊助", href: "/support" },
      { text: "還沒登入時打開刷題、收藏本、統計，會在原頁說明登入後能做什麼，不再跳回首頁" },
      { text: "沒登入用 Google 表單回報問題時，題號會自動填好" },
      { text: "比較表與做題統計的科目切換，和錯題管理、收藏本一致" },
      { text: "搜尋的梯次「從／到」選反時，另一端會自動跟著調整", href: "/search" },
    ],
  },
  {
    id: "2026-12-12",
    date: "2026-12-12",
    items: [
      { text: "歷年考題的「整卷模擬」可以選作答方式：仿真國考模擬，或像平常一樣邊寫邊對答", href: "/exams" },
      { text: "刷題做到一半可以「離開並記錄」，已答的題目會留下來，下次從沒做的題接著寫" },
      { text: "從表格或知識頁返回時，會回到原本那一題，詳解維持展開" },
      { text: "詳解裡的疾病標籤點了會跳出小卡片，不用換頁" },
      { text: "疾病索引加上分頁與編號；疾病頁可以篩選作答狀態、改成新到舊排序", href: "/diseases" },
      { text: "錯題管理和收藏本的科目切換方式統一" },
    ],
  },
  {
    id: "2026-12-11-b",
    date: "2026-12-11",
    items: [
      { text: "國考趨勢與首頁「這週」長條圖改成刻度線，點一根長條就能看到當年或當天的題數" },
      { text: "章節「匯出本章 PDF」會跟著目前的梯次範圍篩題" },
      { text: "國考目標的考試日過了以後，可以直接刪除這個目標（作答紀錄會保留）", href: "/plan" },
      { text: "使用說明新增「資料存在哪裡」：哪些資料跟著帳號、哪些只在這台裝置", href: "/guide" },
    ],
  },
  {
    id: "2026-12-11",
    date: "2026-12-11",
    items: [
      { text: "刷題時點選項就直接對答，不用再按「送出」；答對後仍可標「不確定」，明天會再出一次" },
      { text: "知識面板：電腦與 iPad 改成置中彈窗；手機先升到一半，往上滑全開、往下滑關閉" },
      { text: "返回鍵不會再在章節頁和科目頁之間繞圈；用章節選單換章後，返回會回到原本的地方" },
      { text: "收藏本的題數跟清單同步，另一台裝置取消收藏後數字也會更新", href: "/favorites" },
      { text: "取消收藏可以按「復原」；錯題管理、做題統計、設定頁的手機排版整理", href: "/mistakes" },
      { text: "新增贊助頁（贊助連結申請中）", href: "/support" },
    ],
  },
  {
    id: "2026-12-07-b14",
    date: "2026-12-07",
    items: [
      {
        text: "Google 登入改為每次顯示帳號選擇畫面，手機與電腦切換帳號更方便",
      },
      {
        text: "國考模擬頁首「回首頁」按鈕移至左上角，並於全站頂端新增版本更新通知橫條",
        href: "/mock-exam",
      },
      {
        text: "側邊欄精簡：問題回報與隱私與資料入口整合至設定頁",
        href: "/settings",
      },
    ],
  },
  {
    date: "2026-12-07",
    items: [
      {
        text: "新增「使用說明」，第一篇教你把網站加入手機或平板主畫面，像 App 一樣全螢幕開啟",
        href: "/guide/home-screen",
      },
      {
        text: "知識頁、首頁與考點地圖載入更快，段落考題改成展開時才載入",
      },
      {
        text: "修正手機版多處跑版：統計頁卡片、分區切換列、比較表與歷年考題方格加上左右滑動提示",
      },
      {
        text: "iPad 從主畫面開啟時，頂端工具列不再被系統霧化帶擋住",
      },
    ],
  },
  {
    date: "2026-12-06",
    items: [
      {
        text: "章節考點地圖新增國考趨勢摘要，科目頁每章可查看歷年題數與近 5 年題數",
        href: "/subjects",
      },
      {
        text: "考試目標新增章節弱點提醒，可從目標頁直接針對弱點章節練習錯題",
        href: "/plan",
      },
      {
        text: "錯題與收藏拆成「錯題管理」與「收藏本」兩頁，複習錯題與整理收藏更清楚",
        href: "/mistakes",
      },
      {
        text: "考試目標可以看到已封存的國考目標、重新啟用或刪除，也支援新增學校期中期末考目標",
        href: "/plan",
      },
      {
        text: "新增深色模式與設定頁，可依習慣調整外觀、題目範圍與閱讀選項",
        href: "/settings",
      },
      {
        text: "新增「歷年考題瀏覽」，可依梯次與考科瀏覽整份考卷與詳解",
        href: "/exams",
      },
      {
        text: "比較表統一為單一頁面並同步收藏，章節小節可直接連到對應知識頁段落",
        href: "/tables",
      },
      {
        text: "首頁新增首次進站引導與「繼續」入口，並讓作答紀錄更穩定",
        href: "/",
      },
    ],
  },
  {
    date: "2026-12-05",
    items: [
      {
        text: "新增「國考模擬」考場模式，可依考選部格式計時模擬整份歷年考卷",
        href: "/mock-exam",
      },
      {
        text: "新增全域題目範圍設定，章節與知識頁練習會跟著你設定的年度範圍",
        href: "/settings",
      },
      {
        text: "網站正式啟用 quiz.rnhighpass.com，加入主畫面名稱更新為「多保命護理測驗」",
      },
      {
        text: "提升題目載入速度與整體瀏覽穩定度",
      },
    ],
  },
  {
    date: "2026-12-04",
    items: [
      {
        text: "重新整理全站版面、字級與按鈕樣式，手機與電腦閱讀更一致",
      },
      {
        text: "統一各頁面題數與題目來源顯示方式，刷題條件篩選更直覺",
        href: "/quiz",
      },
      {
        text: "整合 12 科重點比較表，方便跨章對照記憶",
        href: "/tables",
      },
    ],
  },
];
