// 國考目標 server 端讀取層（不改動 src/lib/data.ts 既有函式）。

import { cache } from "react";
import { createClient } from "./supabase-server";
import { parseUserPlanRow, type UserPlan } from "./plans";

export interface ActivePlanResult {
  plan: UserPlan | null;
  /** 正式庫尚未套用 0018_user_plans.sql 或讀取失敗時為 true，讓畫面優雅降級不整頁壞掉 */
  unavailable: boolean;
}

export function isPlanTableMissingError(
  error: { code?: string; message?: string } | null | undefined,
): boolean {
  if (!error) return false;
  if (error.code === "42P01" || error.code === "PGRST205") return true;
  const msg = (error.message ?? "").toLowerCase();
  return msg.includes("user_plans") && (msg.includes("does not exist") || msg.includes("could not find"));
}

/**
 * 讀取目前使用者進行中（未封存）的國考目標（每人最多 1 筆）。
 * 使用 React.cache() 確保同一請求只查一次 user_plans。
 */
export const getActiveNationalPlan = cache(async (): Promise<ActivePlanResult> => {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return { plan: null, unavailable: false };

  const { data, error } = await supabase
    .from("user_plans")
    .select("id, kind, title, exam_date, scope, status, created_at, updated_at")
    .eq("user_id", userData.user.id)
    .eq("kind", "national")
    .eq("status", "active")
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    return { plan: null, unavailable: true };
  }
  if (!data) return { plan: null, unavailable: false };
  return { plan: parseUserPlanRow(data), unavailable: false };
});
