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

/** 只反轉梯次。同梯次按題號遞增，跨科同號再用 id 固定順序。 */
export function sortDiseaseQuestions<T extends DiseaseQuestion & { question_no: number }>(
  questions: readonly T[],
  newest: boolean,
) {
  return [...questions].sort((a, b) => {
    const bySitting = sittingKey(a).localeCompare(sittingKey(b));
    return (newest ? -bySitting : bySitting) || a.question_no - b.question_no || a.id.localeCompare(b.id);
  });
}
