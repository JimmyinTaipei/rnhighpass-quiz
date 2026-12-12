import { EXAM_GROUP_ORDER } from "./subject-groups";
import { matchesSitting, sittingKey, type SittingFilter } from "./sitting-filter";

export function diseaseShow(value: unknown) {
  return value === "new" || value === "wrong" ? value : "all";
}

export const diseaseShowLabels = {
  all: "全部",
  new: "沒做過",
  wrong: "做錯的",
} as const;

export const diseaseEmptyText = {
  new: "這個範圍沒有還沒做過的題",
  wrong: "這個範圍沒有做錯的題",
};

type DiseaseQuestion = { id: string; exam_sitting: string; is_makeup: boolean };

/** 各分段共用同一次進頁的作答快照，題數都以梯次範圍為準。 */
export function diseaseQuestionSets<T extends DiseaseQuestion>(
  questions: readonly T[],
  range: SittingFilter,
  statuses: Record<string, "correct" | "wrong">,
) {
  const all = questions.filter((q) => matchesSitting(q, range));
  return {
    all,
    new: all.filter((q) => statuses[q.id] === undefined),
    wrong: all.filter((q) => statuses[q.id] === "wrong"),
  };
}

const groupRank = new Map<string, number>(EXAM_GROUP_ORDER.map((group, i) => [group, i]));

/** 只反轉梯次。同梯次依考科、題號、id 排序，未知考科排最後。 */
export function sortDiseaseQuestions<T extends DiseaseQuestion & { exam_group_id: string; question_no: number }>(
  questions: readonly T[],
  newest: boolean,
) {
  return [...questions].sort((a, b) => {
    const bySitting = sittingKey(a).localeCompare(sittingKey(b));
    if (bySitting) return newest ? -bySitting : bySitting;
    const rankA = groupRank.get(a.exam_group_id) ?? groupRank.size;
    const rankB = groupRank.get(b.exam_group_id) ?? groupRank.size;
    return rankA - rankB || a.question_no - b.question_no || a.id.localeCompare(b.id);
  });
}
