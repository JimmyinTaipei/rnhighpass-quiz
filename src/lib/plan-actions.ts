"use server";

import { revalidatePath } from "next/cache";
import { todayTaipeiIso } from "@/data/exam-calendar";
import { getChapters, getSubject } from "./data";
import { createClient } from "./supabase-server";
import { isPlanTableMissingError } from "./plan-data";
import {
  DEFAULT_NATIONAL_PLAN_TITLE,
  MAX_ACTIVE_SCHOOL_PLANS,
  MAX_SCHOOL_PLAN_TITLE_LEN,
  isExamDatePast,
  isValidIsoDate,
  normalizeNationalScope,
  normalizeSchoolScope,
  parseSchoolPlanRow,
  parseUserPlanRow,
  type NationalPlanScope,
  type RawUserPlanRow,
  type SchoolPlan,
  type SchoolPlanScope,
  type UserPlan,
} from "./plans";

export interface SaveNationalPlanInput {
  /** 有值＝修改該筆既有目標；省略或 null＝建立新的進行中國考目標 */
  planId?: string | null;
  examDate: string;
  scope: NationalPlanScope;
}

export type SaveNationalPlanResult =
  | { ok: true; plan: UserPlan }
  | {
      ok: false;
      code: "not_logged_in" | "invalid" | "duplicate" | "table_unavailable" | "db_error";
      reason: string;
    };

/**
 * 建立或修改國考目標（D-2）。
 * 規則：進行中的 national 目標每人只能有 1 筆——這裡先檢查，資料庫也有 partial unique index 把關。
 */
export async function saveNationalPlan(
  input: SaveNationalPlanInput,
): Promise<SaveNationalPlanResult> {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    return { ok: false, code: "not_logged_in", reason: "請先登入再儲存國考目標" };
  }
  const userId = userData.user.id;

  const examDate = typeof input.examDate === "string" ? input.examDate.trim() : "";
  if (!isValidIsoDate(examDate)) {
    return { ok: false, code: "invalid", reason: "請選擇正確的考試日期" };
  }

  const scope = normalizeNationalScope(input.scope);
  if (scope.groups.length === 0) {
    return { ok: false, code: "invalid", reason: "請至少選擇一個考科" };
  }

  // 先查目前使用者是否已有進行中的國考目標
  const { data: existing, error: lookupError } = await supabase
    .from("user_plans")
    .select("id")
    .eq("user_id", userId)
    .eq("kind", "national")
    .eq("status", "active")
    .limit(1)
    .maybeSingle();

  if (lookupError) {
    if (isPlanTableMissingError(lookupError)) {
      return {
        ok: false,
        code: "table_unavailable",
        reason: "國考目標資料表尚未啟用（0018 尚未套用到資料庫），請稍後再試",
      };
    }
    return {
      ok: false,
      code: "db_error",
      reason: "無法讀取既有目標，請確認網路連線後再試一次",
    };
  }

  const targetId = typeof input.planId === "string" && input.planId.trim() ? input.planId.trim() : null;

  if (targetId) {
    const { data, error } = await supabase
      .from("user_plans")
      .update({
        exam_date: examDate,
        scope,
      })
      .eq("id", targetId)
      .eq("user_id", userId)
      .eq("kind", "national")
      .select("id, kind, title, exam_date, scope, status, created_at, updated_at")
      .maybeSingle();

    if (error) {
      if (isPlanTableMissingError(error)) {
        return {
          ok: false,
          code: "table_unavailable",
          reason: "國考目標資料表尚未啟用（0018 尚未套用到資料庫），請稍後再試",
        };
      }
      return { ok: false, code: "db_error", reason: "儲存目標失敗，請稍後再試" };
    }
    if (!data) {
      return { ok: false, code: "invalid", reason: "找不到這個目標，請重新整理後再試" };
    }

    revalidatePath("/");
    revalidatePath("/plan");
    revalidatePath("/plan/new");
    return { ok: true, plan: parseUserPlanRow(data) };
  }

  // 建立模式：若已有進行中國考目標則擋下（資料庫的 partial unique index 也會再擋一次）
  if (existing) {
    return {
      ok: false,
      code: "duplicate",
      reason: "你已經有一個進行中的國考目標，請重新整理頁面後直接修改",
    };
  }

  const { data, error } = await supabase
    .from("user_plans")
    .insert({
      user_id: userId,
      kind: "national",
      title: DEFAULT_NATIONAL_PLAN_TITLE,
      exam_date: examDate,
      scope,
      status: "active",
    })
    .select("id, kind, title, exam_date, scope, status, created_at, updated_at")
    .single();

  if (error) {
    if (isPlanTableMissingError(error)) {
      return {
        ok: false,
        code: "table_unavailable",
        reason: "國考目標資料表尚未啟用（0018 尚未套用到資料庫），請稍後再試",
      };
    }
    if (error.code === "23505") {
      return {
        ok: false,
        code: "duplicate",
        reason: "你已經有一個進行中的國考目標，請重新整理頁面後直接修改",
      };
    }
    return { ok: false, code: "db_error", reason: "建立目標失敗，請稍後再試" };
  }

  revalidatePath("/");
  revalidatePath("/plan");
  revalidatePath("/plan/new");
  return { ok: true, plan: parseUserPlanRow(data) };
}

