"use server";

import { refresh, revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { createClient } from "./supabase-server";
import { readAllRows } from "./db-pages";
import { getAnswerData, getCurrentUser, getCurrentUserStatus } from "./data";
import type { FavoriteIdsCategoryResult } from "./favorites-state";
import type { AuthStatus } from "./viewer-auth";
import { answeredIds, everWrongIds } from "./answer-state";
import { isValidMarks } from "./answer-marks";
import { DEV_MODE_COOKIE } from "./dev-mode";
import { validateTablePatch } from "./table-fields";
import { KNOWLEDGE_TABLE_ID_RE, loadKnowledgeTableIndex } from "./knowledge/tables";
import { resolveChapterSection } from "./chapter-reading/section-target";
import { CHAPTER_FAVORITE_PREFIX, parseChapterFavoriteTarget } from "./knowledge-favorites";
import {
  countUnicodeChars,
  formatReportRateLimitMessage,
  REPORT_CATEGORIES,
  REPORT_MESSAGE_MAX,
  REPORT_MESSAGE_MIN,
  ADMIN_SETTABLE_REPORT_STATUSES,
  type ReportCategory,
  type ReportStatus,
} from "./report-fields";
import {
  EDITABLE_QUESTION_FIELDS,
  REQUIRED_QUESTION_FIELDS,
  type EditableQuestionField,
} from "./question-fields";
import { isValidQuestionAnswer } from "./quiz-utils";
import { staticSource } from "./content/static-source";
import {
  createCachedAnswerLookup,
  executeGradedSubmit,
  isValidQuizMode,
  MAX_SUBMIT_ROWS,
  paperKeyOf,
  type AnswerRowInput,
  type SubmitAnswersResult,
} from "./answer-grading";
import {
  ACCOUNT_CHANGED_FORM_COPY,
  verifyExpectedFormUser,
  runGuardedDeleteMyData,
  runGuardedSubmitAnswers,
  type DeleteMyDataResult,
  AUTH_UNAVAILABLE_COPY,
} from "./account-guard";
import { readAuthUser } from "./auth-user";
import {
  deleteUserDataWithRpc,
  hideDbError,
  isFavoritesLimitError,
  isMissingRpcFunctionError,
} from "./db-errors";
import {
  applyQuestionEdit,
  applyTableEdit,
  CONTENT_EDITS_TABLE_MISSING_REASON,
  isContentEditsTableMissingError,
  isPlainObject,
  type ContentEditKind,
} from "./content/content-edits";

/** 同一個 Worker 執行個體內快取考卷答案表，重算對錯不新增任何 Supabase 查詢。 */
const lookupStaticAnswers = createCachedAnswerLookup(async (paperKey) => {
  const rows = await staticSource.getExamPaperQuestions(paperKey);
  return rows ? rows.map((r) => ({ id: r.question.id, answer: r.question.answer })) : null;
});

/** 同一個 Worker 執行個體內快取 meta.json 已知考卷代號（純資料 Set，不跨請求共用 Promise）。 */
let knownPapersCache: ReadonlySet<string> | null = null;
async function getKnownPapers(): Promise<ReadonlySet<string>> {
  if (knownPapersCache) return knownPapersCache;
  const papers = await staticSource.getExamPapers();
  const set = new Set(
    papers.map((p) => (p.isMakeup ? `${p.sitting}_makeup_${p.groupId}` : `${p.sitting}_${p.groupId}`)),
  );
  if (set.size > 0) knownPapersCache = set;
  return set;
}

/**
 * 單題作答(題卡模式)。
 * isCorrect 與 quizMode 保留在介面上維持呼叫端相容：伺服器一律依靜態題庫重算對錯，
 * quizMode 只做白名單驗證、D1 起不再存。
 */
export async function submitAnswer(
  questionId: string,
  selectedOption: string,
  isCorrect: boolean,
  quizMode: string,
  expectedUserId?: string | null,
  at = Date.now(),
): Promise<SubmitAnswersResult> {
  return submitAnswers([{ questionId, selectedOption, isCorrect, at }], quizMode, expectedUserId);
}

export type AnswerRow = AnswerRowInput;

/**
 * 一次寫入多筆作答(做題頁交卷或中途離開時)。
 * 做題頁的作答先留在畫面上，讓使用者能取消、改答，交卷或離開時才記錄；
 * 錯題本是從作答狀態算出來的，所以寫進來的錯題會自動進題本。
 *
 * 伺服器不信任前端傳來的 isCorrect，改用靜態題庫答案＋isAnswerCorrect() 重算；
 * - 已知考卷但答案檔暫時讀不到 → retryable: true、一筆都不寫（18a #6）
 * - Supabase／RPC 暫時性錯誤 → retryable: true，不消耗前端 outbox 重試次數（18a #5）
 * - 題號／選項不合法或資料庫依實際題號過濾 → retryable: false，並回傳 acceptedIds 與 rejectedIds
 *
 * 寫入走 record_answer_events（0028）：身分由資料庫決定，日期依作答時間，
 * 每題只保留最新狀態，同一卷在資料庫內合併，兩個分頁同時交卷不會互相覆蓋。
 * expectedUserId 僅用於核對目前登入帳號，不一致回 account_changed 且不寫入。
 */
export async function submitAnswers(
  rows: AnswerRow[],
  quizMode: string,
  expectedUserId?: string | null,
): Promise<SubmitAnswersResult> {
  if (!isValidQuizMode(quizMode)) {
    return { ok: false, retryable: false, reason: "invalid_quiz_mode", acceptedIds: [] };
  }
  if (!Array.isArray(rows)) {
    return { ok: false, retryable: false, reason: "invalid_rows", acceptedIds: [] };
  }
  if (rows.length > MAX_SUBMIT_ROWS) {
    return { ok: false, retryable: false, reason: "too_many_rows", acceptedIds: [] };
  }
  if (rows.length === 0) return { ok: true, acceptedIds: [], expectedCount: 0, writtenCount: 0 };

  let supabase: SupabaseServer | null = null;
  let transientAuthError: string | null = null;
  const guarded = await runGuardedSubmitAnswers<SubmitAnswersResult>(expectedUserId, {
    async getActualUserId() {
      try {
        supabase = await createClient();
        const { data: userData, error } = await supabase.auth.getUser();
        if (error) {
          const status = typeof error.status === "number" ? error.status : null;
          if (
            error.name === "AuthRetryableFetchError" ||
            status === 0 ||
            (status !== null && status >= 500)
          ) {
            transientAuthError = hideDbError("auth.getUser", error, "auth_service_unavailable");
            return null;
          }
        }
        return userData.user?.id ?? null;
      } catch (err) {
        transientAuthError = hideDbError("auth.getUser", err, "auth_service_unavailable");
        return null;
      }
    },
    async writeForActualUser(userId) {
      const client = supabase ?? (await createClient());
      return executeGradedSubmit(
        rows,
        lookupStaticAnswers,
        async (chunk) => {
          const result = await client.rpc("record_answer_events", { rows: chunk });
          return { data: result.data, error: result.error };
        },
        { knownPapers: getKnownPapers, eventUserId: userId },
      );
    },
  });

  if (transientAuthError && !guarded.ok) {
    return {
      ok: false,
      retryable: true,
      reason: transientAuthError,
      acceptedIds: [],
    };
  }
  if (!guarded.ok) {
    const normalized: SubmitAnswersResult = guarded;
    if (normalized.retryable === undefined) {
      return { ...normalized, retryable: false, acceptedIds: normalized.acceptedIds ?? [] };
    }
    return normalized;
  }
  return guarded;
}

export interface SetAnswerMarksResult {
  ok: boolean;
  reason?: string;
  retryable?: boolean;
  marks?: number;
}

/**
 * 更新單題的錯題標記位元旗標（W1，migration 0027 的 set_answer_marks RPC）。
 * 只改標記位元，不算作答、不動對錯、連對天數與累計答錯；身分由 auth.uid() 決定。
 * expectedUserId 不一致時回 account_changed 且不寫入。
 */
export async function setAnswerMarks(
  questionId: string,
  marks: number,
  expectedUserId?: string | null,
): Promise<SetAnswerMarksResult> {
  if (typeof questionId !== "string") {
    return { ok: false, retryable: false, reason: "invalid_question_id" };
  }
  const paper = paperKeyOf(questionId);
  if (!paper) {
    return { ok: false, retryable: false, reason: "invalid_question_id" };
  }
  const q = questionId.slice(paper.length + 1);
  if (!/^\d{1,3}$/.test(q)) {
    return { ok: false, retryable: false, reason: "invalid_question_id" };
  }
  if (!isValidMarks(marks)) {
    return { ok: false, retryable: false, reason: "bad_marks" };
  }

  let supabase: SupabaseServer | null = null;
  let transientAuthError: string | null = null;
  const guarded = await runGuardedSubmitAnswers<SetAnswerMarksResult>(expectedUserId, {
    async getActualUserId() {
      try {
        supabase = await createClient();
        const { data: userData, error } = await supabase.auth.getUser();
        if (error) {
          const status = typeof error.status === "number" ? error.status : null;
          if (
            error.name === "AuthRetryableFetchError" ||
            status === 0 ||
            (status !== null && status >= 500)
          ) {
            transientAuthError = hideDbError("auth.getUser", error, "auth_service_unavailable");
            return null;
          }
        }
        return userData.user?.id ?? null;
      } catch (err) {
        transientAuthError = hideDbError("auth.getUser", err, "auth_service_unavailable");
        return null;
      }
    },
    async writeForActualUser() {
      const client = supabase ?? (await createClient());
      try {
        const { data, error } = await client.rpc("set_answer_marks", { paper, q, marks });
        if (error) {
          if (isMissingRpcFunctionError(error, "set_answer_marks")) {
            return { ok: false, retryable: false, reason: "marks_unavailable" };
          }
          const msg = error.message ?? "";
          if (error.code === "42501" || msg.includes("not_logged_in")) {
            return { ok: false, retryable: false, reason: "not_logged_in" };
          }
          if (error.code === "P0001" || msg.includes("marks_rate_limited")) {
            return { ok: false, retryable: true, reason: "marks_rate_limited" };
          }
          if (error.code === "P0002" || msg.includes("question_not_answered")) {
            return { ok: false, retryable: false, reason: "question_not_answered" };
          }
          if (
            error.code === "22023" ||
            msg.includes("bad_marks") ||
            msg.includes("invalid_marks_for_correct")
          ) {
            return {
              ok: false,
              retryable: false,
              reason: msg.includes("invalid_marks_for_correct")
                ? "invalid_marks_for_correct"
                : "bad_marks",
            };
          }
          return { ok: false, retryable: true, reason: hideDbError("set_answer_marks", error, "rpc_error") };
        }
        return {
          ok: true,
          marks: typeof data === "number" && Number.isInteger(data) ? data : marks,
        };
      } catch (err) {
        return {
          ok: false,
          retryable: true,
          reason: hideDbError("set_answer_marks", err, "rpc_network_error"),
        };
      }
    },
  });

  if (transientAuthError && !guarded.ok) {
    return { ok: false, retryable: true, reason: transientAuthError };
  }
  if (!guarded.ok) {
    const normalized: SetAnswerMarksResult = guarded;
    return normalized.retryable === undefined ? { ...normalized, retryable: false } : normalized;
  }
  return guarded;
}

type SupabaseServer = Awaited<ReturnType<typeof createClient>>;

/**
 * 所有 admin action 的共同門檻：重新向 Supabase 確認身分與 admin 身分。
 * 不接受任何來自前端的 user id 或旗標。
 */
async function requireAdmin(): Promise<
  { ok: true; supabase: SupabaseServer; userId: string } | { ok: false; reason: string }
> {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return { ok: false, reason: "not_logged_in" };

  const { data: adminRow } = await supabase
    .from("admins")
    .select("user_id")
    .eq("user_id", userData.user.id)
    .maybeSingle();
  if (!adminRow) return { ok: false, reason: "not_admin" };
  return { ok: true, supabase, userId: userData.user.id };
}

const ADMIN_WRITE_FAILED = "資料庫沒有接受這次修改，請稍後再試（原因在伺服器 log）";

/**
 * 寫一筆 admin 編輯紀錄(migration 0010)。紀錄失敗就中止編輯：
 * 寧可改不了，也不要留下無法追溯的修改。
 */
async function logAdminEdit(
  supabase: SupabaseServer,
  userId: string,
  targetType: "question" | "table",
  targetId: string,
  before: Record<string, unknown>,
  after: Record<string, unknown>,
): Promise<string | null> {
  const { error } = await supabase.from("admin_edit_log").insert({
    user_id: userId,
    target_type: targetType,
    target_id: targetId,
    before,
    after,
  });
  return error ? hideDbError("admin_edit_log", error, ADMIN_WRITE_FAILED) : null;
}

/**
 * dev mode 開關。只有 admin 能打開；關閉則任何人都可以(只是刪 cookie)。
 * cookie 只代表「想看 dev 工具」，不是憑證——getDevMode() 每次都會再驗 admin。
 */
export async function setDevMode(on: boolean): Promise<{ ok: boolean; reason?: string }> {
  const store = await cookies();
  if (!on) {
    store.delete(DEV_MODE_COOKIE);
    return { ok: true };
  }
  const auth = await requireAdmin();
  if (!auth.ok) return { ok: false, reason: auth.reason };
  store.set(DEV_MODE_COOKIE, "1", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 12, // 12 小時後自動關掉，避免忘記
  });
  return { ok: true };
}

