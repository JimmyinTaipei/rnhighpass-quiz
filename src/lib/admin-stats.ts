// 站長統計（/admin/analytics）的型別與純計算。資料來自 migration 0012／0016／0025 的 admin_* RPC，
// 全部是彙總數字，沒有任何使用者身分。不碰資料庫，方便 scripts/test-admin-stats.ts 直接測。

export const ADMIN_TABS = ["overview", "usage", "plans", "content", "system"] as const;
export type AdminTab = (typeof ADMIN_TABS)[number];

export const ADMIN_TAB_LABELS: Record<AdminTab, string> = {
  overview: "總覽",
  usage: "使用",
  plans: "目標",
  content: "內容",
  system: "系統",
};

export function parseAdminTab(raw: unknown): AdminTab {
  return typeof raw === "string" && (ADMIN_TABS as readonly string[]).includes(raw) ? (raw as AdminTab) : "overview";
}

// ===== RPC 回傳型別（migration 0025） =====

export interface PlanStats {
  national_users: number;
  school_users: number;
  school_plans: number;
  both_users: number;
  national_le30: number;
  national_31_90: number;
  national_gt90: number;
  national_expired: number;
  national_no_date: number;
  archived_plans: number;
}
export interface PlanExamDate {
  exam_date: string;
  users: number;
}
export interface SignupDay {
  day: string;
  signups: number;
  signups_answered: number;
}
export interface RetentionMonth {
  month: string;
  registered: number;
  answered: number;
  returned_7d: number;
  returned_28d: number;
}
export interface InactivityBucket {
  bucket: string;
  users: number;
}
export interface ReportStats {
  new_count: number;
  resolved_count: number;
  wontfix_count: number;
  withdrawn_count: number;
  oldest_pending_days: number | null;
  avg_handle_days: number | null;
  median_handle_days: number | null;
}
export interface PendingCategory {
  category: string;
  pending: number;
}
export type CapacityKind = "database" | "auth_users" | "public_user_data" | "public_content" | "table";
export interface CapacityRow {
  kind: CapacityKind;
  name: string;
  bytes: number;
  est_rows: number;
  user_data: boolean;
}

// ===== 註冊圖：每日／每週 =====

export interface SignupPoint {
  label: string;
  signups: number;
  answered: number;
}

/** "2026-12-08" → "12/8" */
export function shortDate(day: string): string {
  const [, m, d] = day.split("-");
  return `${Number(m)}/${Number(d)}`;
}

/** 這個日期（YYYY-MM-DD）所在那週的週一（週一開頭；用 UTC 算，不受執行環境時區影響） */
export function weekStart(day: string): string {
  const [y, m, d] = day.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d));
  const dow = (t.getUTCDay() + 6) % 7; // 週一 = 0
  t.setUTCDate(t.getUTCDate() - dow);
  return t.toISOString().slice(0, 10);
}

export function dailySignupPoints(days: SignupDay[]): SignupPoint[] {
  return days.map((d) => ({ label: shortDate(d.day), signups: d.signups, answered: d.signups_answered }));
}

/** 每週合計；第一週與最後一週可能不滿 7 天，照實加總。標籤是該週週一的日期 */
export function weeklySignupPoints(days: SignupDay[]): SignupPoint[] {
  const weeks = new Map<string, SignupPoint>();
  for (const d of days) {
    const key = weekStart(d.day);
    const w = weeks.get(key) ?? { label: shortDate(key), signups: 0, answered: 0 };
    w.signups += d.signups;
    w.answered += d.signups_answered;
    weeks.set(key, w);
  }
  return [...weeks.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([, w]) => w);
}

/** 註冊後有作答的比例（0–100 整數）；沒有註冊時回 null */
export function answeredRatio(days: SignupDay[]): { signups: number; answered: number; pct: number | null } {
  const signups = days.reduce((s, d) => s + d.signups, 0);
  const answered = days.reduce((s, d) => s + d.signups_answered, 0);
  return { signups, answered, pct: signups > 0 ? Math.round((100 * answered) / signups) : null };
}

/** 留存比例（分母是「有作答過」的人，不是註冊人數）；沒有人時回 null */
export function pct(part: number, whole: number): number | null {
  return whole > 0 ? Math.round((100 * part) / whole) : null;
}

