import type { Subject } from "./types";

export type ExamGroupId = "BM" | "FA" | "MS" | "OP" | "PC";

export const EXAM_GROUP_ORDER: ExamGroupId[] = ["BM", "FA", "MS", "OP", "PC"];

export const EXAM_GROUP_LABELS: Record<ExamGroupId, string> = {
  BM: "基礎醫學",
  FA: "基護與行政",
  MS: "內外科",
  OP: "產科兒科",
  PC: "精神社區",
};

/** 護理師國考五考科正式全稱（用於歷年考題頁標題與分頁名稱） */
export const EXAM_GROUP_FULL_NAMES: Record<ExamGroupId, string> = {
  BM: "基礎醫學",
  FA: "基本護理學與護理行政",
  MS: "內外科護理學",
  OP: "產兒科護理學",
  PC: "精神科與社區衛生護理學",
};

/** 11 科內部代碼對應使用者看得懂的科目名稱 */
export const SUBJECT_DISPLAY_NAMES: Record<string, string> = {
  "01_生解": "生理解剖",
  "02_病理": "病理學",
  "03_藥理": "藥理學",
  "04_微免": "微生物與免疫學",
  "05_基護": "基本護理",
  "06_行政": "護理行政",
  "07_內外": "內外科護理",
  "08_產科": "產科護理",
  "09_兒科": "兒科護理",
  "10_精神": "精神科護理",
  "11_社區": "社區衛生護理",
};

const SUBJECT_CODE_GROUP_RE = /\d{2}_[\u4e00-\u9fff]+(?:\s*[+＋]\s*\d{2}_[\u4e00-\u9fff]+)*/g;

/**
 * 將說明文字中的原始科目代碼（例 `01_生解 + 07_內外`、`02_病理＋04_微免`）
 * 轉為使用者看得懂的科目名稱（例 `生理解剖、內外科護理`）。
 */
export function formatSubjectCodes(text: string): string {
  return text.replace(SUBJECT_CODE_GROUP_RE, (match) =>
    match
      .split(/\s*[+＋]\s*/)
      .map((code) => SUBJECT_DISPLAY_NAMES[code] ?? code.replace(/^\d{2}_/, ""))
      .join("、"),
  );
}

// 11 科課綱固定順序（order_index 1-11），依區間對應到 5 大類：
// 1-4 生解/病理/藥理/微免 -> 基礎醫學
// 5-6 基護/行政 -> 基護與行政
// 7   內外 -> 內外科
// 8-9 產科/兒科 -> 產科兒科
// 10-11 精神/社區 -> 精神社區
export function subjectGroup(subject: Pick<Subject, "order_index">): ExamGroupId {
  const i = subject.order_index;
  if (i <= 4) return "BM";
  if (i <= 6) return "FA";
  if (i === 7) return "MS";
  if (i <= 9) return "OP";
  return "PC";
}

export interface SubjectGroup {
  id: ExamGroupId;
  label: string;
  subjects: Subject[];
}

export function groupSubjects(subjects: Subject[]): SubjectGroup[] {
  const sorted = [...subjects].sort((a, b) => a.order_index - b.order_index);
  return EXAM_GROUP_ORDER.map((id) => ({
    id,
    label: EXAM_GROUP_LABELS[id],
    subjects: sorted.filter((s) => subjectGroup(s) === id),
  })).filter((g) => g.subjects.length > 0);
}
