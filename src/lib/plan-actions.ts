"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "./supabase-server";
import { isPlanTableMissingError } from "./plan-data";
import {
  DEFAULT_NATIONAL_PLAN_TITLE,
  isValidIsoDate,
  normalizeNationalScope,
  parseUserPlanRow,
  type NationalPlanScope,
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
