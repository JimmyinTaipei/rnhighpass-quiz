/**
 * UT-1（D1 模擬考、D4 模擬考詳解、選卷與續考七項改善）測試：
 *   1. D1 畫面字母換算（單選、多正解 "B or D"、更正題 "A(原為C)"、送分、未打亂掃描圖）
 *   2. D4 詳解頁網址對應（正式梯次與補考梯次皆連到同梯次同科 /exams/<sitting>/<group>）
 *   3. 續考倒數不重置（startedAt 不變，remainingMs 隨時間遞減）
 *   4. listInProgressSessions：僅列目前範圍內未交卷且未逾時的模擬考，跨帳號／考場站隔離
 *
 * 執行：node --experimental-strip-types scripts/test-mock-exam-ut1.ts
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import module from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import type * as QuizUtilsMod from "../src/lib/quiz-utils";
import type * as SessionMod from "../src/lib/mock-exam/session";
import type * as LabelsMod from "../src/lib/mock-exam/labels";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function tryResolveTs(basePath: string): string | null {
  for (const candidate of [basePath, `${basePath}.ts`, `${basePath}.tsx`, path.join(basePath, "index.ts")]) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return candidate;
  }
  return null;
}

interface ResolveHookContext {
  parentURL?: string;
}
type NextResolve = (specifier: string, context: ResolveHookContext) => unknown;
interface ModuleWithRegisterHooks {
  registerHooks: (hooks: {
    resolve: (specifier: string, context: ResolveHookContext, nextResolve: NextResolve) => unknown;
  }) => void;
}

(module as unknown as ModuleWithRegisterHooks).registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("@/")) {
      const resolved = tryResolveTs(path.join(ROOT, "src", specifier.slice(2)));
      if (resolved) return { url: pathToFileURL(resolved).href, shortCircuit: true };
    }
    if ((specifier.startsWith("./") || specifier.startsWith("../")) && context.parentURL?.startsWith("file:")) {
      const parentDir = path.dirname(fileURLToPath(context.parentURL));
      const resolved = tryResolveTs(path.resolve(parentDir, specifier));
      if (resolved) return { url: pathToFileURL(resolved).href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});

const {
  formatDisplayCorrectAnswer,
  isOptionOrderShuffled,
  toDisplayOptionLetter,
} = (await import("../src/lib/quiz-utils")) as typeof QuizUtilsMod;
const {
  listInProgressSessions,
  loadSession,
  remainingMs,
  saveSession,
} = (await import("../src/lib/mock-exam/session")) as typeof SessionMod;
const { EXAM_DURATION_MS, isMockGroupId, parsePaperSlug } = (await import("../src/lib/mock-exam/labels")) as typeof LabelsMod;

class MemoryStorage {
  private map = new Map<string, string>();
  get length(): number {
    return this.map.size;
  }
  key(index: number): string | null {
    return [...this.map.keys()][index] ?? null;
  }
  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
  removeItem(key: string): void {
    this.map.delete(key);
  }
}

let passed = 0;
async function test(name: string, fn: () => void | Promise<void>) {
  await fn();
  passed += 1;
  console.log(`  ✓ ${name}`);
}

async function main() {
  console.log("UT-1（D1 模擬考、D4 詳解與選卷／續考）測試");

  await test("D1 單一正解與選答換算：畫面 B 對應原卷 C 時，題號格與展開皆維持 B 並保留原卷 C", () => {
    // 畫面位置：A=D, B=C, C=A, D=B
    const order = ["D", "C", "A", "B"] as const;
    assert.equal(isOptionOrderShuffled(order), true);
    assert.equal(toDisplayOptionLetter("C", order), "B");
    assert.equal(toDisplayOptionLetter("D", order), "A");

    const info = formatDisplayCorrectAnswer("C", order);
    assert.equal(info.display, "B");
    assert.equal(info.original, "C");
    assert.equal(info.isShuffled, true);
  });

  await test("D1 多個可接受答案、更正題、送分題與未打亂掃描圖皆正確換算", () => {
    const order = ["D", "C", "A", "B"] as const;
    // B -> D, D -> A，依 A-D 排序成 "A/D"
    const multi = formatDisplayCorrectAnswer("B or D", order);
    assert.equal(multi.display, "A/D");
    assert.equal(multi.original, "B/D");

    const corr = formatDisplayCorrectAnswer("A(原為C)", order);
    assert.equal(corr.display, "C");
    assert.equal(corr.original, "A");

    const bonus = formatDisplayCorrectAnswer("送分", order);
    assert.equal(bonus.display, "送分");
    assert.equal(bonus.isBonus, true);

    const unshuffled = formatDisplayCorrectAnswer("C", ["A", "B", "C", "D"]);
    assert.equal(unshuffled.display, "C");
    assert.equal(unshuffled.isShuffled, false);
  });

  await test("D4 模擬考詳解連結：正式梯次與補考梯次皆正確對應 /exams/<sitting>/<group>", () => {
    const toBrowse = (slug: string, group: string) => {
      const parsed = parsePaperSlug(slug);
      if (!parsed || !isMockGroupId(group)) return null;
      const sittingKey = parsed.isMakeup ? `${parsed.sitting}m` : parsed.sitting;
      return `/exams/${encodeURIComponent(sittingKey)}/${group}`;
    };
    assert.equal(toBrowse("115-3", "BM"), "/exams/115-3/BM");
    assert.equal(toBrowse("115-2", "MS"), "/exams/115-2/MS");
    assert.equal(toBrowse("106-2-makeup", "OP"), "/exams/106-2m/OP");
  });

  await test("續考倒數不重置且沿用 session.orders", () => {
    const store = new MemoryStorage();
    const q1 = {
      id: "115-3_BM_001",
      question_no: 1,
      stem: "題幹",
      option_a: "A",
      option_b: "B",
      option_c: "C",
      option_d: "D",
      answer: "C",
      images: [] as string[],
    };
    const startedAt = 1_790_000_000_000;
    const saved = {
      version: 1 as const,
      startedAt,
      finishedAt: null,
      orders: { [q1.id]: ["D", "C", "A", "B"] as ("A" | "B" | "C" | "D")[] },
      answers: { [q1.id]: "C" as const },
      marks: { [q1.id]: "triangle" as const },
      index: 0,
      zoom: 100,
    };
    saveSession("115-3", "BM", saved, "user-a", store);

    const t1 = startedAt + 10 * 60_000; // 經過 10 分鐘
    const reloaded = loadSession("115-3", "BM", [q1], "user-a", store);
    assert.ok(reloaded);
    assert.equal(reloaded.startedAt, startedAt);
    assert.deepEqual(reloaded.orders[q1.id], ["D", "C", "A", "B"]);
    assert.equal(remainingMs(reloaded, t1), EXAM_DURATION_MS - 10 * 60_000);

    const t2 = startedAt + 25 * 60_000; // 離開 15 分鐘回來
    assert.equal(remainingMs(reloaded, t2), EXAM_DURATION_MS - 25 * 60_000);
  });

  await test("選卷頁 listInProgressSessions：只列本範圍進行中模擬考，排除已交卷、逾時與他帳號", () => {
    const store = new MemoryStorage();
    const now = 1_790_000_600_000;
    const activeA = {
      version: 1 as const,
      startedAt: now - 12 * 60_000,
      finishedAt: null,
      orders: { q1: ["A", "B", "C", "D"] as ("A" | "B" | "C" | "D")[], q2: ["B", "A", "C", "D"] as ("A" | "B" | "C" | "D")[] },
      answers: { q1: "A" as const },
      marks: {},
      index: 1,
      zoom: 100,
    };
    const finishedA = { ...activeA, finishedAt: now - 60_000 };
    const expiredA = { ...activeA, startedAt: now - EXAM_DURATION_MS - 1000 };
    const activeB = { ...activeA, startedAt: now - 5 * 60_000 };
    const activeStandalone = { ...activeA, startedAt: now - 3 * 60_000 };

    saveSession("115-3", "BM", activeA, "user-a", store);
    saveSession("115-3", "FA", finishedA, "user-a", store);
    saveSession("115-2", "MS", expiredA, "user-a", store);
    saveSession("115-3", "OP", activeB, "user-b", store);
    saveSession("115-3", "PC", activeStandalone, undefined, store);

    const listA = listInProgressSessions("user-a", now, store);
    assert.equal(listA.length, 1);
    assert.equal(listA[0].paperSlug, "115-3");
    assert.equal(listA[0].groupId, "BM");
    assert.equal(listA[0].answeredCount, 1);
    assert.equal(listA[0].totalCount, 2);

    const listStandalone = listInProgressSessions(undefined, now, store);
    assert.equal(listStandalone.length, 1);
    assert.equal(listStandalone[0].groupId, "PC");
  });

  console.log(`\n全部通過：${passed} 項`);
}

void main();
