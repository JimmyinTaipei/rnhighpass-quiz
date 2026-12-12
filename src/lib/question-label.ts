// 題目來源的顯示寫法(規格 A 第二節，docs/specs/question-sources.md)。
// 畫面上一律用 Source：113-1-基醫-4、補考 106-2-補考-基醫-34；
// ID(113-1_BM_004)只出現在網址、資料檔與管理者畫面。元件裡不要直接印 question.id。
//
// 模擬考(src/lib/mock-exam/labels.ts)刻意不 import 這裡，讓那一包能整包搬走；
// 它的「113 年第一次」全稱只用在模擬考考卷標題。

/** 五個考科的簡稱 ↔ 代碼 */
export const GROUP_CODES = {
  基醫: "BM",
  基護行政: "FA",
  內外: "MS",
  產兒: "OP",
  精社: "PC",
} as const;
export type GroupShortName = keyof typeof GROUP_CODES;
export type GroupCode = (typeof GROUP_CODES)[GroupShortName];

const CODE_TO_GROUP = Object.fromEntries(
  Object.entries(GROUP_CODES).map(([name, code]) => [code, name]),
) as Record<GroupCode, GroupShortName>;

/** 'MS' → '內外'；對不到回傳原字串 */
export function groupLabel(code: string): string {
  return CODE_TO_GROUP[code.toUpperCase() as GroupCode] ?? code;
}

/** 簡稱 → 代碼；對不到回傳 undefined */
export function groupCode(name: string): GroupCode | undefined {
  return GROUP_CODES[name as GroupShortName];
}

/** 梯次鍵(113-1、補考 106-2m) → 選單上的寫法：113-1、106-2 補 */
export function sittingLabel(key: string): string {
  return key.endsWith("m") ? `${key.slice(0, -1)} 補` : key;
}

/** 單題來源：有 source_text 用它，沒有就從 ID 換算 */
export function sourceLabel(q: { id: string; source_text?: string | null }): string {
  return q.source_text || sourceFromId(q.id);
}

/** 收藏本與匯出筆記共用。只使用靜態題庫的來源，保留補考標示 */
export function noteQuestionTitle(id: string, source?: string | null): string {
  const parts = /^(\d{3}-\d)-(補考-)?([^-]+)-(\d+)$/.exec(source ?? "");
  if (!parts) return id;
  const [, sitting, makeup, group, number] = parts;
  return `${sitting}${makeup ? " 補考" : ""} ${group} 第 ${Number(number)} 題`;
}

const ID_RE = /^(\d{3})-(\d)(_makeup)?_([A-Z]{2})_(\d{1,3})$/;

/** 113-1_BM_004 → 113-1-基醫-4；106-2_makeup_BM_034 → 106-2-補考-基醫-34；格式不對回傳原字串 */
export function sourceFromId(id: string): string {
  const m = ID_RE.exec(id);
  if (!m) return id;
  const [, year, no, makeup, code, num] = m;
  const group = CODE_TO_GROUP[code as GroupCode];
  if (!group) return id;
  return `${year}-${no}-${makeup ? "補考-" : ""}${group}-${Number(num)}`;
}