export type ArchiveNationalPlanResult =
  | { ok: true }
  | {
      ok: false;
      code: "not_logged_in" | "invalid" | "table_unavailable" | "db_error";
      reason: string;
    };

/**
 * 封存進行中的國考目標（D-4：考試日過後選「考完了」或於 /plan 手動封存）。
 * 只把 status 改成 archived，作答紀錄與歷史資料一律保留。
 */
export async function archiveNationalPlan(
  planId: string,
): Promise<ArchiveNationalPlanResult> {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    return { ok: false, code: "not_logged_in", reason: "請先登入再封存國考目標" };
  }
  const targetId = typeof planId === "string" ? planId.trim() : "";
  if (!targetId) {
    return { ok: false, code: "invalid", reason: "找不到目標識別碼" };
  }

  const { data, error } = await supabase
    .from("user_plans")
    .update({ status: "archived" })
    .eq("id", targetId)
    .eq("user_id", userData.user.id)
    .eq("kind", "national")
    .eq("status", "active")
    .select("id")
    .maybeSingle();

  if (error) {
    if (isPlanTableMissingError(error)) {
      return {
        ok: false,
        code: "table_unavailable",
        reason: "國考目標資料表尚未啟用（0018 尚未套用到資料庫），請稍後再試",
      };
    }
    return { ok: false, code: "db_error", reason: "封存目標失敗，請稍後再試" };
  }
  if (!data) {
    return { ok: false, code: "invalid", reason: "找不到進行中的國考目標，請重新整理" };
  }

  revalidatePath("/");
  revalidatePath("/plan");
  revalidatePath("/plan/new");
  return { ok: true };
}

export type ReactivateNationalPlanResult =
  | { ok: true; plan: UserPlan }
  | {
      ok: false;
      code: "not_logged_in" | "invalid" | "active_exists" | "table_unavailable" | "db_error";
      reason: string;
    };

/**
 * 重新啟用已封存的國考目標（A-6）：
 * - 僅在目前沒有進行中國考目標時允許；若已有進行中目標則擋下（資料庫 partial unique index 亦把關）
 */