interface PendingEditRow {
  id: number;
  fields: Record<string, unknown>;
  createdAt: string;
}

/**
 * 查詢某一 target 尚未套用（applied_at is null）的待套用修改。
 * 0019 尚未套用時回傳清楚的錯誤訊息「待套用修改表尚未建立」，讓前端表單優雅提示且畫面不壞。
 */
async function readPendingContentEdit(
  supabase: SupabaseServer,
  kind: ContentEditKind,
  targetId: string,
): Promise<{ ok: true; pending: PendingEditRow | null } | { ok: false; reason: string }> {
  const { data, error } = await supabase
    .from("content_edits")
    .select("id, fields, created_at")
    .eq("kind", kind)
    .eq("target_id", targetId)
    .is("applied_at", null)
    .order("id", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    if (isContentEditsTableMissingError(error)) {
      return { ok: false, reason: CONTENT_EDITS_TABLE_MISSING_REASON };
    }
    return { ok: false, reason: hideDbError("content_edits", error, "讀不到待套用修改，請稍後再試") };
  }
  if (!data) return { ok: true, pending: null };
  return {
    ok: true,
    pending: {
      id: data.id as number,
      fields: isPlainObject(data.fields) ? data.fields : {},
      createdAt:
        typeof data.created_at === "string" ? data.created_at : new Date().toISOString(),
    },
  };
}

