/**
 * S-2（含審後修正）驗證腳本：
 *   1. answer-outbox.ts：
 *      - 分帳號 key（answers:outbox:v1:<userId>）、共用電腦換帳號隔離、清舊無 id key
 *      - 加入、同題覆蓋、2,000 筆上限、分批補送、成功清除、失敗保留、髒資料防護
 *      - tries 累計超過 5 次丟棄、超過 30 天丟棄；not_logged_in 與網路例外不算次數
 *      - 同題較新送出成功時清除 outbox 舊答案，防止舊答案覆蓋新答案
 *   2. answer-grading.ts：knownPapers 過濾不存在考卷不讀檔、超過 1,000 筆 / 60 份考卷回錯、無跨請求共用 Promise
 *   3. quiz-utils.ts：isValidQuestionAnswer（管理員編輯答案驗證）與送分判斷統一
 *   4. mock-exam/session.ts：濾掉非本卷 answers/marks 鍵、zoom 夾在 70–200、storage key 含 userId/guest
 *
 * 執行：node --experimental-strip-types scripts/test-answer-outbox.ts
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import module from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import type * as OutboxMod from "../src/lib/answer-outbox";
import type * as GradingMod from "../src/lib/answer-grading";
import type * as QuizUtilsMod from "../src/lib/quiz-utils";
import type * as SessionMod from "../src/lib/mock-exam/session";
import type { MockQuestion } from "../src/lib/mock-exam/data";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CONTENT_DIR = path.join(ROOT, "public", "content-data");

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

function createMemoryStorage() {
  const data = new Map<string, string>();
  return {
    data,
    getItem(key: string) {
      return data.has(key) ? data.get(key)! : null;
    },
    setItem(key: string, value: string) {
      data.set(key, value);
    },
    removeItem(key: string) {
      data.delete(key);
    },
  };
}

let passed = 0;
async function test(name: string, fn: () => void | Promise<void>) {
  await fn();
  passed += 1;
  console.log(`  ✓ ${name}`);
}

async function main() {
  const outbox = (await import("../src/lib/answer-outbox")) as typeof OutboxMod;
  const grading = (await import("../src/lib/answer-grading")) as typeof GradingMod;
  const quizUtils = (await import("../src/lib/quiz-utils")) as typeof QuizUtilsMod;
  const sessionMod = (await import("../src/lib/mock-exam/session")) as typeof SessionMod;

  const {
    ANSWER_OUTBOX_IN_FLIGHT_TTL_MS,
    ANSWER_OUTBOX_LOCK_TTL_MS,
    ANSWER_OUTBOX_MAX,
    ANSWER_OUTBOX_MAX_AGE_MS,
    ANSWER_OUTBOX_MAX_TRIES,
    answerOutboxKey,
    answerOutboxLockName,
    answerOutboxStorageLockKey,
    chunkOutboxForSubmit,
    clearLegacyOutbox,
    clearOutbox,
    clearOutboxInFlight,
    enqueueOutbox,
    flushOutbox,
    LEGACY_ANSWER_OUTBOX_KEY,
    nextOutboxInFlightExpiry,
    readOutbox,
    removeOutboxEntries,
  } = outbox;
  const {
    createCachedAnswerLookup,
    MAX_SUBMIT_PAPERS,
    MAX_SUBMIT_ROWS,
    prepareGradedRows,
  } = grading;
  const { isValidQuestionAnswer } = quizUtils;
  const { mockExamRecordedFlagKey, sessionStorageKey, validateSession } = sessionMod;

  const NOW = 1_800_000_000_000;
  const USER_A = "user-a";
  const USER_B = "user-b";

  console.log("=== 1. answer-outbox 暫存、分帳號隔離、重試上限與舊答案清除 ===");

  await test("加入 outbox 並寫入 answers:outbox:v1:<userId>，正規化選項大小寫", () => {
    const store = createMemoryStorage();
    const res = enqueueOutbox(
      USER_A,
      [
        { questionId: "114-3_FA_001", selectedOption: "a", at: NOW - 2000 },
        { questionId: "114-3_FA_002", selectedOption: " B ", at: NOW - 1000 },
        { questionId: "114-3_FA_003", selectedOption: "E", at: NOW }, // 非 A–D 丟棄
      ],
      store,
      ANSWER_OUTBOX_MAX,
      NOW,
    );
    assert.equal(res.written, true);
    assert.equal(res.entries.length, 2);
    assert.deepEqual(readOutbox(USER_A, store, NOW), [
      { questionId: "114-3_FA_001", selectedOption: "A", at: NOW - 2000, tries: 0 },
      { questionId: "114-3_FA_002", selectedOption: "B", at: NOW - 1000, tries: 0 },
    ]);
    assert.ok(store.getItem(answerOutboxKey(USER_A)));
    assert.equal(store.getItem(LEGACY_ANSWER_OUTBOX_KEY), null);
  });

  await test("共用電腦換帳號隔離：B 帳號不補送 A 的暫存，且舊無 id key 直接清掉", async () => {
    const store = createMemoryStorage();
    // 模擬舊版無 id key 殘留 + A 帳號有暫存
    store.setItem(
      LEGACY_ANSWER_OUTBOX_KEY,
      JSON.stringify([{ questionId: "114-3_FA_099", selectedOption: "D", at: NOW }]),
    );
    enqueueOutbox(
      USER_A,
      [{ questionId: "114-3_FA_001", selectedOption: "A", at: NOW }],
      store,
      ANSWER_OUTBOX_MAX,
      NOW,
    );

    // 清舊 key 不影響分帳號 key
    clearLegacyOutbox(store);
    assert.equal(store.getItem(LEGACY_ANSWER_OUTBOX_KEY), null);
    assert.equal(readOutbox(USER_A, store, NOW).length, 1);

    // B 帳號登入同一台：讀不到 A 的暫存，補送 0 筆，A 的暫存完整保留
    assert.deepEqual(readOutbox(USER_B, store, NOW), []);
    let bCalls = 0;
    const bFlush = await flushOutbox(
      USER_B,
      async () => {
        bCalls += 1;
        return { ok: true };
      },
      { storage: store, now: NOW },
    );
    assert.deepEqual(bFlush, { ok: true, flushed: 0, remaining: 0 });
    assert.equal(bCalls, 0);
    assert.equal(readOutbox(USER_A, store, NOW).length, 1);

    // 未登入（userId 為 null / 空字串）不讀寫、不產生無 id key，並回傳 written: false
    const noUidNull = enqueueOutbox(null, [{ questionId: "114-3_FA_002", selectedOption: "B", at: NOW }], store, ANSWER_OUTBOX_MAX, NOW);
    const noUidEmpty = enqueueOutbox("", [{ questionId: "114-3_FA_002", selectedOption: "B", at: NOW }], store, ANSWER_OUTBOX_MAX, NOW);
    const noUidSpace = enqueueOutbox("   ", [{ questionId: "114-3_FA_002", selectedOption: "B", at: NOW }], store, ANSWER_OUTBOX_MAX, NOW);
    assert.deepEqual(noUidNull, { written: false, entries: [] });
    assert.deepEqual(noUidEmpty, { written: false, entries: [] });
    assert.deepEqual(noUidSpace, { written: false, entries: [] });
    assert.equal(store.getItem(LEGACY_ANSWER_OUTBOX_KEY), null);
    assert.equal(store.data.size, 1);

    // A 帳號回來補送：只送自己的並清空
    const aSent: string[] = [];
    const aFlush = await flushOutbox(
      USER_A,
      async (rows) => {
        aSent.push(...rows.map((r) => r.questionId));
        return { ok: true };
      },
      { storage: store, now: NOW },
    );
    assert.deepEqual(aFlush, { ok: true, flushed: 1, remaining: 0 });
    assert.deepEqual(aSent, ["114-3_FA_001"]);
    assert.equal(store.getItem(answerOutboxKey(USER_A)), null);
  });

  await test("同題只留最新一筆（新 at 覆蓋舊值並重置 tries，舊 at 不覆蓋新值）", () => {
    const store = createMemoryStorage();
    enqueueOutbox(USER_A, [{ questionId: "114-3_FA_001", selectedOption: "A", at: NOW - 2000 }], store, ANSWER_OUTBOX_MAX, NOW);
    enqueueOutbox(USER_A, [{ questionId: "114-3_FA_001", selectedOption: "C", at: NOW - 1000 }], store, ANSWER_OUTBOX_MAX, NOW);
    enqueueOutbox(USER_A, [{ questionId: "114-3_FA_001", selectedOption: "D", at: NOW - 3000 }], store, ANSWER_OUTBOX_MAX, NOW);
    assert.deepEqual(readOutbox(USER_A, store, NOW), [
      { questionId: "114-3_FA_001", selectedOption: "C", at: NOW - 1000, tries: 0 },
    ]);
  });

  await test("上限 2,000 筆：超過時丟掉最舊、保留最新 2,000 筆", () => {
    assert.equal(ANSWER_OUTBOX_MAX, 2000);
    const store = createMemoryStorage();
    const rows = Array.from({ length: 2050 }, (_, i) => ({
      questionId: `114-3_FA_${String((i % 80) + 1).padStart(3, "0")}_${i}`,
      selectedOption: (["A", "B", "C", "D"] as const)[i % 4],
      at: NOW - 5000 + i,
    }));
    const saved = enqueueOutbox(USER_A, rows, store, ANSWER_OUTBOX_MAX, NOW);
    assert.equal(saved.written, true);
    assert.equal(saved.entries.length, 2000);
    assert.equal(saved.entries[0].at, NOW - 5000 + 50);
    assert.equal(saved.entries[saved.entries.length - 1].at, NOW - 5000 + 2049);
    assert.equal(readOutbox(USER_A, store, NOW).length, 2000);
  });

  await test("永久失敗重試上限：tries > 5 或超過 30 天丟棄；not_logged_in 與網路例外不算次數", async () => {
    assert.equal(ANSWER_OUTBOX_MAX_TRIES, 5);
    assert.equal(ANSWER_OUTBOX_MAX_AGE_MS, 30 * 24 * 60 * 60 * 1000);

    const store = createMemoryStorage();
    enqueueOutbox(
      USER_A,
      [{ questionId: "114-3_FA_001", selectedOption: "A", at: NOW }],
      store,
      ANSWER_OUTBOX_MAX,
      NOW,
    );

    // 1. 網路例外重試 8 次：不算次數（tries 維持 0、保留在 outbox）
    for (let i = 0; i < 8; i++) {
      const r = await flushOutbox(
        USER_A,
        async () => {
          throw new TypeError("Failed to fetch");
        },
        { storage: store, now: NOW },
      );
      assert.equal(r.ok, false);
      assert.equal(r.remaining, 1);
    }
    assert.equal(readOutbox(USER_A, store, NOW)[0].tries, 0);

    // 2. not_logged_in 重試 8 次：不算次數（tries 維持 0、保留在 outbox）
    for (let i = 0; i < 8; i++) {
      const r = await flushOutbox(
        USER_A,
        async () => ({ ok: false, reason: "not_logged_in" }),
        { storage: store, now: NOW },
      );
      assert.equal(r.ok, false);
      assert.equal(r.remaining, 1);
    }
    assert.equal(readOutbox(USER_A, store, NOW)[0].tries, 0);

    // 3. 永久性伺服器拒絕（too_many_rows / too_many_papers / invalid_quiz_mode / bad_row）：
    //    前 5 次失敗 tries 累計 1..5 保留，第 6 次（tries=6 > 5）丟棄
    const reasons = ["too_many_rows", "too_many_papers", "invalid_quiz_mode", "bad_row", "bad_row"];
    for (let i = 0; i < reasons.length; i++) {
      const r = await flushOutbox(
        USER_A,
        async () => ({ ok: false, reason: reasons[i] }),
        { storage: store, now: NOW },
      );
      assert.equal(r.ok, false);
      assert.equal(r.remaining, 1);
      assert.equal(readOutbox(USER_A, store, NOW)[0].tries, i + 1);
    }

    const sixth = await flushOutbox(
      USER_A,
      async () => ({ ok: false, reason: "bad_row" }),
      { storage: store, now: NOW },
    );
    assert.equal(sixth.ok, false);
    assert.equal(sixth.remaining, 0);
    assert.deepEqual(readOutbox(USER_A, store, NOW), []);
    assert.equal(store.getItem(answerOutboxKey(USER_A)), null);

    // 4. 超過 30 天自動丟棄（不發送任何請求且清掉 key）；29 天內保留
    store.setItem(
      answerOutboxKey(USER_A),
      JSON.stringify([
        { questionId: "114-3_FA_010", selectedOption: "A", at: NOW - ANSWER_OUTBOX_MAX_AGE_MS - 1, tries: 0 },
        { questionId: "114-3_FA_011", selectedOption: "B", at: NOW - 29 * 24 * 60 * 60 * 1000, tries: 0 },
      ]),
    );
    assert.deepEqual(readOutbox(USER_A, store, NOW), [
      { questionId: "114-3_FA_011", selectedOption: "B", at: NOW - 29 * 24 * 60 * 60 * 1000, tries: 0 },
    ]);

    // 全部過期時 flushOutbox 不發任何請求並清掉 key
    store.setItem(
      answerOutboxKey(USER_A),
      JSON.stringify([
        { questionId: "114-3_FA_010", selectedOption: "A", at: NOW - ANSWER_OUTBOX_MAX_AGE_MS - 1000, tries: 0 },
      ]),
    );
    let expiredCalls = 0;
    const expRes = await flushOutbox(
      USER_A,
      async () => {
        expiredCalls += 1;
        return { ok: true };
      },
      { storage: store, now: NOW },
    );
    assert.deepEqual(expRes, { ok: true, flushed: 0, remaining: 0 });
    assert.equal(expiredCalls, 0);
    assert.equal(store.getItem(answerOutboxKey(USER_A)), null);
  });

  await test("舊答案不蓋掉新答案：同題較新送出成功時清除 outbox 舊答案，不誤刪更新的暫存", async () => {
    const store = createMemoryStorage();
    // t1: Q1 選 A 失敗進 outbox；Q2 選 C 失敗進 outbox
    enqueueOutbox(
      USER_A,
      [
        { questionId: "114-3_FA_001", selectedOption: "A", at: NOW - 5000 },
        { questionId: "114-3_FA_002", selectedOption: "C", at: NOW - 4000 },
      ],
      store,
      ANSWER_OUTBOX_MAX,
      NOW,
    );

    // t2: Q1 改選 B 直接送出成功 → 呼叫 removeOutboxEntries 清除 outbox 裡較舊的 Q1（A），保留 Q2（C）
    removeOutboxEntries(USER_A, [{ questionId: "114-3_FA_001", at: NOW - 2000 }], store, NOW);
    assert.deepEqual(readOutbox(USER_A, store, NOW), [
      { questionId: "114-3_FA_002", selectedOption: "C", at: NOW - 4000, tries: 0 },
    ]);

    // 之後補送只送 Q2，不會把 Q1 的舊答案 A 蓋回去
    const flushedIds: string[] = [];
    const flushRes = await flushOutbox(
      USER_A,
      async (rows) => {
        flushedIds.push(...rows.map((r) => `${r.questionId}:${r.selectedOption}`));
        return { ok: true };
      },
      { storage: store, now: NOW },
    );
    assert.deepEqual(flushRes, { ok: true, flushed: 1, remaining: 0 });
    assert.deepEqual(flushedIds, ["114-3_FA_002:C"]);

    // 反向競態：outbox 有 t3 的較新答案 D，若較舊 t2 的送出完成呼叫 removeOutboxEntries，不應刪掉 t3
    enqueueOutbox(
      USER_A,
      [{ questionId: "114-3_FA_001", selectedOption: "D", at: NOW - 1000 }],
      store,
      ANSWER_OUTBOX_MAX,
      NOW,
    );
    removeOutboxEntries(USER_A, [{ questionId: "114-3_FA_001", at: NOW - 2000 }], store, NOW);
    assert.deepEqual(readOutbox(USER_A, store, NOW), [
      { questionId: "114-3_FA_001", selectedOption: "D", at: NOW - 1000, tries: 0 },
    ]);
  });

  await test("flushOutbox：送出期間同題新答不誤刪；橫跨 >50 份考卷自動切批", async () => {
    const store = createMemoryStorage();
    const distinctPaperRows = Array.from({ length: 65 }, (_, i) => ({
      questionId: `${String(100 + i)}-1_FA_001`,
      selectedOption: "A",
      at: NOW - 1000 + i,
    }));
    enqueueOutbox(USER_A, distinctPaperRows, store, ANSWER_OUTBOX_MAX, NOW);
    const chunks = chunkOutboxForSubmit(readOutbox(USER_A, store, NOW));
    assert.equal(chunks.length, 2);
    assert.equal(chunks[0].length, 50);
    assert.equal(chunks[1].length, 15);

    let firstBatch = true;
    const res = await flushOutbox(
      USER_A,
      async () => {
        if (firstBatch) {
          firstBatch = false;
          enqueueOutbox(
            USER_A,
            [{ questionId: "100-1_FA_001", selectedOption: "D", at: NOW }],
            store,
            ANSWER_OUTBOX_MAX,
            NOW,
          );
        }
        return { ok: true };
      },
      { storage: store, now: NOW },
    );
    assert.equal(res.ok, true);
    assert.equal(res.flushed, 65);
    assert.deepEqual(readOutbox(USER_A, store, NOW), [
      { questionId: "100-1_FA_001", selectedOption: "D", at: NOW, tries: 0 },
    ]);
    clearOutbox(USER_A, store);
    assert.equal(readOutbox(USER_A, store, NOW).length, 0);
  });

  await test("outbox 讀到髒資料（非陣列、壞 JSON）回傳空陣列不報錯", () => {
    const store = createMemoryStorage();
    for (const bad of ["{bad json", "null", "123", '{"a":1}', '["oops", {"questionId": "", "selectedOption": "A", "at": 1}]']) {
      store.setItem(answerOutboxKey(USER_A), bad);
      assert.deepEqual(readOutbox(USER_A, store, NOW), []);
    }
  });

  await test("enqueueOutbox 沒有 storage 或寫入失敗（容量滿／無痕禁用）回傳 written: false", () => {
    const noStore = enqueueOutbox(
      USER_A,
      [{ questionId: "114-3_FA_001", selectedOption: "A", at: NOW }],
      null,
      ANSWER_OUTBOX_MAX,
      NOW,
    );
    assert.deepEqual(noStore, { written: false, entries: [] });

    const throwingStore = {
      getItem: () => null,
      setItem: () => {
        throw new Error("QuotaExceededError");
      },
      removeItem: () => {},
    };
    const quotaFail = enqueueOutbox(
      USER_A,
      [{ questionId: "114-3_FA_001", selectedOption: "A", at: NOW }],
      throwingStore,
      ANSWER_OUTBOX_MAX,
      NOW,
    );
    assert.deepEqual(quotaFail, { written: false, entries: [] });

    const invalidRows = enqueueOutbox(
      USER_A,
      [{ questionId: "114-3_FA_001", selectedOption: "Z", at: NOW }],
      createMemoryStorage(),
      ANSWER_OUTBOX_MAX,
      NOW,
    );
    assert.deepEqual(invalidRows, { written: false, entries: [] });
  });

  await test("跨分頁鎖（navigator.locks）：兩個 flush 同時跑只送一次，拿到鎖後才讀 outbox", async () => {
    const store = createMemoryStorage();
    enqueueOutbox(
      USER_A,
      [{ questionId: "114-3_FA_001", selectedOption: "A", at: NOW }],
      store,
      ANSWER_OUTBOX_MAX,
      NOW,
    );

    // 模擬標準 Web Locks 排他鎖：同名鎖依序執行
    const queues = new Map<string, Promise<void>>();
    const lockNames: string[] = [];
    const mockLocks: OutboxMod.LockManagerLike = {
      async request<T>(name: string, callback: () => Promise<T>): Promise<T> {
        lockNames.push(name);
        const prev = queues.get(name) ?? Promise.resolve();
        let release!: () => void;
        const next = new Promise<void>((resolve) => {
          release = resolve;
        });
        queues.set(name, prev.then(() => next));
        await prev;
        try {
          return await callback();
        } finally {
          release();
        }
      },
    };

    let submitCalls = 0;
    let resolveSubmit!: () => void;
    const submitGate = new Promise<void>((resolve) => {
      resolveSubmit = resolve;
    });

    const submitFn: OutboxMod.SubmitAnswersFn = async () => {
      submitCalls += 1;
      await submitGate;
      return { ok: true };
    };

    const p1 = flushOutbox(USER_A, submitFn, { storage: store, now: NOW, locks: mockLocks });
    const p2 = flushOutbox(USER_A, submitFn, { storage: store, now: NOW, locks: mockLocks });

    // 等微任務排入後放行第一次送出
    await Promise.resolve();
    resolveSubmit();

    const [r1, r2] = await Promise.all([p1, p2]);
    assert.deepEqual(lockNames, [answerOutboxLockName(USER_A), answerOutboxLockName(USER_A)]);
    assert.equal(submitCalls, 1, "兩個同時觸發的 flush 只應呼叫一次 submitAnswers");
    assert.deepEqual(r1, { ok: true, flushed: 1, remaining: 0 });
    assert.deepEqual(r2, { ok: true, flushed: 0, remaining: 0 });
    assert.equal(store.getItem(answerOutboxKey(USER_A)), null);
  });

  await test("跨分頁退回 localStorage 短鎖：同時跑只送一次，結束釋放鎖", async () => {
    const store = createMemoryStorage();
    enqueueOutbox(
      USER_A,
      [{ questionId: "114-3_FA_001", selectedOption: "B", at: NOW }],
      store,
      ANSWER_OUTBOX_MAX,
      NOW,
    );

    let submitCalls = 0;
    let resolveSubmit!: () => void;
    const submitGate = new Promise<void>((resolve) => {
      resolveSubmit = resolve;
    });
    const submitFn: OutboxMod.SubmitAnswersFn = async () => {
      submitCalls += 1;
      await submitGate;
      return { ok: true };
    };

    const p1 = flushOutbox(USER_A, submitFn, { storage: store, now: NOW, locks: null });
    assert.ok(store.getItem(answerOutboxStorageLockKey(USER_A)), "執行中應持有 localStorage 短鎖");

    const r2 = await flushOutbox(USER_A, submitFn, { storage: store, now: NOW + 1000, locks: null });
    assert.deepEqual(r2, { ok: false, flushed: 0, remaining: 1, reason: "locked" });
    assert.equal(submitCalls, 1);

    resolveSubmit();
    const r1 = await p1;
    assert.deepEqual(r1, { ok: true, flushed: 1, remaining: 0 });
    assert.equal(submitCalls, 1);
    assert.equal(store.getItem(answerOutboxStorageLockKey(USER_A)), null, "完成後應釋放短鎖");
  });

  await test("localStorage 短鎖過期（>30 秒）可重新拿鎖補送，且舊分頁結束不誤刪新鎖", async () => {
    assert.equal(ANSWER_OUTBOX_LOCK_TTL_MS, 30_000);
    const store = createMemoryStorage();
    enqueueOutbox(
      USER_A,
      [{ questionId: "114-3_FA_001", selectedOption: "C", at: NOW }],
      store,
      ANSWER_OUTBOX_MAX,
      NOW,
    );

    // 模擬已當掉分頁殘留的短鎖（到期時間在 NOW + 30s）
    const lockKey = answerOutboxStorageLockKey(USER_A);
    store.setItem(lockKey, JSON.stringify({ owner: "crashed-tab", expiresAt: NOW + ANSWER_OUTBOX_LOCK_TTL_MS }));

    // 尚未過期前（NOW + 29,999ms）不可拿鎖
    let calls = 0;
    const blocked = await flushOutbox(
      USER_A,
      async () => {
        calls += 1;
        return { ok: true };
      },
      { storage: store, now: NOW + ANSWER_OUTBOX_LOCK_TTL_MS - 1, locks: null },
    );
    assert.deepEqual(blocked, { ok: false, flushed: 0, remaining: 1, reason: "locked" });
    assert.equal(calls, 0);

    // 過期後（NOW + 30,000ms）可接手並成功補送
    const recovered = await flushOutbox(
      USER_A,
      async () => {
        calls += 1;
        return { ok: true };
      },
      { storage: store, now: NOW + ANSWER_OUTBOX_LOCK_TTL_MS, locks: null },
    );
    assert.deepEqual(recovered, { ok: true, flushed: 1, remaining: 0 });
    assert.equal(calls, 1);
    assert.equal(store.getItem(lockKey), null);

    // 模擬慢分頁逾時後被另一分頁接手，慢分頁結束時不可刪掉新分頁持有的鎖
    enqueueOutbox(
      USER_A,
      [{ questionId: "114-3_FA_002", selectedOption: "D", at: NOW + 40_000 }],
      store,
      ANSWER_OUTBOX_MAX,
      NOW + 40_000,
    );
    let finishSlow!: () => void;
    const slowGate = new Promise<void>((resolve) => {
      finishSlow = resolve;
    });
    const slowPromise = flushOutbox(
      USER_A,
      async () => {
        await slowGate;
        return { ok: false, reason: "network_error" };
      },
      { storage: store, now: NOW + 40_000, locks: null },
    );
    // 超過 TTL 後，另一分頁接手寫入新 owner 的鎖
    store.setItem(lockKey, JSON.stringify({ owner: "newer-tab", expiresAt: NOW + 100_000 }));
    finishSlow();
    await slowPromise;
    assert.deepEqual(JSON.parse(store.getItem(lockKey)!), { owner: "newer-tab", expiresAt: NOW + 100_000 });
  });

  console.log("\n=== 2. prepareGradedRows 上限與 knownPapers 過濾 ===");

  await test("不存在考卷經 meta.json 過濾後不觸發讀檔（0 次 loadPaper）", async () => {
    const meta = JSON.parse(fs.readFileSync(path.join(CONTENT_DIR, "meta.json"), "utf8")) as {
      exam_papers: { exam_sitting: string; exam_group_id: string; is_makeup: boolean }[];
    };
    const knownPapers = new Set(
      meta.exam_papers.map((p) =>
        p.is_makeup ? `${p.exam_sitting}_makeup_${p.exam_group_id}` : `${p.exam_sitting}_${p.exam_group_id}`,
      ),
    );
    assert.ok(knownPapers.size >= 100);

    const readKeys: string[] = [];
    const lookup = createCachedAnswerLookup(async (paperKey) => {
      readKeys.push(paperKey);
      if (paperKey === "114-3_FA") return [{ id: "114-3_FA_001", answer: "B" }];
      return null;
    });

    const fakeOnly = await prepareGradedRows(
      [
        { questionId: "999-9_ZZ_001", selectedOption: "A" },
        { questionId: "888-1_FA_002", selectedOption: "B" },
      ],
      lookup,
      { knownPapers },
    );
    assert.deepEqual(fakeOnly, { ok: true, rows: [] });
    assert.deepEqual(readKeys, [], "不存在的考卷不應觸發任何讀檔");

    const mixed = await prepareGradedRows(
      [
        { questionId: "999-9_ZZ_001", selectedOption: "A" },
        { questionId: "114-3_FA_001", selectedOption: "B" },
        { questionId: "114-3_FA_001", selectedOption: "A" },
      ],
      lookup,
      { knownPapers },
    );
    assert.deepEqual(mixed, {
      ok: true,
      rows: [
        { q: "114-3_FA_001", o: "B", c: true },
        { q: "114-3_FA_001", o: "A", c: false },
      ],
    });
    assert.deepEqual(readKeys, ["114-3_FA"]);
  });

  await test("超過 1,000 筆回 too_many_rows，且不觸發讀檔", async () => {
    assert.equal(MAX_SUBMIT_ROWS, 1000);
    let loads = 0;
    const lookup = createCachedAnswerLookup(async () => {
      loads += 1;
      return [{ id: "114-3_FA_001", answer: "A" }];
    });
    const overRows = Array.from({ length: 1001 }, () => ({
      questionId: "114-3_FA_001",
      selectedOption: "A",
    }));
    const res = await prepareGradedRows(overRows, lookup);
    assert.deepEqual(res, { ok: false, reason: "too_many_rows" });
    assert.equal(loads, 0);
  });

  await test("超過 60 份不同考卷回 too_many_papers，且不觸發讀檔", async () => {
    assert.equal(MAX_SUBMIT_PAPERS, 60);
    let loads = 0;
    const lookup = createCachedAnswerLookup(async () => {
      loads += 1;
      return [];
    });
    const known = new Set(Array.from({ length: 61 }, (_, i) => `${String(100 + i)}-1_FA`));
    const rows = [...known].map((p) => ({ questionId: `${p}_001`, selectedOption: "A" }));
    const res = await prepareGradedRows(rows, lookup, { knownPapers: known });
    assert.deepEqual(res, { ok: false, reason: "too_many_papers" });
    assert.equal(loads, 0);
  });

  await test("createCachedAnswerLookup 不跨請求共用 inFlight Promise，單次呼叫內重複考卷仍去重", async () => {
    let calls = 0;
    const resolvers: (() => void)[] = [];
    const lookup = createCachedAnswerLookup(async (paperKey) => {
      calls += 1;
      await new Promise<void>((resolve) => {
        resolvers.push(resolve);
      });
      return [{ id: `${paperKey}_001`, answer: "C" }];
    });

    const reqA = lookup(["114-3_FA_001", "114-3_FA_001"]);
    const reqB = lookup(["114-3_FA_001"]);
    assert.equal(calls, 2, "兩個獨立呼叫各讀各的，不跨請求共用讀取中 Promise");
    resolvers.forEach((r) => r());
    const [resA, resB] = await Promise.all([reqA, reqB]);
    assert.equal(resA.get("114-3_FA_001"), "C");
    assert.equal(resB.get("114-3_FA_001"), "C");

    const resC = await lookup(["114-3_FA_001"]);
    assert.equal(resC.get("114-3_FA_001"), "C");
    assert.equal(calls, 2);
  });

  console.log("\n=== 3. 送分判斷與管理員答案驗證 ===");

  await test("isValidQuestionAnswer：送分與可解析字母通過，空字串或亂填擋下", () => {
    for (const ok of ["A", "b", "B or D", "B OR D", "A(原為C)", "A（原為C）", "送分", "送分(原為C)", "一律給分"]) {
      assert.equal(isValidQuestionAnswer(ok), true, ok);
    }
    for (const bad of ["", "   ", "E", "無答案", "未知", "AB", "1"]) {
      assert.equal(isValidQuestionAnswer(bad), false, bad);
    }
  });

  console.log("\n=== 4. 模擬考 validateSession 與 storage key 隔離 ===");

  const mockQuestions: MockQuestion[] = [
    { id: "114-3_FA_001", question_no: 1, stem: "Q1", option_a: "a", option_b: "b", option_c: "c", option_d: "d", answer: "A", images: [] },
    { id: "114-3_FA_002", question_no: 2, stem: "Q2", option_a: "a", option_b: "b", option_c: "c", option_d: "d", answer: "B", images: [] },
  ];

  const baseRaw = () => ({
    version: 1,
    startedAt: 1700000000000,
    finishedAt: null,
    orders: {
      "114-3_FA_001": ["A", "B", "C", "D"],
      "114-3_FA_002": ["D", "C", "B", "A"],
    },
    answers: { "114-3_FA_001": "A", "999-9_ZZ_999": "B" },
    marks: { "114-3_FA_002": "circle", "999-9_ZZ_999": "square" },
    index: 0,
    zoom: 100,
  });

  await test("validateSession 濾掉非本卷 answers/marks 鍵，zoom 夾在 70–200", () => {
    const cleaned = validateSession({ ...baseRaw(), zoom: 30 }, mockQuestions);
    assert.ok(cleaned);
    assert.deepEqual(cleaned.answers, { "114-3_FA_001": "A" });
    assert.deepEqual(cleaned.marks, { "114-3_FA_002": "circle" });
    assert.equal(cleaned.zoom, 70);

    const highZoom = validateSession({ ...baseRaw(), zoom: 500 }, mockQuestions);
    assert.ok(highZoom);
    assert.equal(highZoom.zoom, 200);

    assert.equal(validateSession({ ...baseRaw(), zoom: Number.NaN }, mockQuestions), null);
  });

  await test("sessionStorageKey 依使用者隔離（userId / guest / 未隔離考場站）", () => {
    assert.equal(sessionStorageKey("114-3", "FA"), "mock-exam:v1:114-3:FA");
    assert.equal(sessionStorageKey("114-3", "FA", "guest"), "mock-exam:v1:guest:114-3:FA");
    assert.equal(sessionStorageKey("114-3", "FA", "user-a"), "mock-exam:v1:user-a:114-3:FA");
    assert.notEqual(
      sessionStorageKey("114-3", "FA", "user-a"),
      sessionStorageKey("114-3", "FA", "user-b"),
    );
  });

  console.log("\n=== 5. 16c：模擬考補送回寫 recordedFlag（#10）與章節交卷送出中暫存（#16） ===");

  await test("模擬考 outbox 補送成功後寫入 recordedFlag；部分失敗前不提前寫入，且不可寫入他帳號旗標", async () => {
    const store = createMemoryStorage();
    const flagA = mockExamRecordedFlagKey(USER_A, "115-3", "BM", 1700000100);
    const foreignFlagB = mockExamRecordedFlagKey(USER_B, "115-3", "BM", 1700000100);

    // 1. 模擬 510 題同場模擬考（會分成 500 + 10 兩批），第 2 批失敗時旗標尚不可寫入，全部送完才寫入
    const bigMockRows = Array.from({ length: 510 }, (_, i) => ({
      questionId: `115-3_BM_${String(i + 1).padStart(3, "0")}`,
      selectedOption: (["A", "B", "C", "D"] as const)[i % 4],
      at: NOW - 1000 + i,
      recordedFlag: flagA,
    }));
    enqueueOutbox(USER_A, bigMockRows, store, ANSWER_OUTBOX_MAX, NOW);

    let callCount = 0;
    const partialRes = await flushOutbox(
      USER_A,
      async () => {
        callCount += 1;
        return callCount === 1 ? { ok: true } : { ok: false, reason: "network_error" };
      },
      { storage: store, now: NOW },
    );
    assert.equal(partialRes.ok, false);
    assert.equal(partialRes.flushed, 500);
    assert.equal(partialRes.remaining, 10);
    assert.equal(store.getItem(flagA), null, "仍有 10 題未送完時不可提前寫入 recordedFlag");

    // 補送完剩下 10 題後，recordedFlag 寫入 "1"
    const finalRes = await flushOutbox(USER_A, async () => ({ ok: true }), { storage: store, now: NOW });
    assert.deepEqual(finalRes, { ok: true, flushed: 10, remaining: 0 });
    assert.equal(store.getItem(flagA), "1", "全場補送完成後應補寫 recordedFlag 避免重開成績頁重覆計次");

    // 2. 跨帳號防禦：USER_A 的 outbox 夾帶 USER_B 的旗標不可被寫入；舊項目無 recordedFlag 維持原行為
    enqueueOutbox(
      USER_A,
      [
        { questionId: "114-3_FA_001", selectedOption: "A", at: NOW + 10, recordedFlag: foreignFlagB },
        { questionId: "114-3_FA_002", selectedOption: "B", at: NOW + 20 },
      ],
      store,
      ANSWER_OUTBOX_MAX,
      NOW + 30,
    );
    const cleanRes = await flushOutbox(USER_A, async () => ({ ok: true }), { storage: store, now: NOW + 30 });
    assert.deepEqual(cleanRes, { ok: true, flushed: 2, remaining: 0 });
    assert.equal(store.getItem(foreignFlagB), null, "不可寫入其他帳號的 recordedFlag");
  });

  await test("章節交卷先暫存並標「送出中（inFlightUntil）」：背景補送不重複送、成功移除、失敗／關頁解除後立即補送", async () => {
    const store = createMemoryStorage();
    const submittedAt = NOW;
    const inFlightUntil = submittedAt + ANSWER_OUTBOX_IN_FLIGHT_TTL_MS;

    // 1. 先有 1 題先前離線待補送（ready），接著章節交卷先將 2 題寫進 outbox 標成「送出中」
    enqueueOutbox(
      USER_A,
      [{ questionId: "114-3_FA_001", selectedOption: "A", at: submittedAt - 5000 }],
      store,
      ANSWER_OUTBOX_MAX,
      submittedAt,
    );
    const preEnq = enqueueOutbox(
      USER_A,
      [
        { questionId: "114-3_FA_002", selectedOption: "B", at: submittedAt, inFlightUntil },
        { questionId: "114-3_FA_003", selectedOption: "C", at: submittedAt, inFlightUntil },
      ],
      store,
      ANSWER_OUTBOX_MAX,
      submittedAt,
    );
    assert.equal(preEnq.written, true);
    assert.equal(nextOutboxInFlightExpiry(readOutbox(USER_A, store, submittedAt), submittedAt), inFlightUntil);

    // 2. 送出期間背景 AnswerOutboxSync 觸發：只送 ready 那 1 題，跳過送出中的 2 題且不清除它們
    const bgSent: string[] = [];
    const bgRes = await flushOutbox(
      USER_A,
      async (rows) => {
        bgSent.push(...rows.map((r) => r.questionId));
        return { ok: true };
      },
      { storage: store, now: submittedAt + 1000 },
    );
    assert.deepEqual(bgSent, ["114-3_FA_001"]);
    assert.deepEqual(bgRes, { ok: true, flushed: 1, remaining: 2 });

    // 再觸發一次全都是送出中：0 次呼叫且保留 2 題
    let extraCalls = 0;
    const skipAll = await flushOutbox(
      USER_A,
      async () => {
        extraCalls += 1;
        return { ok: true };
      },
      { storage: store, now: submittedAt + 2000 },
    );
    assert.equal(extraCalls, 0);
    assert.deepEqual(skipAll, { ok: true, flushed: 0, remaining: 2 });

    // 3. 模擬使用者交卷後立刻關頁（pagehide）解除送出中標記 → 下次開頁立即補送這 2 題
    clearOutboxInFlight(
      USER_A,
      [
        { questionId: "114-3_FA_002", at: submittedAt },
        { questionId: "114-3_FA_003", at: submittedAt },
      ],
      store,
      submittedAt + 2500,
    );
    assert.equal(nextOutboxInFlightExpiry(readOutbox(USER_A, store, submittedAt + 2500), submittedAt + 2500), null);

    const recoveredSent: string[] = [];
    const recovered = await flushOutbox(
      USER_A,
      async (rows) => {
        recoveredSent.push(...rows.map((r) => r.questionId));
        return { ok: true };
      },
      { storage: store, now: submittedAt + 2600 },
    );
    assert.deepEqual(recoveredSent, ["114-3_FA_002", "114-3_FA_003"]);
    assert.deepEqual(recovered, { ok: true, flushed: 2, remaining: 0 });

    // 4. 模擬極端當掉未觸發 pagehide：超過 TTL（30 秒）後背景補送也會自動接手送出
    const crashAt = NOW + 50_000;
    enqueueOutbox(
      USER_A,
      [{ questionId: "114-3_FA_004", selectedOption: "D", at: crashAt, inFlightUntil: crashAt + ANSWER_OUTBOX_IN_FLIGHT_TTL_MS }],
      store,
      ANSWER_OUTBOX_MAX,
      crashAt,
    );
    const afterTtl = await flushOutbox(USER_A, async () => ({ ok: true }), {
      storage: store,
      now: crashAt + ANSWER_OUTBOX_IN_FLIGHT_TTL_MS,
    });
    assert.deepEqual(afterTtl, { ok: true, flushed: 1, remaining: 0 });
  });

  console.log(`\n全部通過：${passed} 項測試`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