export async function reactivateNationalPlan(
  planId: string,
): Promise<ReactivateNationalPlanResult> {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    return { ok: false, code: "not_logged_in", reason: "請先登入再重新啟用國考目標" };
  }
  const userId = userData.user.id;
  const targetId = typeof planId === "string" ? planId.trim() : "";
  if (!targetId) {
    return { ok: false, code: "invalid", reason: "找不到目標識別碼" };
  }

  const { data: existing, error: lookupError } = await supabase
    .from("user_plans")
    .select("id")
    .eq("user_id", userId)
    .eq("kind", "national")
    .eq("status", "active")
    .limit(1)
    .maybeSingle();

  if (lookupError) {
    if (isPlanTableMissingError(lookupError)) {
      return {
        ok: false,
        code: "table_unavailable",
        reason: "國考目標資料表尚未啟用，請稍後再試",
      };
    }
    return { ok: false, code: "db_error", reason: "無法確認既有國考目標，請稍後再試" };
  }

  if (existing) {
    return {
      ok: false,
      code: "active_exists",
      reason: "目前已有進行中的國考目標，請先封存目前的國考目標再重新啟用",
    };
  }

  const { data, error } = await supabase
    .from("user_plans")
    .update({ status: "active" })
    .eq("id", targetId)
    .eq("user_id", userId)
    .eq("kind", "national")
    .eq("status", "archived")
    .select("id, kind, title, exam_date, scope, status, created_at, updated_at")
    .maybeSingle();

  if (error) {
    if (error.code === "23505") {
      return {
        ok: false,
        code: "active_exists",
        reason: "目前已有進行中的國考目標，請先封存目前的國考目標再重新啟用",
      };
    }
    if (isPlanTableMissingError(error)) {
      return {
        ok: false,
        code: "table_unavailable",
        reason: "國考目標資料表尚未啟用，請稍後再試",
      };
    }
    return { ok: false, code: "db_error", reason: "重新啟用目標失敗，請稍後再試" };
  }

  if (!data) {
    return { ok: false, code: "invalid", reason: "找不到這筆已封存的國考目標，請重新整理" };
  }

  revalidatePath("/");
  revalidatePath("/plan");
  revalidatePath("/plan/new");
  return { ok: true, plan: parseUserPlanRow(data) };
}

export type DeleteNationalPlanResult =
  | { ok: true }
  | {
      ok: false;
      code: "not_logged_in" | "invalid" | "table_unavailable" | "db_error";
      reason: string;
    };

/**
 * 刪除單筆國考目標（A-6，進行中或已封存皆可刪）。
 * 只刪除 user_plans 該筆資料，作答紀錄、錯題與收藏全部保留。
 */
export async function deleteNationalPlan(planId: string): Promise<DeleteNationalPlanResult> {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    return { ok: false, code: "not_logged_in", reason: "請先登入再刪除國考目標" };
  }
  const targetId = typeof planId === "string" ? planId.trim() : "";
  if (!targetId) {
    return { ok: false, code: "invalid", reason: "找不到目標識別碼" };
  }

  const { data, error } = await supabase
    .from("user_plans")
    .delete()
    .eq("id", targetId)
    .eq("user_id", userData.user.id)
    .eq("kind", "national")
    .select("id")
    .maybeSingle();

  if (error) {
    if (isPlanTableMissingError(error)) {
      return {
        ok: false,
        code: "table_unavailable",
        reason: "國考目標資料表尚未啟用，請稍後再試",
      };
    }
    return { ok: false, code: "db_error", reason: "刪除國考目標失敗，請稍後再試" };
  }
  if (!data) {
    return { ok: false, code: "invalid", reason: "找不到這筆國考目標，請重新整理" };
  }

  revalidatePath("/");
  revalidatePath("/plan");
  revalidatePath("/plan/new");
  return { ok: true };
}

/**
 * 更改進行中國考目標的考試日期（D-4：考試日過後選「改成下一次考試」）。
 */
export async function updateNationalPlanDate(
  planId: string,
  examDate: string,
): Promise<SaveNationalPlanResult> {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    return { ok: false, code: "not_logged_in", reason: "請先登入再更新考試日期" };
  }
  const targetId = typeof planId === "string" ? planId.trim() : "";
  const cleanDate = typeof examDate === "string" ? examDate.trim() : "";
  if (!targetId) {
    return { ok: false, code: "invalid", reason: "找不到目標識別碼" };
  }
  if (!isValidIsoDate(cleanDate)) {
    return { ok: false, code: "invalid", reason: "請選擇正確的考試日期" };
  }

  const { data, error } = await supabase
    .from("user_plans")
    .update({ exam_date: cleanDate })
    .eq("id", targetId)
    .eq("user_id", userData.user.id)
    .eq("kind", "national")
    .eq("status", "active")
    .select("id, kind, title, exam_date, scope, status, created_at, updated_at")
    .maybeSingle();

  if (error) {
    if (isPlanTableMissingError(error)) {
      return {
        ok: false,
        code: "table_unavailable",
        reason: "國考目標資料表尚未啟用（0018 尚未套用到資料庫），請稍後再試",
      };
    }
    return { ok: false, code: "db_error", reason: "更新考試日期失敗，請稍後再試" };
  }
  if (!data) {
    return { ok: false, code: "invalid", reason: "找不到進行中的國考目標，請重新整理" };
  }

  revalidatePath("/");
  revalidatePath("/plan");
  revalidatePath("/plan/new");
  return { ok: true, plan: parseUserPlanRow(data) };
}