/**
 * 寫入 content_edits：同一 target 還有未套用的那筆就合併 fields（新值覆蓋舊值），沒有就新增。
 */
async function writePendingContentEdit(
  supabase: SupabaseServer,
  userId: string,
  kind: ContentEditKind,
  targetId: string,
  pending: PendingEditRow | null,
  mergedFields: Record<string, unknown>,
): Promise<{ ok: true } | { ok: false; reason: string }> {
  if (pending) {
    const { data: updated, error } = await supabase
      .from("content_edits")
      .update({
        fields: mergedFields,
        user_id: userId,
        created_at: new Date().toISOString(),
      })
      .eq("id", pending.id)
      .is("applied_at", null)
      .select("id");
    if (error) {
      if (isContentEditsTableMissingError(error)) {
        return { ok: false, reason: CONTENT_EDITS_TABLE_MISSING_REASON };
      }
      return { ok: false, reason: hideDbError("content_edits", error, ADMIN_WRITE_FAILED) };
    }
    // RLS 擋下的 update 不會回錯誤，只會是 0 列——要自己檢查
    if (!updated || updated.length === 0) return { ok: false, reason: "沒有寫入權限" };
    return { ok: true };
  }

  const { data: inserted, error } = await supabase
    .from("content_edits")
    .insert({
      kind,
      target_id: targetId,
      fields: mergedFields,
      user_id: userId,
    })
    .select("id");
  if (error) {
    if (isContentEditsTableMissingError(error)) {
      return { ok: false, reason: CONTENT_EDITS_TABLE_MISSING_REASON };
    }
    return { ok: false, reason: hideDbError("content_edits", error, ADMIN_WRITE_FAILED) };
  }
  if (!inserted || inserted.length === 0) return { ok: false, reason: "沒有寫入權限" };
  return { ok: true };
}

