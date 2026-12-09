// 批次 23 單元測試：站長統計的純計算（每週彙總、預估 3,000 人容量、比例、分頁參數）
// 執行方式：node --experimental-strip-types scripts/test-admin-stats.ts

import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import type * as AdminStatsMod from "../src/lib/admin-stats";
import type { CapacityRow, PlanStats, SignupDay } from "../src/lib/admin-stats";

// admin-stats.ts 沒有任何 import，直接用檔案網址載入即可（node 的 strip-types 要求副檔名，tsc 不接受，所以走動態匯入）
const here = path.dirname(fileURLToPath(import.meta.url));
const {
  DB_LIMIT_BYTES,
  DB_WARN_BYTES,
  MB,
  answeredRatio,
  countdownBars,
  estimateCapacity,
  formatBytes,
  parseAdminTab,
  pct,
  weekStart,
  weeklySignupPoints,
} = (await import(pathToFileURL(path.resolve(here, "../src/lib/admin-stats.ts")).href)) as typeof AdminStatsMod;

// ---- 分頁參數 ----
assert.equal(parseAdminTab(undefined), "overview");
assert.equal(parseAdminTab("system"), "system");
assert.equal(parseAdminTab("bogus"), "overview");
assert.equal(parseAdminTab(["usage"]), "overview");

// ---- 週一為一週開頭（2026-12-07 是週一）----
assert.equal(weekStart("2026-12-07"), "2026-12-07");
assert.equal(weekStart("2026-12-09"), "2026-12-07");
assert.equal(weekStart("2026-12-13"), "2026-12-07"); // 週日歸上一個週一
assert.equal(weekStart("2026-12-14"), "2026-12-14");
assert.equal(weekStart("2027-01-01"), "2026-12-28"); // 跨年

// ---- 每週彙總 ----
const days: SignupDay[] = [
  { day: "2026-12-05", signups: 2, signups_answered: 1 }, // 週六，屬 11/30 那週
  { day: "2026-12-06", signups: 3, signups_answered: 3 }, // 週日，同一週
  { day: "2026-12-07", signups: 4, signups_answered: 2 },
  { day: "2026-12-09", signups: 6, signups_answered: 1 },
];
assert.deepEqual(weeklySignupPoints(days), [
  { label: "11/30", signups: 5, answered: 4 },
  { label: "12/7", signups: 10, answered: 3 },
]);
assert.deepEqual(weeklySignupPoints([]), []);

// ---- 註冊後有作答的比例 ----
assert.deepEqual(answeredRatio(days), { signups: 15, answered: 7, pct: 47 });
assert.equal(answeredRatio([]).pct, null);
assert.equal(pct(1, 3), 33);
assert.equal(pct(0, 0), null);

// ---- 容量預估 ----
function rows(over: Partial<Record<CapacityRow["kind"], Partial<CapacityRow>>> = {}): CapacityRow[] {
  const base: CapacityRow[] = [
    { kind: "database", name: "postgres", bytes: 200 * MB, est_rows: 0, user_data: false },
    { kind: "auth_users", name: "auth.users", bytes: 1 * MB, est_rows: 100, user_data: true },
    { kind: "public_user_data", name: "u", bytes: 9 * MB, est_rows: 0, user_data: true },
    { kind: "public_content", name: "c", bytes: 150 * MB, est_rows: 0, user_data: false },
  ];
  return base.map((r) => ({ ...r, ...(over[r.kind] ?? {}) }));
}
// 使用者相關 10 MB ÷ 100 人 = 0.1 MB／人；× 3,000 = 300 MB；＋內容 150 MB ＋ 系統 (200−10−150 = 40) MB = 490 MB
let est = estimateCapacity(rows())!;
assert.equal(est.userBytes, 10 * MB);
assert.equal(est.systemBytes, 40 * MB);
assert.equal(est.projectedBytes, 490 * MB);
assert.equal(est.level, "warn"); // 350 ≤ 490 < 500
// 超過 500 MB
est = estimateCapacity(rows({ public_user_data: { bytes: 20 * MB } }))!;
assert.equal(est.level, "over");
// 預估低於 350 MB
// 使用者 10 MB → 300 MB；內容 10 MB；系統 40−10−10 = 20 MB；合計 330 MB
est = estimateCapacity(rows({ public_content: { bytes: 10 * MB }, database: { bytes: 40 * MB } }))!;
assert.equal(est.projectedBytes, 330 * MB);
assert.equal(est.level, "ok");
assert.ok(est.projectedBytes! < DB_WARN_BYTES);
// 沒有註冊人數：不能除以 0，退回用目前大小判斷
est = estimateCapacity(rows({ auth_users: { est_rows: 0 } }))!;
assert.equal(est.perUserBytes, null);
assert.equal(est.projectedBytes, null);
assert.equal(est.level, "ok");
// 資料不齊（函式沒回某一列）：回 null，畫面顯示「沒有資料」
assert.equal(estimateCapacity(rows().slice(0, 3)), null);
// 系統其他不會是負數（內容＋使用者大於資料庫總大小時，例如估計列數不準）
est = estimateCapacity(rows({ database: { bytes: 100 * MB } }))!;
assert.equal(est.systemBytes, 0);
assert.ok(DB_LIMIT_BYTES > DB_WARN_BYTES);

// ---- 大小文字 ----
assert.equal(formatBytes(512), "512 B");
assert.equal(formatBytes(2048), "2 KB");
assert.equal(formatBytes(5 * MB), "5.0 MB");
assert.equal(formatBytes(248 * MB), "248 MB");
assert.equal(formatBytes(1536 * MB), "1.50 GB");

// ---- 倒數長條 ----
const plan: PlanStats = {
  national_users: 10, school_users: 0, school_plans: 0, both_users: 0,
  national_le30: 1, national_31_90: 2, national_gt90: 3, national_expired: 4, national_no_date: 0, archived_plans: 0,
};
const bars = countdownBars(plan);
assert.equal(bars.length, 5);
assert.equal(bars.find((b) => b.label === "已過期仍進行中")?.tone, "warn");
assert.equal(bars.reduce((s, b) => s + b.value, 0), 10);

console.log("test-admin-stats: all passed");