export type SyncGuestPlanResult =
  | { ok: true; outcome: "imported"; plan: UserPlan }
  | { ok: true; outcome: "kept_existing" }
  | {
      ok: false;
      code: "not_logged_in" | "invalid" | "table_unavailable" | "db_error";
      reason: string;
    };

/**
 * 登入時同步未登入階段存在 localStorage 的國考目標（D-4）：
 * - 資料庫已有進行中國考目標 → 以資料庫為準、不覆蓋，回傳 kept_existing（由前端清除 localStorage）
 * - 資料庫尚無進行中國考目標 → 寫入 user_plans，回傳 imported（由前端清除 localStorage）
 * - 雙分頁併發撞到 unique index（23505）時同樣視為 kept_existing，確保冪等
 */
export async function syncGuestNationalPlan(input: {
  examDate: string;
  scope: NationalPlanScope;
}): Promise<SyncGuestPlanResult> {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    return { ok: false, code: "not_logged_in", reason: "尚未登入" };
  }
  const userId = userData.user.id;

  const examDate = typeof input?.examDate === "string" ? input.examDate.trim() : "";
  if (!isValidIsoDate(examDate)) {
    return { ok: false, code: "invalid", reason: "本機目標日期格式不正確" };
  }
  const scope = normalizeNationalScope(input?.scope);
  if (scope.groups.length === 0) {
    return { ok: false, code: "invalid", reason: "本機目標未選任何考科" };
  }

  const { data: existing, error: lookupError } = await supabase
    .from("user_plans")
    .select("id")
    .eq("user_id", userId)
    .eq("kind", "national")
    .eq("status", "active")
    .limit(1)
    .maybeSingle();

  if (lookupError) {
    if (isPlanTableMissingError(lookupError)) {
      return {
        ok: false,
        code: "table_unavailable",
        reason: "國考目標資料表尚未啟用",
      };
    }
    return { ok: false, code: "db_error", reason: "讀取帳號目標失敗" };
  }

  if (existing) {
    return { ok: true, outcome: "kept_existing" };
  }

  const { data, error } = await supabase
    .from("user_plans")
    .insert({
      user_id: userId,
      kind: "national",
      title: DEFAULT_NATIONAL_PLAN_TITLE,
      exam_date: examDate,
      scope,
      status: "active",
    })
    .select("id, kind, title, exam_date, scope, status, created_at, updated_at")
    .single();

  if (error) {
    if (error.code === "23505") {
      return { ok: true, outcome: "kept_existing" };
    }
    if (isPlanTableMissingError(error)) {
      return {
        ok: false,
        code: "table_unavailable",
        reason: "國考目標資料表尚未啟用",
      };
    }
    return { ok: false, code: "db_error", reason: "同步本機目標失敗" };
  }

  revalidatePath("/");
  revalidatePath("/plan");
  revalidatePath("/plan/new");
  return { ok: true, outcome: "imported", plan: parseUserPlanRow(data) };
}

// ===== A-1：學校考試目標（kind = 'school'）=====

export interface SaveSchoolPlanInput {
  /** 有值＝修改該筆既有學校考試；省略或 null＝新增 */
  planId?: string | null;
  title: string;
  examDate: string;
  scope: SchoolPlanScope;
}

export type SaveSchoolPlanResult =
  | { ok: true; plan: SchoolPlan }
  | {
      ok: false;
      code: "not_logged_in" | "invalid" | "limit" | "table_unavailable" | "db_error";
      reason: string;
    };

/**
 * 建立或修改學校考試目標（A-1）：
 * - 進行中最多 12 筆（此處先歸檔已過期場次再計數檢查）
 * - 考試日已過時直接寫成 status = 'archived'（移到「已結束」）
 * - 科目與章節以靜態檔校驗，不新增題目庫查詢
 */