/**
 * dev mode：更新一題的內容（S1 P2：改寫 content_edits 待套用修改，不再直接 UPDATE questions）。
 *
 * 雙層防護：
 *  1. 這裡自己驗 admin —— Server Action 是公開的 POST 端點，不能只靠前端不渲染按鈕。
 *  2. Postgres RLS（migration 0019）：只有 admins 表內的人能讀寫 content_edits。
 *
 * 同一題若已有未套用的待套用修改，將新值合併進該筆的 fields（新值覆蓋舊值），否則新增一筆；
 * 寫入前照舊記錄一筆 admin_edit_log。
 */
export async function updateQuestion(
  questionId: string,
  patch: Partial<Record<EditableQuestionField, string>>,
): Promise<{ ok: boolean; reason?: string }> {
  const auth = await requireAdmin();
  if (!auth.ok) return { ok: false, reason: auth.reason };
  const { supabase, userId } = auth;
  if (typeof questionId !== "string" || !patch || typeof patch !== "object") {
    return { ok: false, reason: "格式錯誤" };
  }

  // 只信任白名單欄位，其餘一律丟掉
  const clean: Partial<Record<EditableQuestionField, string | null>> = {};
  for (const field of EDITABLE_QUESTION_FIELDS) {
    const value = patch[field];
    if (typeof value !== "string") continue;
    const trimmed = value.trim();
    if (trimmed === "" && REQUIRED_QUESTION_FIELDS.includes(field)) {
      return { ok: false, reason: `${field} 不能空白` };
    }
    // 四個詳解欄位是 nullable：空字串要存成 null，否則 QuestionCard 判斷
    // 「四欄都空就 fallback 到 explanation_text」的邏輯會失準
    clean[field] = trimmed === "" ? null : trimmed;
  }
  if (clean.answer !== undefined && (clean.answer === null || !isValidQuestionAnswer(clean.answer))) {
    return {
      ok: false,
      reason: "答案格式不正確，請填 A–D、複選（如 B or D）、更正（如 A(原為C)）或送分",
    };
  }
  const cleanEntries = Object.entries(clean) as [EditableQuestionField, string | null][];
  if (cleanEntries.length === 0) return { ok: false, reason: "沒有要更新的欄位" };

  // 基準內容來自靜態檔，再疊加既有未套用的 content_edits，比對出真正有變動的欄位
  const [baseQuestion] = await staticSource.getQuestionsByIds([questionId]);
  if (!baseQuestion) return { ok: false, reason: "找不到這一題" };

  const pendingRes = await readPendingContentEdit(supabase, "question", questionId);
  if (!pendingRes.ok) return { ok: false, reason: pendingRes.reason };
  const { pending } = pendingRes;

  const current = pending
    ? applyQuestionEdit(baseQuestion, { fields: pending.fields, createdAt: pending.createdAt })
    : baseQuestion;

  const changed: EditableQuestionField[] = [];
  for (const [field, value] of cleanEntries) {
    if (current[field] !== value) changed.push(field);
  }
  if (changed.length === 0) return { ok: true };

  const before = Object.fromEntries(changed.map((f) => [f, current[f]]));
  const after = Object.fromEntries(changed.map((f) => [f, clean[f] ?? null]));
  const logError = await logAdminEdit(supabase, userId, "question", questionId, before, after);
  if (logError) return { ok: false, reason: `編輯紀錄寫入失敗：${logError}` };

  const mergedFields: Record<string, unknown> = { ...(pending?.fields ?? {}), ...after };
  const writeRes = await writePendingContentEdit(
    supabase,
    userId,
    "question",
    questionId,
    pending,
    mergedFields,
  );
  if (!writeRes.ok) return { ok: false, reason: writeRes.reason };

  // Next 16：用 refresh() 而不是 revalidatePath()。本專案每頁都讀 cookies()，
  // 都是 dynamic、Data Cache 裡沒東西，revalidateTag 會是 no-op；
  // 而 revalidatePath 目前還會順便刷掉所有造訪過的頁面，太重。
  // refresh() 只重抓當前路由的 RSC payload，而且跟回傳值同一次往返。
  refresh();
  return { ok: true };
}

