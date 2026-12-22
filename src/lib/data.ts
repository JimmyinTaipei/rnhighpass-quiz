import { cache } from "react";
import { buildTreeNodesFromRefs, type TreeNode } from "./reading-nav";
import { crossIdsByTopic } from "./cross-placement";
import { createClient } from "./supabase-server";
import { readAllRows } from "./db-pages";
import { isMissingRpcFunctionError } from "./db-errors";
import { classifyAuthUserResponse, type AuthUserLookupResult } from "./viewer-auth";
import type { FavoriteCategoryResult } from "./favorites-state";
import type { ErrorReport, ReportStatus } from "./report-fields";
import type {
  CapacityRow,
  InactivityBucket,
  PendingCategory,
  PlanExamDate,
  PlanStats,
  ReportStats,
  RetentionMonth,
  SignupDay,
} from "./admin-stats";
import type {
  Chapter,
  ComparisonTable,
  Question,
  QuestionTag,
  Subject,
  Topic,
} from "./types";
import { EMPTY_ANSWER_DATA, parseActivity, parsePaperStates, type AnswerData } from "./answer-state";
import {
  getContentSource,
  type ChapterRef,
  type ChapterTrend,
  type DiseaseTagSummary,
  type ExamPaper,
  type PaperBrowseQuestion,
  type QuestionMeta,
  type QuestionRef,
  type QuizScope,
} from "./content";

export type {
  ChapterRef,
  ChapterTrend,
  DiseaseTagSummary,
  ExamPaper,
  PaperBrowseQuestion,
  QuestionMeta,
  QuestionRef,
  QuizScope,
};

// ===== 內容查詢（透過 src/lib/content 讀靜態檔，管理者 dev mode 疊加 content_edits） =====

export async function getSubjects(): Promise<Subject[]> {
  return (await getContentSource()).getSubjects();
}

export async function getSubject(subjectId: string): Promise<Subject | null> {
  return (await getContentSource()).getSubject(subjectId);
}

export async function getChapters(subjectId: string): Promise<Chapter[]> {
  return (await getContentSource()).getChapters(subjectId);
}

export async function getAllChapters(): Promise<Chapter[]> {
  return (await getContentSource()).getAllChapters();
}

export async function getQuestionCountsByChapter(
  chapterIds: number[],
): Promise<Map<number, number>> {
  return (await getContentSource()).getQuestionCountsByChapter(chapterIds);
}

export async function getAllChapterQuestionCounts(): Promise<Map<number, number>> {
  return (await getContentSource()).getAllChapterQuestionCounts();
}

export async function getChapterTrend(chapterId: number): Promise<ChapterTrend | null> {
  return (await getContentSource()).getChapterTrend(chapterId);
}

export async function getChapterTrendsByIds(
  chapterIds: number[],
): Promise<Map<number, ChapterTrend>> {
  return (await getContentSource()).getChapterTrendsByIds(chapterIds);
}

export async function getChapter(chapterId: number): Promise<Chapter | null> {
  return (await getContentSource()).getChapter(chapterId);
}

export async function getTopics(chapterId: number): Promise<Topic[]> {
  return (await getContentSource()).getTopics(chapterId);
}

export async function getTopicLinks(
  keys: string[],
): Promise<Map<string, { chapterId: number; topicId: number | null }>> {
  return (await getContentSource()).getTopicLinks(keys);
}

export async function getQuestionsByTopicIds(
  topicIds: number[],
): Promise<Question[]> {
  return (await getContentSource()).getQuestionsByTopicIds(topicIds);
}

export async function getQuestionRefsByTopicIds(
  topicIds: number[],
): Promise<QuestionRef[]> {
  return (await getContentSource()).getQuestionRefsByTopicIds(topicIds);
}

export async function getTagsForQuestions(
  questionIds: string[],
): Promise<QuestionTag[]> {
  return (await getContentSource()).getTagsForQuestions(questionIds);
}