export async function saveSchoolPlan(
  input: SaveSchoolPlanInput,
): Promise<SaveSchoolPlanResult> {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    return { ok: false, code: "not_logged_in", reason: "請先登入再儲存學校考試目標" };
  }
  const userId = userData.user.id;

  const title =
    typeof input.title === "string"
      ? input.title.trim().slice(0, MAX_SCHOOL_PLAN_TITLE_LEN)
      : "";
  if (!title) {
    return { ok: false, code: "invalid", reason: "請填寫考試名稱" };
  }

  const examDate = typeof input.examDate === "string" ? input.examDate.trim() : "";
  if (!isValidIsoDate(examDate)) {
    return { ok: false, code: "invalid", reason: "請選擇正確的考試日期" };
  }

  const rawScope = normalizeSchoolScope(input.scope);
  if (!rawScope.subjectId) {
    return { ok: false, code: "invalid", reason: "請選擇科目" };
  }

  const [subject, subjectChapters] = await Promise.all([
    getSubject(rawScope.subjectId),
    getChapters(rawScope.subjectId),
  ]);
  if (!subject) {
    return { ok: false, code: "invalid", reason: "找不到所選科目，請重新選擇" };
  }
  const validChapterIds = new Set(subjectChapters.map((c) => c.id));
  const chapterIds = rawScope.chapterIds.filter((id) => validChapterIds.has(id));
  if (chapterIds.length === 0) {
    return { ok: false, code: "invalid", reason: "請至少選擇一個章節" };
  }

  const scope: SchoolPlanScope = {
    subjectId: subject.id,
    chapterIds,
    from: rawScope.from,
    to: rawScope.to,
  };

  const todayIso = todayTaipeiIso();
  const nextStatus = isExamDatePast(examDate, todayIso) ? "archived" : "active";
  const targetId =
    typeof input.planId === "string" && input.planId.trim() ? input.planId.trim() : null;

  // 先查目前進行中的學校考試，順手把已過期的歸檔並檢查 12 筆上限
  const { data: activeRows, error: activeError } = await supabase
    .from("user_plans")
    .select("id, exam_date")
    .eq("user_id", userId)
    .eq("kind", "school")
    .eq("status", "active");

  if (activeError) {
    if (isPlanTableMissingError(activeError)) {
      return {
        ok: false,
        code: "table_unavailable",
        reason: "考試目標資料表尚未啟用，請稍後再試",
      };
    }
    return { ok: false, code: "db_error", reason: "無法讀取既有目標，請確認網路連線後再試一次" };
  }

  const expiredIds: string[] = [];
  const validActiveIds = new Set<string>();
  for (const row of activeRows ?? []) {
    if (isExamDatePast(row.exam_date, todayIso)) {
      expiredIds.push(row.id);
    } else {
      validActiveIds.add(row.id);
    }
  }

  if (expiredIds.length > 0) {
    await supabase
      .from("user_plans")
      .update({ status: "archived" })
      .in("id", expiredIds)
      .eq("user_id", userId)
      .eq("kind", "school");
  }

  if (targetId) {
    const alreadyCountedAsActive = validActiveIds.has(targetId);
    if (nextStatus === "active" && !alreadyCountedAsActive && validActiveIds.size >= MAX_ACTIVE_SCHOOL_PLANS) {
      return {
        ok: false,
        code: "limit",
        reason: `進行中的學校考試最多 ${MAX_ACTIVE_SCHOOL_PLANS} 場，請先刪除其他場次再啟用`,
      };
    }

    const { data, error } = await supabase
      .from("user_plans")
      .update({
        title,
        exam_date: examDate,
        scope,
        status: nextStatus,
      })
      .eq("id", targetId)
      .eq("user_id", userId)
      .eq("kind", "school")
      .select("id, kind, title, exam_date, scope, status, created_at, updated_at")
      .maybeSingle();

    if (error) {
      if (isPlanTableMissingError(error)) {
        return { ok: false, code: "table_unavailable", reason: "考試目標資料表尚未啟用，請稍後再試" };
      }
      return { ok: false, code: "db_error", reason: "儲存學校考試失敗，請稍後再試" };
    }
    if (!data) {
      return { ok: false, code: "invalid", reason: "找不到這場學校考試，請重新整理後再試" };
    }

    const parsed = parseSchoolPlanRow(data as RawUserPlanRow);
    if (!parsed) {
      return { ok: false, code: "db_error", reason: "儲存結果格式異常，請重新整理" };
    }

    revalidatePath("/");
    revalidatePath("/plan");
    revalidatePath("/plan/new");
    return { ok: true, plan: parsed };
  }

  // 建立新場次：若為進行中，必須小於 12 筆上限
  if (nextStatus === "active" && validActiveIds.size >= MAX_ACTIVE_SCHOOL_PLANS) {
    return {
      ok: false,
      code: "limit",
      reason: `進行中的學校考試最多 ${MAX_ACTIVE_SCHOOL_PLANS} 場，請先刪除不需要的場次再新增`,
    };
  }

  const { data, error } = await supabase
    .from("user_plans")
    .insert({
      user_id: userId,
      kind: "school",
      title,
      exam_date: examDate,
      scope,
      status: nextStatus,
    })
    .select("id, kind, title, exam_date, scope, status, created_at, updated_at")
    .single();

  if (error) {
    if (isPlanTableMissingError(error)) {
      return { ok: false, code: "table_unavailable", reason: "考試目標資料表尚未啟用，請稍後再試" };
    }
    return { ok: false, code: "db_error", reason: "建立學校考試失敗，請稍後再試" };
  }

  const parsed = parseSchoolPlanRow(data as RawUserPlanRow);
  if (!parsed) {
    return { ok: false, code: "db_error", reason: "建立結果格式異常，請重新整理" };
  }

  revalidatePath("/");
  revalidatePath("/plan");
  revalidatePath("/plan/new");
  return { ok: true, plan: parsed };
}