// ===== 最後活躍距今 =====

/** 4.5 年以上沒使用的桶（日後清理對象），名稱要和 0025 的 admin_inactivity_buckets 一致 */
export const CLEANUP_BUCKET = "4.5 年以上";

/**
 * 「從沒用過」桶不畫：Google 登入一定有最後登入時間，那一桶幾乎永遠是 0。
 * 改用 admin_login_only_users()（0026）的「只登入、沒作答也沒開過知識頁」人數。
 */
export const NEVER_USED_BUCKET = "從沒用過";

// ===== 容量 =====

export const MB = 1024 * 1024;
/** Supabase 免費方案資料庫上限；超過變唯讀（docs/specs/capacity-tiers.md） */
export const DB_LIMIT_BYTES = 500 * MB;
/** 警示線：離上限留 150 MB，因為額度以日平均計算（capacity-tiers.md 第三節） */
export const DB_WARN_BYTES = 350 * MB;
/** 預估用的目標人數（launch-plan：使用者規模 3,000） */
export const TARGET_USERS = 3000;

export function formatBytes(bytes: number): string {
  if (bytes >= 1024 * MB) return `${(bytes / (1024 * MB)).toFixed(2)} GB`;
  if (bytes >= MB) return `${(bytes / MB).toFixed(bytes >= 100 * MB ? 0 : 1)} MB`;
  if (bytes >= 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${bytes} B`;
}

export interface CapacityEstimate {
  databaseBytes: number;
  registeredUsers: number;
  /** 使用者相關（auth.users + public 裡有 user_id 的表） */
  userBytes: number;
  /** 題庫、知識庫等內容表，不隨人數成長 */
  contentBytes: number;
  /** 資料庫總大小扣掉上面兩項：系統表、索引以外的雜項，視為固定 */
  systemBytes: number;
  /** 每位註冊使用者平均佔多少；沒有註冊人數時為 null */
  perUserBytes: number | null;
  targetUsers: number;
  projectedBytes: number | null;
  level: "ok" | "warn" | "over";
}

/**
 * 換算 3,000 人的資料庫大小：使用者相關表的總大小 ÷ 註冊人數 × 3,000 ＋ 內容表 ＋ 系統其他。
 * level 看「預估值」：≥ 500 MB 為 over、≥ 350 MB 為 warn（顯示「考慮升級 Pro」）。
 */
export function estimateCapacity(rows: CapacityRow[], target = TARGET_USERS): CapacityEstimate | null {
  const get = (kind: CapacityKind) => rows.find((r) => r.kind === kind);
  const db = get("database");
  const auth = get("auth_users");
  const userData = get("public_user_data");
  const content = get("public_content");
  if (!db || !auth || !userData || !content) return null;
  const registered = auth.est_rows;
  const userBytes = auth.bytes + userData.bytes;
  const contentBytes = content.bytes;
  const systemBytes = Math.max(0, db.bytes - userBytes - contentBytes);
  const perUserBytes = registered > 0 ? userBytes / registered : null;
  const projectedBytes = perUserBytes == null ? null : Math.round(perUserBytes * target + contentBytes + systemBytes);
  const basis = projectedBytes ?? db.bytes;
  return {
    databaseBytes: db.bytes,
    registeredUsers: registered,
    userBytes,
    contentBytes,
    systemBytes,
    perUserBytes,
    targetUsers: target,
    projectedBytes,
    level: basis >= DB_LIMIT_BYTES ? "over" : basis >= DB_WARN_BYTES ? "warn" : "ok",
  };
}

// ===== 目標倒數 =====

export function countdownBars(p: PlanStats): { label: string; value: number; tone: "normal" | "warn" }[] {
  return [
    { label: "30 天內", value: p.national_le30, tone: "normal" },
    { label: "31–90 天", value: p.national_31_90, tone: "normal" },
    { label: "90 天以上", value: p.national_gt90, tone: "normal" },
    { label: "已過期仍進行中", value: p.national_expired, tone: "warn" },
    { label: "未設日期", value: p.national_no_date, tone: "normal" },
  ];
}