export async function getQuestionsByIds(ids: string[]): Promise<Question[]> {
  return (await getContentSource()).getQuestionsByIds(ids);
}

export async function getQuestionMetaByIds(ids: string[]): Promise<QuestionMeta[]> {
  return (await getContentSource()).getQuestionMetaByIds(ids);
}

// ===== 比較表 (tables_) =====

export async function getTablesForQuestions(
  questionIds: string[],
): Promise<Map<string, ComparisonTable[]>> {
  return (await getContentSource()).getTablesForQuestions(questionIds);
}

/** 把每題的比較表攤平去重，給章節頁的「本章相關比較表」匯總區用 */
export function dedupeTables(byQuestion: Map<string, ComparisonTable[]>): ComparisonTable[] {
  const seen = new Map<string, ComparisonTable>();
  for (const tables of byQuestion.values()) {
    for (const t of tables) if (!seen.has(t.id)) seen.set(t.id, t);
  }
  return [...seen.values()].sort((a, b) => a.title.localeCompare(b.title, "zh-Hant"));
}

export async function getTable(tableId: string): Promise<ComparisonTable | null> {
  return (await getContentSource()).getTable(tableId);
}

export async function getAllTables(): Promise<ComparisonTable[]> {
  return (await getContentSource()).getAllTables();
}

export async function getQuestionsForTable(tableId: string): Promise<Question[]> {
  return (await getContentSource()).getQuestionsForTable(tableId);
}

// ===== 跨章節關聯 (question_chapters) =====

export async function getOtherChaptersForQuestions(
  questionIds: string[],
  /** 要扣掉的章節。疾病標籤頁沒有「當前章節」可扣，傳 null 代表全列 */
  excludeChapterId: number | null,
): Promise<Map<string, ChapterRef[]>> {
  return (await getContentSource()).getOtherChaptersForQuestions(questionIds, excludeChapterId);
}

export async function getDiseaseTagsForQuestions(
  questionIds: string[],
): Promise<Map<string, string[]>> {
  return (await getContentSource()).getDiseaseTagsForQuestions(questionIds);
}

// ===== 疾病標籤 =====

/** 取得題數最多的前 N 個疾病標籤 */

export async function getTopDiseaseTags(limit = 30): Promise<DiseaseTagSummary[]> {
  return (await getContentSource()).getTopDiseaseTags(limit);
}

export async function getQuestionsByDiseaseTag(
  tag: string,
  max = 200,
): Promise<Question[]> {
  return (await getContentSource()).getQuestionsByDiseaseTag(tag, max);
}

// ===== 測驗出題範圍 =====

export async function getQuestionsForScope(scope: QuizScope): Promise<Question[]> {
  return (await getContentSource()).getQuestionsForScope(scope);
}

export async function getExamSittings(): Promise<string[]> {
  return (await getContentSource()).getExamSittings();
}

export async function getExamPapers(): Promise<ExamPaper[]> {
  return (await getContentSource()).getExamPapers();
}

export async function getExamPaperQuestions(paperKey: string): Promise<PaperBrowseQuestion[] | null> {
  return (await getContentSource()).getExamPaperQuestions(paperKey);
}

/**
 * 把「民國年」轉成 exam_sitting 的邊界字串。
 * 上界用 '-9' 是因為梯次只有 1~3，'115-9' 能涵蓋 115 年所有梯次
 * (字串比較下 '115-3' < '115-9')。
 */
export function yearToSittingBounds(fromYear: number, toYear: number) {
  return { sittingFrom: `${fromYear}-1`, sittingTo: `${toYear}-9` };
}

/**
 * 章節的側邊樹節點。
 *
 * 側邊欄的 @tree slot 與 /api/chapters/[chapterId]/tree 共用這一支 —— 前者給
 * 當前章節(server render、可 stream)，後者給「同時展開的其他章節」按需抓。
 * 兩邊走同一個函式，樹的組法才不會漂移。
 */
