// 全域題目範圍（規格 D 第五節）：純函式與常數，server／client 共用。
// 儲存走 prefs:v1（localStorage）加上同步 cookie（GLOBAL_SCOPE_COOKIE），不進資料庫。

import { searchMeta } from "@/lib/local-search/meta";
import {
  isFiltering,
  isValidSittingKey,
  parseSittingFilter,
  sittingLabel,
  type SittingFilter,
} from "@/lib/sitting-filter";

/** 與 prefs:v1.scope 同步的 cookie 名稱，讓 server component 讀得到預設範圍 */
export const GLOBAL_SCOPE_COOKIE = "qscope";

/** 全題庫所有已知梯次（舊到新） */
export const ALL_SITTINGS: readonly string[] = searchMeta.sittings;

export type ScopePreset = "all" | "3y" | "5y" | "10y" | "custom";

export type ScopeSource = "url" | "global" | "all";

export interface ResolvedSittingFilter {
  filter: SittingFilter;
  source: ScopeSource;
  /** 使用者設定的全域範圍（null＝全部） */
  globalScope: SittingFilter | null;
}

/** 正規化起訖梯次；無效或皆為空回 null（＝全部） */
export function normalizeScope(raw: unknown): SittingFilter | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  let from = typeof obj.from === "string" && isValidSittingKey(obj.from) ? obj.from : null;
  let to = typeof obj.to === "string" && isValidSittingKey(obj.to) ? obj.to : null;
  if (!from && !to) return null;
  if (from && to && from > to) [from, to] = [to, from];
  return { from, to };
}

/** 序列化進 cookie：「111-1..115-3」（null 回空字串代表清除） */
export function serializeScopeCookie(scope: SittingFilter | null): string {
  if (!scope || !isFiltering(scope)) return "";
  return `${scope.from ?? ""}..${scope.to ?? ""}`;
}

/** 解析 cookie 字串；損毀或空白回 null（退回全部，不讓頁面壞掉） */
export function parseScopeCookie(raw: string | undefined): SittingFilter | null {
  if (!raw) return null;
  const parts = raw.split("..");
  if (parts.length !== 2) return null;
  const [rawFrom, rawTo] = parts;
  let from = rawFrom && isValidSittingKey(rawFrom) ? rawFrom : null;
  let to = rawTo && isValidSittingKey(rawTo) ? rawTo : null;
  if (!from && !to) return null;
  if (from && to && from > to) [from, to] = [to, from];
  return { from, to };
}

/**
 * 計算「最近 N 年」的固定起訖梯次。
 * 以目前最新梯次的民國年往回推 N 年（含當年，例：最新 115-3、最近 5 年 → 111-1 至 115-3）。
 */
export function recentYearsRange(
  sittings: readonly string[],
  years: number,
): { from: string; to: string } | null {
  if (sittings.length === 0) return null;
  const latest = sittings[sittings.length - 1];
  const latestYear = Number(latest.slice(0, 3));
  if (!Number.isFinite(latestYear)) return null;
  const startYear = latestYear - years + 1;
  const minKey = `${String(startYear).padStart(3, "0")}-1`;
  const from = sittings.find((s) => s >= minKey) ?? sittings[0];
  return { from, to: latest };
}

/** 判斷目前儲存的範圍對應哪一個預設選項 */
export function detectScopePreset(
  scope: SittingFilter | null,
  sittings: readonly string[] = ALL_SITTINGS,
): ScopePreset {
  if (!scope || !isFiltering(scope)) return "all";
  for (const [preset, years] of [
    ["3y", 3],
    ["5y", 5],
    ["10y", 10],
  ] as const) {
    const r = recentYearsRange(sittings, years);
    if (r && scope.from === r.from && scope.to === r.to) return preset;
  }
  return "custom";
}

/** 優先順序：網址 from、to ＞ 全域範圍 ＞ 全部 */
export function resolveSittingFilter(
  sp: Record<string, string | string[] | undefined>,
  globalScope: SittingFilter | null,
): ResolvedSittingFilter {
  const urlFilter = parseSittingFilter(sp);
  if (isFiltering(urlFilter)) {
    return { filter: urlFilter, source: "url", globalScope };
  }
  if (globalScope && isFiltering(globalScope)) {
    return { filter: globalScope, source: "global", globalScope };
  }
  return { filter: { from: null, to: null }, source: "all", globalScope };
}

/** 判斷有效範圍是否比這組梯次的頭尾更窄 */
export function isScopeNarrowerThan(filter: SittingFilter, sittings: readonly string[]): boolean {
  if (!isFiltering(filter) || sittings.length === 0) return false;
  const first = sittings[0];
  const last = sittings[sittings.length - 1];
  return Boolean((filter.from && filter.from > first) || (filter.to && filter.to < last));
}

/** 人類可讀的範圍文字：「111-1 至 115-3」或「全部歷年」 */
export function scopeRangeLabel(
  scope: SittingFilter | null,
  sittings: readonly string[] = ALL_SITTINGS,
): string {
  if (!scope || !isFiltering(scope)) return "全部歷年";
  const from = scope.from ?? sittings[0] ?? "";
  const to = scope.to ?? sittings[sittings.length - 1] ?? "";
  if (!from && !to) return "全部歷年";
  if (from === to) return sittingLabel(from);
  return `${sittingLabel(from)} 至 ${sittingLabel(to)}`;
}

/** 範圍內包含幾梯次 */
export function countSittingsInScope(
  scope: SittingFilter | null,
  sittings: readonly string[] = ALL_SITTINGS,
): number {
  if (!scope || !isFiltering(scope)) return sittings.length;
  return sittings.filter((k) => (!scope.from || k >= scope.from) && (!scope.to || k <= scope.to)).length;
}
