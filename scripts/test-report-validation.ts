/**
 * 18c #12／#13 驗證腳本：回報字數 Unicode 計數與 24 小時限額文案
 *
 * 執行：node --experimental-strip-types scripts/test-report-validation.ts
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import * as nodeModule from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import type * as ReportFieldsMod from "../src/lib/report-fields";

const SRC_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../src");

type RegisterHooksFn = (hooks: {
  resolve: (
    specifier: string,
    context: { parentURL?: string },
    nextResolve: (specifier: string, context: { parentURL?: string }) => unknown,
  ) => unknown;
}) => void;

(nodeModule as unknown as { registerHooks: RegisterHooksFn }).registerHooks({
  resolve(specifier, context, nextResolve) {
    const tryResolve = (base: string) => {
      for (const candidate of [base, `${base}.ts`, `${base}.tsx`, path.join(base, "index.ts")]) {
        if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
          return { url: pathToFileURL(candidate).href, shortCircuit: true };
        }
      }
      return null;
    };
    if (specifier.startsWith("@/")) {
      const hit = tryResolve(path.join(SRC_DIR, specifier.slice(2)));
      if (hit) return hit;
    }
    if (
      (specifier.startsWith("./") || specifier.startsWith("../")) &&
      !path.extname(specifier) &&
      context.parentURL?.startsWith("file://")
    ) {
      const hit = tryResolve(path.resolve(path.dirname(fileURLToPath(context.parentURL)), specifier));
      if (hit) return hit;
    }
    return nextResolve(specifier, context);
  },
});

const {
  guestReportUrl,
  computeEarliestReportRetryAt,
  countUnicodeChars,
  ADMIN_SETTABLE_REPORT_STATUSES,
  formatReportRateLimitMessage,
  REPORT_MESSAGE_MAX,
  REPORT_MESSAGE_MIN,
  REPORT_STATUS_LABELS,
  sliceUnicodeChars,
} = (await import("../src/lib/report-fields")) as typeof ReportFieldsMod;

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed += 1;
  console.log(`  ✓ ${name}`);
}

console.log("=== 1. 18c #12：回報字數以 Unicode 碼點計數（與 PostgreSQL char_length 一致） ===");

test("「圖錯了🙏」計為 4 個字，低於 5 字門檻（UTF-16 length 為 5）", () => {
  const sample = "圖錯了🙏";
  assert.equal(sample.length, 5);
  assert.equal(countUnicodeChars(sample), 4);
  assert.ok(countUnicodeChars(sample) < REPORT_MESSAGE_MIN);
});

test("罕用漢字（代理對）與表情符號計數與截斷不切斷代理對", () => {
  const rare = "𠮷".repeat(REPORT_MESSAGE_MAX + 5);
  assert.equal(countUnicodeChars(rare), REPORT_MESSAGE_MAX + 5);
  const sliced = sliceUnicodeChars(rare, REPORT_MESSAGE_MAX);
  assert.equal(countUnicodeChars(sliced), REPORT_MESSAGE_MAX);
  assert.equal(sliced, "𠮷".repeat(REPORT_MESSAGE_MAX));
});

console.log("\n=== 2. 18c #13：24 小時回報限額文案與最早可再回報時間推算 ===");

test("未提供最早解鎖時間時顯示「最近 24 小時的回報已達上限」不含「明天」", () => {
  const msg = formatReportRateLimitMessage();
  assert.ok(msg.includes("最近 24 小時的回報已達上限"));
  assert.ok(!msg.includes("明天"));
  assert.ok(!msg.includes("HH:MM"));
});

test("提供最近 24 小時 20 筆回報時間時，精準推算第 20 新那筆滿 24 小時的本地 HH:MM", () => {
  const now = new Date(2026, 11, 8, 23, 30, 0).getTime(); // 本地 23:30
  const oldestInWindow = new Date(2026, 11, 8, 9, 15, 0);
  const list: string[] = [
    new Date(now - 30 * 60 * 60 * 1000).toISOString(),
    oldestInWindow.toISOString(),
  ];
  for (let i = 1; i < 20; i++) {
    list.push(new Date(oldestInWindow.getTime() + i * 10 * 60 * 1000).toISOString());
  }
  const retryAt = computeEarliestReportRetryAt(list, now);
  assert.ok(retryAt instanceof Date);
  assert.equal(retryAt.getTime(), oldestInWindow.getTime() + 24 * 60 * 60 * 1000);
  const msg = formatReportRateLimitMessage(retryAt);
  assert.ok(msg.includes("最近 24 小時的回報已達上限"));
  assert.ok(msg.includes("約 09:15 後可再回報"));
});

test("不足 20 筆在最近 24 小時內時回傳 null", () => {
  const now = Date.now();
  const list = Array.from({ length: 19 }, (_, i) => new Date(now - i * 1000).toISOString());
  assert.equal(computeEarliestReportRetryAt(list, now), null);
});

console.log("\n=== 3. 21d：撤回回報狀態 ===");

test("「已撤回」是正式狀態，管理端不能手動設成已撤回", () => {
  assert.equal(REPORT_STATUS_LABELS.withdrawn, "已撤回");
  assert.ok(!ADMIN_SETTABLE_REPORT_STATUSES.includes("withdrawn"));
  assert.deepEqual([...ADMIN_SETTABLE_REPORT_STATUSES], ["new", "resolved", "wontfix"]);
});

test("外部回報只預填公開題號、表格或文章位置", () => {
  const target = (...args: Parameters<typeof guestReportUrl>) => {
    const url = new URL(guestReportUrl(...args));
    assert.equal(url.origin, "https://docs.google.com");
    assert.deepEqual([...url.searchParams.keys()], ["usp", "entry.245569202"]);
    return url.searchParams.get("entry.245569202");
  };
  const site = "https://quiz.rnhighpass.com";
  assert.equal(target("106-2_makeup_BM_034"), `106-2_makeup_BM_034 ${site}/exams/106-2m/BM`);
  assert.equal(target(undefined, "tbl_a"), `tbl_a ${site}/tables/tbl_a`);
  assert.equal(target(undefined, undefined, "/learn/heart#s1"), `${site}/learn/heart#s1`);
  assert.equal(target("private", "tbl_a?note=private", "/learn/heart?q=private"), `${site}/report`);
});

console.log(`\n全部通過：${passed} 項回報測試`);