export async function getChapterTreeNodes(
  chapterId: number,
): Promise<TreeNode[] | null> {
  const chapter = await getChapter(chapterId);
  if (!chapter) return null;

  const topics = await getTopics(chapterId);
  const refs = await getQuestionRefsByTopicIds(topics.map((t) => t.id));
  const cross = crossIdsByTopic(chapter.full_title, topics);
  return buildTreeNodesFromRefs(topics, refs, cross);
}

export async function getTopicChapterMap(topicIds: number[]): Promise<Map<number, number>> {
  return (await getContentSource()).getTopicChapterMap(topicIds);
}

export async function getTableChapterCounts(): Promise<
  { table_id: string; chapter_id: number; question_count: number }[]
> {
  return (await getContentSource()).getTableChapterCounts();
}

// ===== 使用者登入與個人資料（維持直連 Supabase） =====

/**
 * A08：區分「已登入」、「確認未登入」與「暫時無法驗證（Auth 暫時錯誤）」。
 * 同一個 request 內以 React cache 共用結果，避免重複呼叫 Auth。
 */
export const getCurrentUserStatus = cache(async (): Promise<AuthUserLookupResult<NonNullable<Awaited<ReturnType<Awaited<ReturnType<typeof createClient>>["auth"]["getUser"]>>["data"]["user"]>>> => {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.getUser();
    return classifyAuthUserResponse(data.user, error);
  } catch (err) {
    return {
      status: "unavailable",
      user: null,
      errorMessage: err instanceof Error ? err.message : undefined,
    };
  }
});

export async function getCurrentUser() {
  const res = await getCurrentUserStatus();
  return res.user;
}

/**
 * 目前使用者的作答狀態(D1，migration 0016)：每卷一列的題目狀態＋一列活動紀錄。
 * 每人最多約 135 列，一次讀完；同一個 request 裡多處呼叫只查一次。未登入回空的。
 */
export const getAnswerData = cache(async (): Promise<AnswerData> => {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return EMPTY_ANSWER_DATA;
  const [papers, activity] = await Promise.all([
    supabase.from("user_paper_state").select("paper, state").eq("user_id", userData.user.id),
    supabase
      .from("user_activity")
      .select("first_day, last_day, active_days, total_correct, total_wrong, days")
      .eq("user_id", userData.user.id)
      .maybeSingle(),
  ]);
  if (papers.error) throw papers.error;
  if (activity.error) throw activity.error;
  return { states: parsePaperStates(papers.data ?? []), activity: parseActivity(activity.data) };
});

// ===== 錯誤回報(migration 0011) =====

/** 目前使用者自己的回報(RLS 只會回自己的列；多加 user_id 條件是為了 admin 也只看自己的) */
export async function getMyReports(): Promise<ErrorReport[]> {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return [];
  const { data, error } = await supabase
    .from("error_reports")
    .select("id, question_id, table_id, category, message, page_path, status, admin_note, resolved_at, created_at")
    .eq("user_id", userData.user.id)
    .order("created_at", { ascending: false })
    .limit(100);
  // migration 還沒套用時不要讓頁面掛掉
  if (error) return [];
  return (data ?? []) as ErrorReport[];
}

/**
 * 探測 withdraw_report RPC（migration 0024）有沒有套用，決定要不要顯示「撤回」鈕（批次 21d）。
 * 呼叫 report_id = 0（不會有這一列，回 false、沒有副作用）；只有 PGRST202／42883 才算「不存在」。
 * 只在 /report 頁有待處理回報時才問；Worker 內快取（有 10 分鐘、沒有 1 分鐘），其他錯誤不快取。
 */
let withdrawProbe: { ok: boolean; at: number } | null = null;
export async function canWithdrawReports(): Promise<boolean> {
  const now = Date.now();
  if (withdrawProbe && now - withdrawProbe.at < (withdrawProbe.ok ? 10 * 60_000 : 60_000)) {
    return withdrawProbe.ok;
  }
  const supabase = await createClient();
  const { error } = await supabase.rpc("withdraw_report", { report_id: 0 });
  if (!error) {
    withdrawProbe = { ok: true, at: now };
    return true;
  }
  if (isMissingRpcFunctionError(error, "withdraw_report")) {
    withdrawProbe = { ok: false, at: now };
  }
  return false;
}