/**
 * dev mode：更新一張比較表（標題、說明、表頭、內容）。
 * S1 P2：改寫 content_edits（同一表未套用就合併 fields，沒有就新增），不再直接 UPDATE tables_；
 * admin_edit_log 照寫。
 */
export async function updateTable(
  tableId: string,
  input: unknown,
): Promise<{ ok: boolean; reason?: string }> {
  const auth = await requireAdmin();
  if (!auth.ok) return { ok: false, reason: auth.reason };
  const { supabase, userId } = auth;
  if (typeof tableId !== "string" || !tableId) return { ok: false, reason: "格式錯誤" };

  const parsed = validateTablePatch(input);
  if (!parsed.ok) return { ok: false, reason: parsed.reason };
  const next = parsed.value;

  const baseTable = await staticSource.getTable(tableId);
  if (!baseTable) return { ok: false, reason: "找不到這張表" };

  const pendingRes = await readPendingContentEdit(supabase, "table", tableId);
  if (!pendingRes.ok) return { ok: false, reason: pendingRes.reason };
  const { pending } = pendingRes;

  const current = pending
    ? applyTableEdit(baseTable, { fields: pending.fields, createdAt: pending.createdAt })
    : baseTable;

  const fields = ["title", "reason", "headers", "rows"] as const;
  const changed = fields.filter(
    (f) => JSON.stringify(current[f] ?? null) !== JSON.stringify(next[f] ?? null),
  );
  if (changed.length === 0) return { ok: true };

  const before = Object.fromEntries(changed.map((f) => [f, current[f]]));
  const after = Object.fromEntries(changed.map((f) => [f, next[f]]));
  const logError = await logAdminEdit(supabase, userId, "table", tableId, before, after);
  if (logError) return { ok: false, reason: `編輯紀錄寫入失敗：${logError}` };

  const mergedFields: Record<string, unknown> = { ...(pending?.fields ?? {}), ...after };
  const writeRes = await writePendingContentEdit(
    supabase,
    userId,
    "table",
    tableId,
    pending,
    mergedFields,
  );
  if (!writeRes.ok) return { ok: false, reason: writeRes.reason };

  refresh();
  return { ok: true };
}

// ===== 收藏(migration 0009) =====

const FAVORITE_FAILED = "收藏沒有儲存，請稍後再試";

/** 收藏寫入前核對帳號：另一個分頁換了帳號、這頁還沒重載時不寫入，實際寫入的身分一律取自 getUser() */
async function requireFavoriteUser(
  expectedUserId: string | null | undefined,
): Promise<{ ok: true; supabase: SupabaseServer; userId: string } | { ok: false; reason: string }> {
  const supabase = await createClient();
  const auth = await readAuthUser(supabase);
  if (auth.status === "unavailable") return { ok: false, reason: AUTH_UNAVAILABLE_COPY };
  const guard = verifyExpectedFormUser(auth.user?.id, expectedUserId);
  return guard.ok ? { ok: true, supabase, userId: guard.userId } : guard;
}

/** 題目 id 的形狀(如 '114-3_FA_032')。擋掉奇怪的輸入，實際存在與否交給 FK。 */
const QUESTION_ID_RE = /^[\w-]{1,64}$/;

/**
 * 設定某題的收藏狀態。刻意用「設成 on/off」而不是 toggle：
 * 連點或重送時結果一樣，不會因為時序而翻轉兩次。
 */
