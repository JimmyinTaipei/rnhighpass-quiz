import { matchesSitting, type SittingFilter } from "./sitting-filter";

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