/**
 * admin：回報清單(非 admin 呼叫時 RLS 只會回他自己的，呼叫端另外有 dev mode 門檻)。
 * 沒指定狀態（「全部」）時預設不含「已撤回」，要看撤回的要明確選「已撤回」（批次 21d）。
 */
export async function getAllReports(status?: ReportStatus): Promise<ErrorReport[]> {
  const supabase = await createClient();
  let query = supabase
    .from("error_reports")
    .select("id, question_id, table_id, category, message, page_path, status, admin_note, resolved_at, created_at")
    .order("created_at", { ascending: false })
    .limit(300);
  query = status ? query.eq("status", status) : query.neq("status", "withdrawn");
  const { data, error } = await query;
  if (error) return [];
  return (data ?? []) as ErrorReport[];
}

// ===== 收藏(migration 0009) =====

export interface FavoriteRow {
  question_id: string;
  created_at: string;
}

/** 目前使用者的收藏(新到舊)。A09／B16：回傳 ok 區分成功空陣列與查詢失敗 */
export async function getFavorites(): Promise<FavoriteCategoryResult<FavoriteRow>> {
  const auth = await getCurrentUserStatus();
  if (auth.status === "unavailable") return { ok: false, items: [] };
  if (auth.status === "unauthenticated") return { ok: true, items: [] };
  const supabase = await createClient();
  return readAllRows<FavoriteRow>(
    (from, to) => supabase
      .from("user_favorites")
      .select("question_id, created_at")
      .eq("user_id", auth.user.id)
      .order("created_at", { ascending: false })
      .order("question_id")
      .range(from, to),
    (row) => row.question_id,
  );
}

// ===== 知識頁收藏(migration 0014) =====

/** 目前使用者收藏的知識頁與段落(新到舊)。target = "slug" 或 "slug#段落id" */
export async function getKnowledgeFavorites(): Promise<
  FavoriteCategoryResult<{ target: string; created_at: string }>
> {
  const auth = await getCurrentUserStatus();
  if (auth.status === "unavailable") return { ok: false, items: [] };
  if (auth.status === "unauthenticated") return { ok: true, items: [] };
  const supabase = await createClient();
  return readAllRows<{ target: string; created_at: string }>(
    (from, to) => supabase
      .from("user_knowledge_favorites")
      .select("target, created_at")
      .eq("user_id", auth.user.id)
      .order("created_at", { ascending: false })
      .order("target")
      .range(from, to),
    (row) => row.target,
  );
}

export async function getTableFavorites(): Promise<
  FavoriteCategoryResult<{ table_id: string; created_at: string }>
> {
  const auth = await getCurrentUserStatus();
  if (auth.status === "unavailable") return { ok: false, items: [] };
  if (auth.status === "unauthenticated") return { ok: true, items: [] };
  const supabase = await createClient();
  return readAllRows<{ table_id: string; created_at: string }>(
    (from, to) => supabase
      .from("user_table_favorites")
      .select("table_id, created_at")
      .eq("user_id", auth.user.id)
      .order("created_at", { ascending: false })
      .order("table_id")
      .range(from, to),
    (row) => row.table_id,
  );
}

// ===== 站長匿名統計(migration 0012) =====
// 這些 RPC 在資料庫端先驗 admin，只回彙總數字、不含任何使用者身分。

export interface SiteTotals {
  registered_users: number;
  users_with_answers: number;
  total_answers: number;
  active_users_7d: number;
  active_users_30d: number;
  answers_7d: number;
}
export interface UsageDay {
  day: string;
  active_users: number;
  answers: number;
  new_users: number;
}
export interface ChapterHeat {
  chapter_id: number;
  answers: number;
  users: number;
  accuracy: number;
}
export interface AnonUserSummary {
  user_no: number;
  answers: number;
  accuracy: number;
  active_days: number;
  top_subject: string | null;
  first_active: string;
  last_active: string;
}
export interface HardQuestion {
  question_id: string;
  users: number;
  wrong_users: number;
  wrong_rate: number;
}