export async function setFavorite(
  questionId: string,
  on: boolean,
  expectedUserId?: string | null,
): Promise<{ ok: boolean; reason?: string }> {
  if (typeof questionId !== "string" || !QUESTION_ID_RE.test(questionId)) {
    return { ok: false, reason: "格式錯誤" };
  }
  const auth = await requireFavoriteUser(expectedUserId);
  if (!auth.ok) return auth;
  const { supabase, userId } = auth;

  const { error } = on
    ? await supabase
        .from("user_favorites")
        .upsert(
          { user_id: userId, question_id: questionId },
          { onConflict: "user_id,question_id", ignoreDuplicates: true },
        )
    : await supabase
        .from("user_favorites")
        .delete()
        .eq("user_id", userId)
        .eq("question_id", questionId);
  if (error) {
    if (isFavoritesLimitError(error)) return { ok: false, reason: "favorites_limit" };
    return { ok: false, reason: hideDbError("favorites", error, FAVORITE_FAILED) };
  }
  return { ok: true };
}

/**
 * 刷題頁「題目來源：沒做過／曾答錯」算題數用：做過的題目 id、答錯過的題目 id。
 * 判定與作答頁 run/page.tsx 相同：任何一次答錯都算「曾答錯」
 */
export async function listAnswerStatus(): Promise<{
  loggedIn: boolean;
  answered: string[];
  wrong: string[];
  /** 目前錯題（最近一次作答答錯；沿用同一次 getAnswerData，供科目頁計算各章正確率） */
  currentWrong: string[];
}> {
  const user = await getCurrentUser();
  if (!user) return { loggedIn: false, answered: [], wrong: [], currentWrong: [] };
  const { states } = await getAnswerData();
  return {
    loggedIn: true,
    answered: answeredIds(states),
    wrong: everWrongIds(states),
    // 正確率統計不扣除「手滑點錯」：只要最後一次答錯仍算答錯
    currentWrong: states.filter((s) => !s.lastCorrect).map((s) => s.questionId),
  };
}

export interface ListFavoriteIdsResult {
  status: AuthStatus;
  loggedIn: boolean;
  userId: string | null;
  questions: FavoriteIdsCategoryResult;
  knowledge: FavoriteIdsCategoryResult;
  tables: FavoriteIdsCategoryResult;
}

/** 目前使用者收藏的題目 id、知識頁與表格(給 FavoritesProvider 在 client 掛載後抓一次；A09 逐類回傳成功／失敗) */
export async function listFavoriteIds(): Promise<ListFavoriteIdsResult> {
  const auth = await getCurrentUserStatus();
  if (auth.status === "unavailable") {
    return {
      status: "unavailable",
      loggedIn: false,
      userId: null,
      questions: { ok: false, ids: [] },
      knowledge: { ok: false, ids: [] },
      tables: { ok: false, ids: [] },
    };
  }
  if (auth.status === "unauthenticated") {
    return {
      status: "unauthenticated",
      loggedIn: false,
      userId: null,
      questions: { ok: true, ids: [] },
      knowledge: { ok: true, ids: [] },
      tables: { ok: true, ids: [] },
    };
  }
  const supabase = await createClient();
  const [questions, knowledge, tables] = await Promise.all([
    readAllRows<{ question_id: string }>(
      (from, to) => supabase.from("user_favorites").select("question_id")
        .eq("user_id", auth.user.id).order("question_id").range(from, to),
      (row) => row.question_id,
    ),
    readAllRows<{ target: string }>(
      (from, to) => supabase.from("user_knowledge_favorites").select("target")
        .eq("user_id", auth.user.id).order("target").range(from, to),
      (row) => row.target,
    ),
    readAllRows<{ table_id: string }>(
      (from, to) => supabase.from("user_table_favorites").select("table_id")
        .eq("user_id", auth.user.id).order("table_id").range(from, to),
      (row) => row.table_id,
    ),
  ]);
  return {
    status: "authenticated",
    loggedIn: true,
    userId: auth.user.id,
    questions: { ok: questions.ok, ids: questions.items.map((r) => r.question_id) },
    knowledge: { ok: knowledge.ok, ids: knowledge.items.map((r) => r.target) },
    tables: { ok: tables.ok, ids: tables.items.map((r) => r.table_id) },
  };
}

/** Set rather than toggle, so retrying a request cannot invert the saved state. */
export async function setTableFavorite(
  tableId: string,
  on: boolean,
  expectedUserId?: string | null,
): Promise<{ ok: boolean; reason?: string }> {
  if (typeof tableId !== "string" || !KNOWLEDGE_TABLE_ID_RE.test(tableId) || typeof on !== "boolean") {
    return { ok: false, reason: "格式錯誤" };
  }
  const auth = await requireFavoriteUser(expectedUserId);
  if (!auth.ok) return auth;
  const { supabase, userId } = auth;
  // Deletion is allowed even if the original table has since been removed.
  if (on && !(await loadKnowledgeTableIndex())?.[tableId]) return { ok: false, reason: "表格不存在" };
  const { error } = on
    ? await supabase.from("user_table_favorites").upsert({ user_id: userId, table_id: tableId }, { onConflict: "user_id,table_id", ignoreDuplicates: true })
    : await supabase.from("user_table_favorites").delete().eq("user_id", userId).eq("table_id", tableId);
  if (error) {
    if (isFavoritesLimitError(error)) return { ok: false, reason: "favorites_limit" };
    return { ok: false, reason: hideDbError("favorites", error, FAVORITE_FAILED) };
  }
  // Refresh dynamic notebook data, including a previously visited favorites tab.
  refresh();
  return { ok: true };
}

