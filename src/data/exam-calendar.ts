// 護理師國考日期表（規格 D 第二節、E6）。
// 只填考選部已正式公告的日期，每筆附公告網址；查不到就不填，畫面改由使用者自選日期。
// 依考選部「116 年度考試期日計畫表」與各次考試專頁維護。

export interface ExamCalendarEntry {
  /** 梯次代號（例：116-1） */
  sitting: string;
  /** 顯示名稱 */
  label: string;
  /** 考試起始日（西元 YYYY-MM-DD，台北時間） */
  date: string;
  /** 考選部正式公告網址 */
  sourceUrl: string;
  /** 備註（多日考試期程或考區資訊） */
  note?: string;
}

export const NATIONAL_EXAM_CALENDAR: readonly ExamCalendarEntry[] = [
  {
    sitting: "116-1",
    label: "116 年第一次護理師國考",
    date: "2027-02-20",
    sourceUrl: "https://wwwc.moex.gov.tw/main/exam/wFrmExamDetail.aspx?c=116030",
    note: "考選部公告考試日期 116/2/20～2/21（電腦化測驗）",
  },
  {
    sitting: "116-2",
    label: "116 年第二次護理師國考",
    date: "2027-07-31",
    sourceUrl: "https://wwwc.moex.gov.tw/main/exam/wFrmExamDetail.aspx?c=116100",
    note: "考選部公告預定考試日期 116/7/31～8/3（電腦化測驗）",
  },
  {
    sitting: "116-3",
    label: "116 年第三次護理師國考",
    date: "2027-11-07",
    sourceUrl: "https://wwwc.moex.gov.tw/main/exam/wFrmExamDetail.aspx?c=116170",
    note: "考選部公告預定考試日期 116/11/7（電腦化測驗）",
  },
];

const TAIPEI_OFFSET_MS = 8 * 60 * 60 * 1000;
const DAY_MS = 86_400_000;

/** 取得目前台北時間的 YYYY-MM-DD */
export function todayTaipeiIso(now: Date = new Date()): string {
  return new Date(now.getTime() + TAIPEI_OFFSET_MS).toISOString().slice(0, 10);
}

/** 取得尚未過去（含今天）的所有已公告國考日期 */
export function getUpcomingNationalExams(todayIso: string = todayTaipeiIso()): ExamCalendarEntry[] {
  return NATIONAL_EXAM_CALENDAR.filter((e) => e.date >= todayIso);
}

/** 取得下一次（最近一場、含今天）已公告國考；查不到時回 null */
export function getNextNationalExam(todayIso: string = todayTaipeiIso()): ExamCalendarEntry | null {
  return getUpcomingNationalExams(todayIso)[0] ?? null;
}

/** 計算距離考試日還有幾天（正數＝還有 N 天、0＝今天、負數＝已過 N 天） */
export function daysUntilExam(examDateIso: string, todayIso: string = todayTaipeiIso()): number | null {
  const examMs = Date.parse(`${examDateIso}T00:00:00Z`);
  const todayMs = Date.parse(`${todayIso}T00:00:00Z`);
  if (!Number.isFinite(examMs) || !Number.isFinite(todayMs)) return null;
  return Math.round((examMs - todayMs) / DAY_MS);
}
