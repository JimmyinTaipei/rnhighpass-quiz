// 儀表板 / 統計頁的 server 端資料組裝

import {
  getAllChapters,
  getQuestionMetaByIds,
  getSubjects,
  getTagsForQuestions,
  getAnswerData,
} from "./data";
import { computeDashboard, wrongIdsInRange, type DashboardPeriod } from "./dashboard";

export async function loadDashboard(period: DashboardPeriod) {
  const [{ states, activity }, chapters, subjects] = await Promise.all([
    getAnswerData(),
    getAllChapters(),
    getSubjects(),
  ]);
  const answeredIds = states.map((s) => s.questionId);
  const [questions, tags] = await Promise.all([
    getQuestionMetaByIds(answeredIds),
    // tags 只查期間內答錯的題目，不需要整個作答歷史
    getTagsForQuestions(wrongIdsInRange(states, period)),
  ]);
  const dashboard = computeDashboard({ states, activity, questions, tags, chapters, subjects, period });
  return { dashboard, states, activity, questions, chapters, subjects };
}
