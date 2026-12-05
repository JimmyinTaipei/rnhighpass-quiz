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
