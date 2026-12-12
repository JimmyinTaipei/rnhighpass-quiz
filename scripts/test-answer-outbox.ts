/**
 * S-2（含審後修正）驗證腳本：
 *   1. answer-outbox.ts：
 *      - 分帳號 key（answers:outbox:v1:<userId>）、共用電腦換帳號隔離、清舊無 id key
 *      - 加入、同題作答各自保留、2,000 筆上限、分批補送、成功清除、失敗保留、髒資料防護
 *      - tries 累計超過 5 次丟棄、超過 30 天丟棄；not_logged_in 與網路例外不算次數
 *      - 同題確認送達時只清除對應事件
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

/** 模擬真實瀏覽器 localStorage（含 length / key 枚舉，啟用 18a 每題獨立鍵 v2 儲存） */
function createKeyedMemoryStorage(initial: Record<string, string> = {}) {
  const data = new Map<string, string>(Object.entries(initial));
  return {
    data,
    get length() {
      return data.size;
    },
    key(index: number) {
      return [...data.keys()][index] ?? null;
    },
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
    ANSWER_OUTBOX_BACKOFF_BASE_MS,
    ANSWER_OUTBOX_BACKOFF_MAX_MS,
    ANSWER_OUTBOX_IN_FLIGHT_TTL_MS,
    ANSWER_OUTBOX_LOCK_TTL_MS,
    ANSWER_OUTBOX_MAX,
    ANSWER_OUTBOX_MAX_AGE_MS,
    ANSWER_OUTBOX_MAX_TRIES,
    answerOutboxFailedKey,
    answerOutboxItemKey,
    answerOutboxKey,
    answerOutboxLockName,
    answerOutboxStorageLockKey,
    chunkOutboxForSubmit,
    clearLegacyOutbox,
    clearOutbox,
    clearOutboxInFlight,
    computeOutboxBackoffMs,
    enqueueOutbox,
    flushOutbox,
    LEGACY_ANSWER_OUTBOX_KEY,
    nextOutboxInFlightExpiry,
    readFailedOutbox,
    readOutbox,
    readOutboxBackoff,
    removeFailedOutboxEntries,
    removeOutboxEntries,
    retryFailedOutboxEntries,
    submitAnswersChunked,
  } = outbox;
  const {
    createCachedAnswerLookup,
    executeGradedSubmit,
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

  await test("同題不同時間的作答各自保存並按時間排序", () => {
    const store = createMemoryStorage();
    enqueueOutbox(USER_A, [{ questionId: "114-3_FA_001", selectedOption: "A", at: NOW - 2000 }], store, ANSWER_OUTBOX_MAX, NOW);
    enqueueOutbox(USER_A, [{ questionId: "114-3_FA_001", selectedOption: "C", at: NOW - 1000 }], store, ANSWER_OUTBOX_MAX, NOW);
    enqueueOutbox(USER_A, [{ questionId: "114-3_FA_001", selectedOption: "D", at: NOW - 3000 }], store, ANSWER_OUTBOX_MAX, NOW);
    assert.deepEqual(readOutbox(USER_A, store, NOW), [
      { questionId: "114-3_FA_001", selectedOption: "D", at: NOW - 3000, tries: 0 },
      { questionId: "114-3_FA_001", selectedOption: "A", at: NOW - 2000, tries: 0 },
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

  await test("確認一筆作答只移除同題同時間的事件", async () => {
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

    // t2 新答成功時，較舊的 Q1 與 Q2 仍需補送
    removeOutboxEntries(USER_A, [{ questionId: "114-3_FA_001", at: NOW - 2000 }], store, NOW);
    assert.deepEqual(readOutbox(USER_A, store, NOW), [
      { questionId: "114-3_FA_001", selectedOption: "A", at: NOW - 5000, tries: 0 },
      { questionId: "114-3_FA_002", selectedOption: "C", at: NOW - 4000, tries: 0 },
    ]);

    // 之後補送兩筆，伺服器依時間決定每題最新狀態
    const flushedIds: string[] = [];
    const flushRes = await flushOutbox(
      USER_A,
      async (rows) => {
        flushedIds.push(...rows.map((r) => `${r.questionId}:${r.selectedOption}`));
        return { ok: true };
      },
      { storage: store, now: NOW },
    );
    assert.deepEqual(flushRes, { ok: true, flushed: 2, remaining: 0 });
    assert.deepEqual(flushedIds, ["114-3_FA_001:A", "114-3_FA_002:C"]);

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

  console.log("\n=== 6. 18a：暫時性錯誤退避、失敗清單、答案檔失敗不寫、1,001 題分批與跨分頁安全（#5、#6、#7、#3） ===");

  await test("18a-1：暫時性錯誤連續 10 次後佇列仍在、tries 不變，且退避延遲指數上升並上限 10 分鐘（#5）", async () => {
    assert.equal(ANSWER_OUTBOX_BACKOFF_BASE_MS, 15_000);
    assert.equal(ANSWER_OUTBOX_BACKOFF_MAX_MS, 10 * 60 * 1000);
    assert.equal(computeOutboxBackoffMs(1), 15_000);
    assert.equal(computeOutboxBackoffMs(2), 30_000);
    assert.equal(computeOutboxBackoffMs(3), 60_000);
    assert.equal(computeOutboxBackoffMs(6), 480_000);
    assert.equal(computeOutboxBackoffMs(7), 600_000);
    assert.equal(computeOutboxBackoffMs(20), 600_000);

    const store = createKeyedMemoryStorage();
    enqueueOutbox(
      USER_A,
      [{ questionId: "114-3_FA_001", selectedOption: "A", at: NOW }],
      store,
      ANSWER_OUTBOX_MAX,
      NOW,
    );

    for (let i = 1; i <= 10; i++) {
      const t = NOW + i * 1_000;
      const res = await flushOutbox(
        USER_A,
        async () => ({ ok: false, retryable: true, reason: "503 Service Unavailable" }),
        { storage: store, now: t },
      );
      assert.equal(res.ok, false);
      assert.equal(res.retryable, true);
      assert.equal(res.remaining, 1);
      assert.ok(typeof res.nextRetryAt === "number" && res.nextRetryAt > t);
    }

    const entries = readOutbox(USER_A, store, NOW + 20_000);
    assert.equal(entries.length, 1, "暫時性錯誤 10 次後佇列必須完整保留");
    assert.equal(entries[0].tries, 0, "暫時性錯誤不可消耗 tries");
    assert.deepEqual(readFailedOutbox(USER_A, store, NOW + 20_000), [], "暫時性錯誤不可移入失敗清單");

    // 退避期間帶 respectBackoff: true 應跳過送出，不增加伺服器請求
    const backoff = readOutboxBackoff(USER_A, store, NOW + 10_000);
    assert.ok(backoff && backoff.failures === 10);
    let callsDuringBackoff = 0;
    const skipped = await flushOutbox(
      USER_A,
      async () => {
        callsDuringBackoff += 1;
        return { ok: true };
      },
      { storage: store, now: NOW + 11_000, respectBackoff: true },
    );
    assert.equal(callsDuringBackoff, 0);
    assert.equal(skipped.reason, "backoff");
    assert.equal(skipped.remaining, 1);
  });

  await test("18a-2：永久失敗超過上限移入同帳號失敗清單（保留題號／答案／原因／時間），可再試一次或刪除（#5）", async () => {
    const store = createKeyedMemoryStorage();
    enqueueOutbox(
      USER_A,
      [{ questionId: "114-3_FA_001", selectedOption: "B", at: NOW }],
      store,
      ANSWER_OUTBOX_MAX,
      NOW,
    );

    // 前 5 次永久失敗：累計 tries 1..5，仍留在待送佇列
    for (let i = 1; i <= ANSWER_OUTBOX_MAX_TRIES; i++) {
      const res = await flushOutbox(
        USER_A,
        async () => ({ ok: false, retryable: false, reason: "invalid_question_ids" }),
        { storage: store, now: NOW + i * 1000 },
      );
      assert.equal(res.ok, false);
      assert.equal(res.remaining, 1);
      assert.equal(readOutbox(USER_A, store, NOW + i * 1000)[0].tries, i);
      assert.equal(readFailedOutbox(USER_A, store, NOW + i * 1000).length, 0);
    }

    // 第 6 次永久失敗：移出待送佇列並寫入 answers-outbox-failed:<uid>
    const sixthAt = NOW + 60_000;
    const sixth = await flushOutbox(
      USER_A,
      async () => ({ ok: false, retryable: false, reason: "invalid_question_ids" }),
      { storage: store, now: sixthAt },
    );
    assert.equal(sixth.ok, false);
    assert.equal(sixth.remaining, 0);
    assert.equal(sixth.movedToFailed, 1);
    assert.deepEqual(readOutbox(USER_A, store, sixthAt), []);
    assert.ok(store.getItem(answerOutboxFailedKey(USER_A)), "應寫入同帳號失敗清單 key");
    assert.deepEqual(readFailedOutbox(USER_B, store, sixthAt), [], "他帳號不可讀到失敗清單");

    const failed = readFailedOutbox(USER_A, store, sixthAt);
    assert.equal(failed.length, 1);
    assert.deepEqual(failed[0], {
      questionId: "114-3_FA_001",
      selectedOption: "B",
      reason: "invalid_question_ids",
      at: NOW,
      failedAt: sixthAt,
    });

    // 點「再試一次」：搬回待送佇列且 tries 重置為 0、從失敗清單移除
    const retryRes = retryFailedOutboxEntries(USER_A, ["114-3_FA_001"], store, sixthAt + 5000);
    assert.equal(retryRes.retried, 1);
    assert.equal(retryRes.remainingFailed.length, 0);
    const backInOutbox = readOutbox(USER_A, store, sixthAt + 5000);
    assert.equal(backInOutbox.length, 1);
    assert.equal(backInOutbox[0].tries, 0);

    // 超過 30 天的失敗清單項目自動過期清除；刪除功能可手動移除
    store.setItem(
      answerOutboxFailedKey(USER_A),
      JSON.stringify([
        {
          questionId: "114-3_FA_002",
          selectedOption: "C",
          reason: "bad_row",
          at: NOW - ANSWER_OUTBOX_MAX_AGE_MS - 10_000,
          failedAt: NOW - ANSWER_OUTBOX_MAX_AGE_MS - 10_000,
        },
        {
          questionId: "114-3_FA_003",
          selectedOption: "D",
          reason: "bad_row",
          at: NOW,
          failedAt: NOW,
        },
      ]),
    );
    assert.deepEqual(
      readFailedOutbox(USER_A, store, NOW).map((e) => e.questionId),
      ["114-3_FA_003"],
    );
    removeFailedOutboxEntries(USER_A, ["114-3_FA_003"], store, NOW);
    assert.deepEqual(readFailedOutbox(USER_A, store, NOW), []);
  });

  await test("18a-3：已知考卷答案檔讀不到時整批不寫、回 retryable: true、佇列保留；RPC 寫入筆數不足回報差額且只移除確認收下題目（#6）", async () => {
    const knownPapers = new Set(["114-3_FA", "114-3_BM"]);
    let rpcCalls = 0;

    // 1. 已知考卷 114-3_FA 讀檔回 null（模擬 ASSETS 暫時失敗）→ 整批一筆都不寫，回 retryable: true
    const brokenLookup = createCachedAnswerLookup(async (paperKey) => {
      if (paperKey === "114-3_BM") return [{ id: "114-3_BM_001", answer: "A" }];
      return null; // 114-3_FA 暫時讀不到
    });
    const prepBroken = await prepareGradedRows(
      [
        { questionId: "114-3_BM_001", selectedOption: "A" },
        { questionId: "114-3_FA_001", selectedOption: "D" },
      ],
      brokenLookup,
      { knownPapers },
    );
    assert.deepEqual(prepBroken, {
      ok: false,
      reason: "answer_data_unavailable",
      retryable: true,
    });

    const execBroken = await executeGradedSubmit(
      [
        { questionId: "114-3_BM_001", selectedOption: "A" },
        { questionId: "114-3_FA_001", selectedOption: "D" },
      ],
      brokenLookup,
      async (chunk) => {
        rpcCalls += 1;
        return { data: chunk.length, error: null };
      },
      { knownPapers },
    );
    assert.equal(rpcCalls, 0, "答案檔暫時讀不到時絕不可呼叫 RPC 寫入任何一筆");
    assert.equal(execBroken.ok, false);
    assert.equal(execBroken.retryable, true);
    assert.equal(execBroken.reason, "answer_data_unavailable");

    // 透過 flushOutbox 驗證：佇列完整保留且 tries 維持 0
    const store = createKeyedMemoryStorage();
    enqueueOutbox(
      USER_A,
      [{ questionId: "114-3_FA_001", selectedOption: "D", at: NOW }],
      store,
      ANSWER_OUTBOX_MAX,
      NOW,
    );
    const flushBroken = await flushOutbox(
      USER_A,
      async (rows) =>
        executeGradedSubmit(
          rows,
          brokenLookup,
          async (chunk) => {
            rpcCalls += 1;
            return { data: chunk.length, error: null };
          },
          { knownPapers },
        ),
      { storage: store, now: NOW },
    );
    assert.equal(flushBroken.ok, false);
    assert.equal(flushBroken.retryable, true);
    assert.equal(flushBroken.remaining, 1);
    assert.equal(readOutbox(USER_A, store, NOW)[0].tries, 0);

    // 2. 混合合法題 + 未知考卷題：合法題寫入並進 acceptedIds，未知題進 rejectedIds 且不回 ok: true；outbox 只移除合法題
    const okLookup = createCachedAnswerLookup(async (paperKey) => {
      if (paperKey === "114-3_FA") return [{ id: "114-3_FA_001", answer: "D" }];
      return null;
    });
    const storePartial = createKeyedMemoryStorage();
    enqueueOutbox(
      USER_A,
      [
        { questionId: "114-3_FA_001", selectedOption: "D", at: NOW },
        { questionId: "999-9_ZZ_001", selectedOption: "A", at: NOW },
      ],
      storePartial,
      ANSWER_OUTBOX_MAX,
      NOW,
    );
    const flushPartial = await flushOutbox(
      USER_A,
      async (rows) =>
        executeGradedSubmit(
          rows,
          okLookup,
          async (chunk) => ({ data: chunk.length, error: null }),
          { knownPapers },
        ),
      { storage: storePartial, now: NOW },
    );
    assert.equal(flushPartial.ok, false);
    assert.equal(flushPartial.flushed, 1, "合法題應確認收下並移除");
    assert.equal(flushPartial.remaining, 1, "永久拒絕題保留待累計至失敗清單");
    const leftAfterPartial = readOutbox(USER_A, storePartial, NOW);
    assert.equal(leftAfterPartial[0].questionId, "999-9_ZZ_001");
    assert.equal(leftAfterPartial[0].tries, 1);

    // 3. 資料庫 RPC 回傳寫入筆數少於送出的合法筆數 → 不回 ok: true、回報差額且 retryable: false
    const mismatchLookup = createCachedAnswerLookup(async () => [
      { id: "114-3_FA_001", answer: "D" },
      { id: "114-3_FA_002", answer: "A" },
    ]);
    const mismatchRes = await executeGradedSubmit(
      [
        { questionId: "114-3_FA_001", selectedOption: "D" },
        { questionId: "114-3_FA_002", selectedOption: "A" },
      ],
      mismatchLookup,
      async () => ({ data: 1, error: null }), // 資料庫過濾掉 1 筆
      { knownPapers },
    );
    assert.equal(mismatchRes.ok, false);
    assert.equal(mismatchRes.retryable, false);
    assert.equal(mismatchRes.reason, "partial_write_mismatch");
    assert.equal(mismatchRes.expectedCount, 2);
    assert.equal(mismatchRes.writtenCount, 1);
  });

  await test("18a-4：1,001 題交卷分三批（500+500+1），兩批成功一批失敗時只有失敗那批進 outbox，且伺服器拒絕不誤報網路不穩（#7）", async () => {
    const store = createKeyedMemoryStorage();
    const rows = Array.from({ length: 1001 }, (_, i) => {
      const paperNo = Math.floor(i / 80) + 1;
      const qNo = (i % 80) + 1;
      return {
        questionId: `${String(100 + paperNo)}-1_MS_${String(qNo).padStart(3, "0")}`,
        selectedOption: (["A", "B", "C", "D"] as const)[i % 4],
        at: NOW + i,
      };
    });

    const batchSizes: number[] = [];
    let callIdx = 0;
    const res = await submitAnswersChunked({
      userId: USER_A,
      rows,
      quizMode: "practice",
      storage: store,
      now: NOW,
      isOnline: () => true,
      submitFn: async (batch) => {
        callIdx += 1;
        batchSizes.push(batch.length);
        if (callIdx <= 2) {
          return { ok: true, acceptedIds: batch.map((r) => r.questionId) };
        }
        return { ok: false, retryable: true, reason: "503 Service Unavailable", acceptedIds: [] };
      },
    });

    assert.deepEqual(batchSizes, [500, 500, 1], "1,001 題應切成 500 + 500 + 1 三批送出");
    assert.equal(res.ok, false);
    assert.equal(res.status, "queued");
    assert.equal(res.acceptedIds.length, 1000, "前兩批 1,000 題應已確認收下");
    assert.equal(res.queuedIds.length, 1, "只有失敗的第 3 批（1 題）進 outbox");
    assert.equal(res.isNetworkError, false);
    assert.ok(!res.message.includes("網路不穩"), "伺服器 503 不應誤報「網路不穩」");
    const queued = readOutbox(USER_A, store, NOW);
    assert.equal(queued.length, 1);
    assert.equal(queued[0].questionId, rows[1000].questionId);

    // 伺服器永久拒絕（如 invalid_question_ids）且在線上：回傳 status=failed 且絕不顯示「網路不穩」
    const storePerm = createKeyedMemoryStorage();
    const permRes = await submitAnswersChunked({
      userId: USER_A,
      rows: [{ questionId: "114-3_FA_001", selectedOption: "A", at: NOW }],
      quizMode: "practice",
      storage: storePerm,
      now: NOW,
      isOnline: () => true,
      submitFn: async () => ({
        ok: false,
        retryable: false,
        reason: "invalid_question_ids",
        acceptedIds: [],
      }),
    });
    assert.equal(permRes.ok, false);
    assert.equal(permRes.status, "failed");
    assert.equal(permRes.isNetworkError, false);
    assert.ok(!permRes.message.includes("網路不穩"));
    assert.ok(permRes.message.includes("題號已失效或格式不符"));

    // 真正網路例外（fetch 拋錯）才顯示「網路不穩」
    const storeNet = createKeyedMemoryStorage();
    const netRes = await submitAnswersChunked({
      userId: USER_A,
      rows: [{ questionId: "114-3_FA_001", selectedOption: "A", at: NOW }],
      quizMode: "practice",
      storage: storeNet,
      now: NOW,
      isOnline: () => true,
      submitFn: async () => {
        throw new TypeError("Failed to fetch");
      },
    });
    assert.equal(netRes.ok, false);
    assert.equal(netRes.status, "queued");
    assert.equal(netRes.isNetworkError, true);
    assert.ok(netRes.message.includes("網路不穩"));
  });

  await test("18a-5：兩分頁交錯新增與刪除待送項目，不會互相覆蓋（#3）", () => {
    const shared = createKeyedMemoryStorage();

    // 模擬 Codex #3 重現：兩個分頁先讀到同一個空佇列，再以交錯順序各自寫入不同題號
    assert.deepEqual(readOutbox(USER_A, shared, NOW), []);
    assert.deepEqual(readOutbox(USER_A, shared, NOW), []);

    // 透過包裝 storage 驗證：分頁 A 寫 Q1 僅寫 Q1 專屬鍵，分頁 B 寫 Q2 僅寫 Q2 專屬鍵
    const writtenByTabA: string[] = [];
    const writtenByTabB: string[] = [];
    const tabAStore = {
      get length() {
        return shared.length;
      },
      key: (i: number) => shared.key(i),
      getItem: (k: string) => shared.getItem(k),
      setItem: (k: string, v: string) => {
        writtenByTabA.push(k);
        shared.setItem(k, v);
      },
      removeItem: (k: string) => shared.removeItem(k),
    };
    const tabBStore = {
      get length() {
        return shared.length;
      },
      key: (i: number) => shared.key(i),
      getItem: (k: string) => shared.getItem(k),
      setItem: (k: string, v: string) => {
        writtenByTabB.push(k);
        shared.setItem(k, v);
      },
      removeItem: (k: string) => shared.removeItem(k),
    };

    const resA = enqueueOutbox(
      USER_A,
      [{ questionId: "114-3_FA_001", selectedOption: "A", at: NOW }],
      tabAStore,
      ANSWER_OUTBOX_MAX,
      NOW,
    );
    const resB = enqueueOutbox(
      USER_A,
      [{ questionId: "114-3_FA_002", selectedOption: "B", at: NOW + 1 }],
      tabBStore,
      ANSWER_OUTBOX_MAX,
      NOW + 1,
    );

    assert.equal(resA.written, true);
    assert.equal(resB.written, true);
    assert.deepEqual(writtenByTabA, [answerOutboxItemKey(USER_A, "114-3_FA_001", NOW)]);
    assert.deepEqual(writtenByTabB, [answerOutboxItemKey(USER_A, "114-3_FA_002", NOW + 1)]);

    const combined = readOutbox(USER_A, shared, NOW + 2);
    assert.deepEqual(
      combined.map((e) => `${e.questionId}:${e.selectedOption}`),
      ["114-3_FA_001:A", "114-3_FA_002:B"],
      "兩分頁各自新增的兩題都必須保留",
    );

    // 交錯刪除 Q1 與新增 Q3：刪除 Q1 只刪 Q1 專屬鍵，不動 Q2 與 Q3
    removeOutboxEntries(USER_A, [{ questionId: "114-3_FA_001", at: NOW }], tabAStore, NOW + 3);
    enqueueOutbox(
      USER_A,
      [{ questionId: "114-3_FA_003", selectedOption: "C", at: NOW + 3 }],
      tabBStore,
      ANSWER_OUTBOX_MAX,
      NOW + 3,
    );
    assert.deepEqual(
      readOutbox(USER_A, shared, NOW + 4).map((e) => `${e.questionId}:${e.selectedOption}`),
      ["114-3_FA_002:B", "114-3_FA_003:C"],
    );
  });

  await test("18a-6：v1 和 v2 佇列以原有時間搬到 v3，每次作答各留一筆", () => {
    const store = createKeyedMemoryStorage({
      [answerOutboxKey(USER_A)]: JSON.stringify([
        { questionId: "114-3_FA_001", selectedOption: "A", at: NOW - 2000, tries: 1 },
        { questionId: "114-3_FA_002", selectedOption: "B", at: NOW - 1000, tries: 0 },
      ]),
      // 模擬已有較新的 v2 同題答案，搬移舊格式時不可用舊答案蓋掉新答案
      [`answers:outbox:v2:${USER_A}:114-3_FA_001`]: JSON.stringify({
        questionId: "114-3_FA_001",
        selectedOption: "D",
        at: NOW - 500,
        tries: 0,
      }),
    });

    const entries = readOutbox(USER_A, store, NOW);
    assert.deepEqual(entries, [
      { questionId: "114-3_FA_001", selectedOption: "A", at: NOW - 2000, tries: 1 },
      { questionId: "114-3_FA_002", selectedOption: "B", at: NOW - 1000, tries: 0 },
      { questionId: "114-3_FA_001", selectedOption: "D", at: NOW - 500, tries: 0 },
    ]);
    assert.equal(store.getItem(answerOutboxKey(USER_A)), null, "搬移完成後舊陣列 key 應清掉");
    assert.ok(store.getItem(answerOutboxItemKey(USER_A, "114-3_FA_001", NOW - 500)));
    assert.ok(store.getItem(answerOutboxItemKey(USER_A, "114-3_FA_002", NOW - 1000)));
    assert.equal(store.getItem(`answers:outbox:v2:${USER_A}:114-3_FA_001`), null);
  });

  await test("AE：同題只確認回傳的事件鍵，重置拒收與重複皆可清理", async () => {
    const store = createKeyedMemoryStorage();
    const q = "114-3_FA_001";
    enqueueOutbox(USER_A, [
      { questionId: q, selectedOption: "B", at: NOW - 3000 },
      { questionId: q, selectedOption: "A", at: NOW - 1000 },
    ], store, ANSWER_OUTBOX_MAX, NOW);

    const partial = await flushOutbox(USER_A, async (rows) => {
      assert.deepEqual(rows.map((r) => r.at), [NOW - 3000, NOW - 1000]);
      return {
        ok: false, retryable: true, reason: "network_error",
        acceptedIds: [], resetRejectedIds: [q],
        eventResults: [{ k: answerOutboxItemKey(USER_A, q, NOW - 3000), status: "rejected_reset" }],
      };
    }, { storage: store, now: NOW });
    assert.equal(partial.flushed, 0);
    assert.deepEqual(readOutbox(USER_A, store, NOW).map((r) => r.at), [NOW - 1000]);

    const duplicate = await flushOutbox(USER_A, async () => ({
      ok: true, acceptedIds: [q], duplicateIds: [q],
      eventResults: [{ k: answerOutboxItemKey(USER_A, q, NOW - 1000), status: "duplicate" }],
    }), { storage: store, now: NOW });
    assert.equal(duplicate.flushed, 1);
    assert.equal(duplicate.remaining, 0);
  });

  await test("AE R1：未知題號完成後出列，不重試或顯示錯誤", async () => {
    const rows = ["114-3_FA_001", "114-3_FA_999", "114-3_FA_002"].map((questionId, index) => ({
      questionId,
      selectedOption: "A",
      at: NOW - 3000 + index * 1000,
    }));
    const unknownId = rows[1].questionId;
    const answers = new Map(rows.map(({ questionId }) => [questionId, "A"]));
    let rpcCalls = 0;
    const submit = async (batch: Parameters<OutboxMod.SubmitAnswersFn>[0]) => {
      const result = await executeGradedSubmit(batch, async () => answers, async (chunk) => {
        rpcCalls += 1;
        return {
          data: chunk.map(({ q, k }) => ({ k, status: q === unknownId ? "unknown" : "ok" })),
          error: null,
        };
      }, { eventUserId: USER_A });
      assert.equal(result.ok, true);
      assert.equal(result.writtenCount, 2);
      assert.deepEqual(result.acceptedIds, [rows[0].questionId, rows[2].questionId]);
      return result;
    };

    const store = createKeyedMemoryStorage();
    enqueueOutbox(USER_A, rows, store, ANSWER_OUTBOX_MAX, NOW);
    const flushed = await flushOutbox(USER_A, submit, { storage: store, now: NOW });
    assert.equal(flushed.ok, true);
    assert.equal(flushed.remaining, 0);
    await flushOutbox(USER_A, submit, { storage: store, now: NOW });
    assert.equal(rpcCalls, 1);
    assert.deepEqual(readFailedOutbox(USER_A, store, NOW), []);
    assert.equal(readOutboxBackoff(USER_A, store, NOW), null);

    enqueueOutbox(USER_A, rows, store, ANSWER_OUTBOX_MAX, NOW);
    const immediate = await submitAnswersChunked({
      userId: USER_A, rows, quizMode: "quiz", submitFn: submit, storage: store, now: NOW,
    });
    assert.equal(immediate.ok, true);
    assert.equal(immediate.status, "saved");
    assert.equal(immediate.reason, undefined);
    assert.deepEqual(immediate.queuedIds, []);
    assert.deepEqual(immediate.failedIds, []);
    assert.deepEqual(readOutbox(USER_A, store, NOW), []);
  });

  console.log(`\n全部通過：${passed} 項測試`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