// ===== 知識頁與章節頁收藏(migration 0014，沿用 user_knowledge_favorites.target) =====

/** "slug"、"slug#段落id" 或 "chapter-<id>" */
const KNOWLEDGE_TARGET_RE = /^[a-z0-9-]{1,100}(#[\w~-]{1,90})?$/;

/** 設定某知識頁、段落或章節頁的收藏狀態(同 setFavorite，設成 on/off 而不是 toggle) */
export async function setKnowledgeFavorite(
  target: string,
  on: boolean,
  expectedUserId?: string | null,
): Promise<{ ok: boolean; reason?: string }> {
  if (typeof target !== "string" || !KNOWLEDGE_TARGET_RE.test(target) || typeof on !== "boolean") {
    return { ok: false, reason: "格式錯誤" };
  }
  if (on && target.startsWith(CHAPTER_FAVORITE_PREFIX)) {
    const chapterId = parseChapterFavoriteTarget(target);
    if (!(chapterId === null ? await resolveChapterSection(target) : await staticSource.getChapter(chapterId))) {
      return { ok: false, reason: "章節不存在" };
    }
  }
  const auth = await requireFavoriteUser(expectedUserId);
  if (!auth.ok) return auth;
  const { supabase, userId } = auth;

  const { error } = on
    ? await supabase
        .from("user_knowledge_favorites")
        .upsert({ user_id: userId, target }, { onConflict: "user_id,target", ignoreDuplicates: true })
    : await supabase.from("user_knowledge_favorites").delete().eq("user_id", userId).eq("target", target);
  if (error) {
    if (isFavoritesLimitError(error)) return { ok: false, reason: "favorites_limit" };
    return { ok: false, reason: hideDbError("favorites", error, FAVORITE_FAILED) };
  }
  return { ok: true };
}

// ===== 錯誤回報(migration 0011) =====

export async function submitReport(input: {
  expectedUserId: string;
  category: string;
  message: string;
  questionId?: string | null;
  tableId?: string | null;
  pagePath?: string | null;
}): Promise<{ ok: boolean; reason?: string; code?: "rate_limited" }> {
  if (!input || typeof input !== "object") return { ok: false, reason: "格式錯誤" };
  const { category, questionId, tableId, pagePath } = input;
  if (typeof category !== "string" || !Object.hasOwn(REPORT_CATEGORIES, category)) {
    return { ok: false, reason: "請選擇回報類型" };
  }
  const message = typeof input.message === "string" ? input.message.trim() : "";
  const messageChars = countUnicodeChars(message);
  if (messageChars < REPORT_MESSAGE_MIN) {
    return { ok: false, reason: `請至少寫 ${REPORT_MESSAGE_MIN} 個字` };
  }
  if (messageChars > REPORT_MESSAGE_MAX) return { ok: false, reason: "內容太長" };
  if (questionId != null && (typeof questionId !== "string" || !QUESTION_ID_RE.test(questionId))) {
    return { ok: false, reason: "格式錯誤" };
  }
  if (tableId != null && (typeof tableId !== "string" || !/^[\w-]{1,120}$/.test(tableId))) {
    return { ok: false, reason: "格式錯誤" };
  }
  // 只收站內路徑，而且截短；這欄只是方便站長定位，不拿來導向
  const path =
    typeof pagePath === "string" && pagePath.startsWith("/") ? pagePath.slice(0, 300) : null;

  const supabase = await createClient();
  const auth = await readAuthUser(supabase);
  if (auth.status === "unavailable") return { ok: false, reason: AUTH_UNAVAILABLE_COPY };
  if (!auth.user) return { ok: false, reason: "not_logged_in" };

  if (!verifyExpectedFormUser(auth.user.id, input.expectedUserId).ok) {
    return { ok: false, reason: ACCOUNT_CHANGED_FORM_COPY };
  }

  const { error } = await supabase.from("error_reports").insert({
    user_id: auth.user.id,
    category: category as ReportCategory,
    message,
    question_id: questionId ?? null,
    table_id: tableId ?? null,
    page_path: path,
  });
  if (error) {
    if (error.message.includes("report_rate_limited")) {
      return { ok: false, code: "rate_limited", reason: formatReportRateLimitMessage() };
    }
    return { ok: false, reason: "送出失敗，請稍後再試" };
  }
  // 只有問題回報頁下方有「我的回報」。沿用本次 action 更新清單，題目等彈窗不重抓。
  if (path?.split("?")[0] === "/report") refresh();
  return { ok: true };
}

/** admin：更新回報的處理狀態與備註 */
export async function updateReportStatus(
  reportId: number,
  status: string,
  adminNote: string,
): Promise<{ ok: boolean; reason?: string; code?: "withdrawn" }> {
  const auth = await requireAdmin();
  if (!auth.ok) return { ok: false, reason: auth.reason };
  if (
    !Number.isInteger(reportId) ||
    !ADMIN_SETTABLE_REPORT_STATUSES.includes(status as ReportStatus)
  ) {
    return { ok: false, reason: "格式錯誤" };
  }
  const note = typeof adminNote === "string" ? adminNote.trim().slice(0, 2000) : "";
  const { data, error } = await auth.supabase
    .from("error_reports")
    .update({
      status: status as ReportStatus,
      admin_note: note || null,
      resolved_at: status === "new" ? null : new Date().toISOString(),
    })
    .eq("id", reportId)
    // 管理者頁面沒重整時按儲存，不能把學生剛撤回的回報改成別的狀態
    .neq("status", "withdrawn")
    .select("id");
  if (error) return { ok: false, reason: hideDbError("error_reports", error, ADMIN_WRITE_FAILED) };
  if (!data || data.length === 0) {
    // 0 列：可能是學生剛撤回（只在這條少見的路徑多查一次），也可能是沒有寫入權限
    const { data: current } = await auth.supabase
      .from("error_reports")
      .select("status")
      .eq("id", reportId)
      .maybeSingle();
    if (current?.status === "withdrawn") {
      refresh();
      return { ok: false, code: "withdrawn", reason: "學生已撤回這則回報" };
    }
    return { ok: false, reason: "沒有寫入權限" };
  }
  refresh();
  return { ok: true };
}

/**
 * 使用者撤回自己「待處理」的回報（批次 21d，migration 0024 的 withdraw_report RPC）。
 * 只能撤回自己的、狀態為 new 的；不給使用者 DELETE／UPDATE 權限，撤回後列仍保留。
 * RPC 不存在（0024 還沒套用）時回 code "unavailable"，前端會隱藏撤回鈕。
 */
export async function withdrawReport(
  reportId: number,
): Promise<{ ok: boolean; reason?: string; code?: "unavailable" | "not_pending" | "not_logged_in" }> {
  if (!Number.isInteger(reportId) || reportId <= 0) return { ok: false, reason: "格式錯誤" };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("withdraw_report", { report_id: reportId });
  if (error) {
    if (isMissingRpcFunctionError(error, "withdraw_report")) {
      return { ok: false, code: "unavailable", reason: "目前還不能撤回回報" };
    }
    if ((error.message ?? "").includes("not_logged_in")) {
      return { ok: false, code: "not_logged_in", reason: "請先登入" };
    }
    return { ok: false, reason: "撤回失敗，請稍後再試" };
  }
  // RPC 回 false：不是自己的、已經被處理、或不存在
  if (data !== true) return { ok: false, code: "not_pending", reason: "這則回報已經被處理，不能撤回" };
  refresh();
  return { ok: true };
}

// ===== 隱私：刪除自己的紀錄 =====

/**
 * 刪除目前使用者的作答紀錄、收藏、瀏覽紀錄與考試目標。RLS 本來就只允許刪自己的列，
 * 這裡另外比對 expectedUserId 與 getUser()，不一致直接回 account_changed 且不刪除；
 * 實際刪除條件永遠取自 getUser().id，成功後回傳實際刪除的 userId 供前端清本機。
 * 錯誤回報不在這裡刪：那是給站長的訊息，使用者沒有刪除權限(migration 0011)。
 */
export async function deleteMyData(
  confirmText: string,
  expectedUserId?: string | null,
): Promise<DeleteMyDataResult> {
  let supabase: SupabaseServer | null = null;
  let authUnavailable = false;
  const result = await runGuardedDeleteMyData(confirmText, expectedUserId, {
    async getActualUserId() {
      supabase = await createClient();
      const auth = await readAuthUser(supabase);
      authUnavailable = auth.status === "unavailable";
      return auth.user?.id ?? null;
    },
    async deleteForUser(userId) {
      const { canClearMyNotes, clearMyNotes } = await import("./notes/db");
      if (!canClearMyNotes()) {
        return { ok: false, reason: "無法連線到筆記資料庫，尚未刪除任何資料，請稍後再試" };
      }
      const client = supabase ?? (await createClient());
      const deleted = await deleteUserDataWithRpc(userId, () => client.rpc("delete_my_data"));
      if (!deleted.ok) return deleted;
      // 不受功能開關限制，同一批清除筆記、螢光、留言、用量和額度覆寫。
      const notes = await clearMyNotes(userId);
      if (!notes.ok) {
        return { ok: false, reason: "作答、收藏與目標已刪除，筆記、螢光與留言尚未確認清除，請再按一次" };
      }
      return notes;
    },
  });
  if (authUnavailable) return { ok: false, reason: AUTH_UNAVAILABLE_COPY };
  if (!result.ok) return result;

  revalidatePath("/");
  revalidatePath("/plan");
  revalidatePath("/plan/new");
  refresh();
  return result;
}
