import type { DiseaseTagSummary } from "./types";

/** 依題數取前 N 個疾病標籤，同題數按繁體中文名稱排序。 */
export function getTopDiseaseTags(
  byTag: Readonly<Record<string, readonly string[]>>,
  limit: number,
): DiseaseTagSummary[] {
  return Object.entries(byTag)
    .map(([tag, ids]) => ({ tag, questionCount: ids.length }))
    .sort((a, b) => b.questionCount - a.questionCount || a.tag.localeCompare(b.tag, "zh-Hant"))
    .slice(0, limit);
}