export type DeleteSchoolPlanResult =
  | { ok: true }
  | {
      ok: false;
      code: "not_logged_in" | "invalid" | "table_unavailable" | "db_error";
      reason: string;
    };

/** 刪除單筆學校考試目標（進行中或已結束皆可刪；作答紀錄保留） */
export async function deleteSchoolPlan(planId: string): Promise<DeleteSchoolPlanResult> {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    return { ok: false, code: "not_logged_in", reason: "請先登入再刪除學校考試目標" };
  }
  const targetId = typeof planId === "string" ? planId.trim() : "";
  if (!targetId) {
    return { ok: false, code: "invalid", reason: "找不到目標識別碼" };
  }

  const { data, error } = await supabase
    .from("user_plans")
    .delete()
    .eq("id", targetId)
    .eq("user_id", userData.user.id)
    .eq("kind", "school")
    .select("id")
    .maybeSingle();

  if (error) {
    if (isPlanTableMissingError(error)) {
      return { ok: false, code: "table_unavailable", reason: "考試目標資料表尚未啟用，請稍後再試" };
    }
    return { ok: false, code: "db_error", reason: "刪除學校考試失敗，請稍後再試" };
  }
  if (!data) {
    return { ok: false, code: "invalid", reason: "找不到這場學校考試，請重新整理" };
  }

  revalidatePath("/");
  revalidatePath("/plan");
  revalidatePath("/plan/new");
  return { ok: true };
}

/**
 * 考試日過後靜默將進行中的學校考試改為 status = 'archived'（不詢問）。
 * 只在 /api/me 偵測到有過期未歸檔的學校考試時呼叫一次。
 */
export async function archiveExpiredSchoolPlans(): Promise<{ ok: boolean; archivedCount: number }> {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return { ok: false, archivedCount: 0 };

  const todayIso = todayTaipeiIso();
  const { data, error } = await supabase
    .from("user_plans")
    .update({ status: "archived" })
    .eq("user_id", userData.user.id)
    .eq("kind", "school")
    .eq("status", "active")
    .lt("exam_date", todayIso)
    .select("id");

  if (error) return { ok: false, archivedCount: 0 };
  const archivedCount = data?.length ?? 0;
  if (archivedCount > 0) {
    revalidatePath("/");
    revalidatePath("/plan");
  }
  return { ok: true, archivedCount };
}

