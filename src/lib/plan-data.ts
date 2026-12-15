// 考試目標 server 端讀取層（國考＋學校考試；不改動 src/lib/data.ts 既有函式）。

import { cache } from "react";
import { todayTaipeiIso } from "@/data/exam-calendar";
import { createClient } from "./supabase-server";
import {
  isMissingTableError,
  parseSchoolPlanRow,
  parseUserPlanRow,
  partitionSchoolPlans,
  sortArchivedPlans,
  type NationalPlan,
  type RawUserPlanRow,
  type SchoolPlan,
  type UserPlan,
} from "./plans";

export interface ActivePlanResult {
  plan: UserPlan | null;
  /** 正式庫尚未套用 0018_user_plans.sql 或讀取失敗時為 true，讓畫面優雅降級不整頁壞掉 */
  unavailable: boolean;
}

export interface UserPlansResult {
  /** 目前進行中的國考目標（每人最多 1 筆） */
  national: NationalPlan | null;
  /** 已封存的國考目標（status='archived'，依考試日期新到舊排序） */
  archivedNational: NationalPlan[];
  /** 進行中的學校考試（已排除過期、依考試日期由近到遠排序） */
  activeSchool: SchoolPlan[];
  /** 已結束的學校考試（status='archived' 或考試日已過、依考試日期新到舊排序） */
  archivedSchool: SchoolPlan[];
  /** 資料庫裡 status 仍為 active、但考試日已過的學校考試 ID（由生命週期元件靜默歸檔） */
  expiredActiveSchoolIds: string[];
  readFailed?: boolean;
  unavailable: boolean;
}

export function isPlanTableMissingError(
  error: { code?: string; message?: string } | null | undefined,
): boolean {
  return isMissingTableError(error, "user_plans");
}

const EMPTY_PLANS: UserPlansResult = {
  national: null,
  archivedNational: [],
  activeSchool: [],
  archivedSchool: [],
  expiredActiveSchoolIds: [],
  unavailable: false,
};

/**
 * 單次讀取目前使用者的全部考試目標（國考進行中＋學校考試進行中／已結束）。
 * - 使用 React.cache() 確保同一請求只查一次 user_plans
 * - 純讀取不寫資料庫；過期的進行中學校考試在記憶體內先歸入 archivedSchool，
 *   再由 PlanLifecycle 靜默更新 status='archived'
 */
async function readUserPlans(): Promise<UserPlansResult> {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return { ...EMPTY_PLANS, unavailable: true, readFailed: true };

  const { data, error } = await supabase
    .from("user_plans")
    .select("id, kind, title, exam_date, scope, status, created_at, updated_at")
    .eq("user_id", userData.user.id)
    .order("updated_at", { ascending: false })
    .limit(100);

  if (error || !data) {
    return { ...EMPTY_PLANS, unavailable: true, readFailed: !isPlanTableMissingError(error) };
  }

  const rows = (data ?? []) as RawUserPlanRow[];
  let national: NationalPlan | null = null;
  const rawArchivedNational: NationalPlan[] = [];
  const rawSchools: SchoolPlan[] = [];

  for (const row of rows) {
    if (row.kind === "national") {
      const parsed = parseUserPlanRow(row);
      if (parsed.status === "active") {
        if (!national) national = parsed;
      } else {
        rawArchivedNational.push(parsed);
      }
    } else if (row.kind === "school") {
      const parsed = parseSchoolPlanRow(row);
      if (parsed) rawSchools.push(parsed);
    }
  }

  const partitioned = partitionSchoolPlans(rawSchools, todayTaipeiIso());

  return {
    national,
    archivedNational: sortArchivedPlans(rawArchivedNational),
    activeSchool: partitioned.active,
    archivedSchool: partitioned.archived,
    expiredActiveSchoolIds: partitioned.expiredActiveIds,
    unavailable: false,
  };
}

export const getUserPlans = cache(async (): Promise<UserPlansResult> => {
  try {
    return await readUserPlans();
  } catch {
    return { ...EMPTY_PLANS, unavailable: true, readFailed: true };
  }
});

/**
 * 讀取目前使用者進行中（未封存）的國考目標（每人最多 1 筆）。
 * 共用 getUserPlans() 的 React.cache()，同一請求不重複查詢。
 */
export const getActiveNationalPlan = cache(async (): Promise<ActivePlanResult> => {
  const all = await getUserPlans();
  return { plan: all.national, unavailable: all.unavailable };
});