// 分頁籤只呼叫該分頁需要的 function（不一次全跑）。每個都回 error 字串，頁面頂端統一顯示。
type RpcResult = { error: { message: string } | null };
const firstError = (...rs: RpcResult[]) => rs.find((r) => r.error)?.error?.message ?? null;

/** 總覽：既有 6 格數字＋每日活躍圖＋近 30 天註冊（migration 0012／0016／0025） */
export async function getAdminOverview(days: number) {
  const supabase = await createClient();
  const [totals, usage, signups] = await Promise.all([
    supabase.rpc("admin_site_totals"),
    supabase.rpc("admin_usage_daily", { days }),
    supabase.rpc("admin_signup_daily", { days: 30 }),
  ]);
  return {
    error: firstError(totals, usage, signups),
    totals: ((totals.data ?? [])[0] ?? null) as SiteTotals | null,
    usage: (usage.data ?? []) as UsageDay[],
    signups30: (signups.data ?? []) as SignupDay[],
  };
}

/** 使用：註冊圖、月留存、最後活躍距今、只登入沒用過人數（0026）、使用者分佈（匿名） */
export async function getAdminUsage(days: number) {
  const supabase = await createClient();
  const [signups, retention, inactivity, users, loginOnly] = await Promise.all([
    supabase.rpc("admin_signup_daily", { days }),
    supabase.rpc("admin_retention_monthly"),
    supabase.rpc("admin_inactivity_buckets"),
    supabase.rpc("admin_user_summary"),
    // migration 0026（批次 24a）：還沒套用時回 null，頁面隱藏這張卡；不併入 firstError
    supabase.rpc("admin_login_only_users"),
  ]);
  return {
    error: firstError(signups, retention, inactivity, users),
    loginOnly: loginOnly.error || typeof loginOnly.data !== "number" ? null : loginOnly.data,
    signups: (signups.data ?? []) as SignupDay[],
    retention: (retention.data ?? []) as RetentionMonth[],
    inactivity: (inactivity.data ?? []) as InactivityBucket[],
    users: (users.data ?? []) as AnonUserSummary[],
  };
}

/** 目標：國考／學校考試目標人數、倒數分布、考試日期分組 */
export async function getAdminPlans() {
  const supabase = await createClient();
  const [stats, dates] = await Promise.all([supabase.rpc("admin_plan_stats"), supabase.rpc("admin_plan_exam_dates")]);
  return {
    error: firstError(stats, dates),
    stats: ((stats.data ?? [])[0] ?? null) as PlanStats | null,
    dates: (dates.data ?? []) as PlanExamDate[],
  };
}

/** 內容：各章熱度、全站錯最多的題目 */
export async function getAdminContent(days: number) {
  const supabase = await createClient();
  const [heat, hardest] = await Promise.all([
    supabase.rpc("admin_content_heat", { days }),
    supabase.rpc("admin_hardest_questions", { min_users: 5, lim: 30 }),
  ]);
  return {
    error: firstError(heat, hardest),
    heat: (heat.data ?? []) as ChapterHeat[],
    hardest: (hardest.data ?? []) as HardQuestion[],
  };
}

/** 系統：回報處理狀況、容量 */
export async function getAdminSystem() {
  const supabase = await createClient();
  const [reports, pending, capacity] = await Promise.all([
    supabase.rpc("admin_report_stats"),
    supabase.rpc("admin_report_pending_by_category"),
    supabase.rpc("admin_capacity"),
  ]);
  return {
    error: firstError(reports, pending, capacity),
    reports: ((reports.data ?? [])[0] ?? null) as ReportStats | null,
    pending: (pending.data ?? []) as PendingCategory[],
    capacity: (capacity.data ?? []) as CapacityRow[],
  };
}