export type SyncGuestSchoolPlansResult =
  | { ok: true; importedCount: number; skippedCount: number }
  | {
      ok: false;
      code: "not_logged_in" | "table_unavailable" | "db_error";
      reason: string;
    };

/**
 * 登入時同步未登入階段存在 localStorage 的學校考試目標（A-1）：
 * - 自動歸檔已過期場次
 * - 依 (title, examDate, subjectId, chapterIds) 去重，避免重複匯入
 * - 遵守進行中最多 12 筆上限
 */
export async function syncGuestSchoolPlans(
  plans: Array<{
    title: string;
    examDate: string | null;
    scope: SchoolPlanScope;
    status: "active" | "archived";
  }>,
): Promise<SyncGuestSchoolPlansResult> {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    return { ok: false, code: "not_logged_in", reason: "尚未登入" };
  }
  if (!Array.isArray(plans) || plans.length === 0) {
    return { ok: true, importedCount: 0, skippedCount: 0 };
  }

  const userId = userData.user.id;
  const todayIso = todayTaipeiIso();

  const { data: existingRows, error: lookupError } = await supabase
    .from("user_plans")
    .select("id, title, exam_date, scope, status")
    .eq("user_id", userId)
    .eq("kind", "school");

  if (lookupError) {
    if (isPlanTableMissingError(lookupError)) {
      return { ok: false, code: "table_unavailable", reason: "考試目標資料表尚未啟用" };
    }
    return { ok: false, code: "db_error", reason: "讀取帳號學校考試失敗" };
  }

  const signature = (title: string, examDate: string, scope: SchoolPlanScope) =>
    `${title}\0${examDate}\0${scope.subjectId}\0${scope.chapterIds.join(",")}`;

  const existingSigs = new Set<string>();
  let activeCount = 0;
  for (const row of existingRows ?? []) {
    const sc = normalizeSchoolScope(row.scope);
    if (row.exam_date) existingSigs.add(signature(row.title.trim(), row.exam_date, sc));
    if (row.status === "active" && !isExamDatePast(row.exam_date, todayIso)) {
      activeCount++;
    }
  }

  const toInsert: Array<{
    user_id: string;
    kind: "school";
    title: string;
    exam_date: string;
    scope: SchoolPlanScope;
    status: "active" | "archived";
  }> = [];
  let skippedCount = 0;

  for (const raw of plans.slice(0, 30)) {
    const title = typeof raw.title === "string" ? raw.title.trim().slice(0, MAX_SCHOOL_PLAN_TITLE_LEN) : "";
    const examDate = typeof raw.examDate === "string" ? raw.examDate.trim() : "";
    const scope = normalizeSchoolScope(raw.scope);
    if (!title || !isValidIsoDate(examDate) || !scope.subjectId || scope.chapterIds.length === 0) {
      skippedCount++;
      continue;
    }

    const sig = signature(title, examDate, scope);
    if (existingSigs.has(sig)) {
      skippedCount++;
      continue;
    }

    const status =
      raw.status === "archived" || isExamDatePast(examDate, todayIso) ? "archived" : "active";
    if (status === "active") {
      if (activeCount >= MAX_ACTIVE_SCHOOL_PLANS) {
        skippedCount++;
        continue;
      }
      activeCount++;
    }

    existingSigs.add(sig);
    toInsert.push({
      user_id: userId,
      kind: "school",
      title,
      exam_date: examDate,
      scope,
      status,
    });
  }

  if (toInsert.length === 0) {
    return { ok: true, importedCount: 0, skippedCount };
  }

  const { error: insertError } = await supabase.from("user_plans").insert(toInsert);
  if (insertError) {
    if (isPlanTableMissingError(insertError)) {
      return { ok: false, code: "table_unavailable", reason: "考試目標資料表尚未啟用" };
    }
    return { ok: false, code: "db_error", reason: "同步學校考試目標失敗" };
  }

  revalidatePath("/");
  revalidatePath("/plan");
  revalidatePath("/plan/new");
  return { ok: true, importedCount: toInsert.length, skippedCount };
}
