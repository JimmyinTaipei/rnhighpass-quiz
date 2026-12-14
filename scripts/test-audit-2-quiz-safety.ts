/**
 * audit-2-quiz-safety 單元測試（涵蓋 A06、A07、A08、A09／B16、B05、C01）：
 * 執行：node --experimental-strip-types scripts/test-audit-2-quiz-safety.ts
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import module from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import type * as OutboxMod from "../src/lib/answer-outbox";
import type * as QuizUtilsMod from "../src/lib/quiz-utils";
import type * as QuizResumeMod from "../src/lib/quiz-resume";
import type * as ViewerAuthMod from "../src/lib/viewer-auth";
import type * as KeyStoreMod from "../src/lib/ai/key-store";
import type * as FavoritesStateMod from "../src/lib/favorites-state";
import type * as MockSessionMod from "../src/lib/mock-exam/session";
import type * as ExamInlineImagesMod from "../src/lib/exam-inline-images";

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

function createKeyedMemoryStorage(initial: Record<string, string> = {}) {
  const map = new Map<string, string>(Object.entries(initial));
  return {
    map,
    get length() {
      return map.size;
    },
    key(index: number) {
      return [...map.keys()][index] ?? null;
    },
    getItem(k: string) {
      return map.has(k) ? map.get(k)! : null;
    },
    setItem(k: string, v: string) {
      map.set(k, v);
    },
    removeItem(k: string) {
      map.delete(k);
    },
  };
}

let passed = 0;
async function test(name: string, fn: () => void | Promise<void>) {
  await fn();
  passed += 1;
  console.log(`  ✓ ${name}`);
}

const NOW = 1_760_000_000_000;
const DAY_MS = 24 * 60 * 60 * 1000;
const USER_A = "user-audit2-a";
const USER_B = "user-audit2-b";

async function main() {
  const outbox = (await import("../src/lib/answer-outbox")) as typeof OutboxMod;
  const quizUtils = (await import("../src/lib/quiz-utils")) as typeof QuizUtilsMod;
  const quizResume = (await import("../src/lib/quiz-resume")) as typeof QuizResumeMod;
  const viewerAuth = (await import("../src/lib/viewer-auth")) as typeof ViewerAuthMod;
  const keyStore = (await import("../src/lib/ai/key-store")) as typeof KeyStoreMod;
  const favState = (await import("../src/lib/favorites-state")) as typeof FavoritesStateMod;
  const mockSession = (await import("../src/lib/mock-exam/session")) as typeof MockSessionMod;
  const inlineImg = (await import("../src/lib/exam-inline-images")) as typeof ExamInlineImagesMod;

  console.log("=== 1. A06：過期／拒收模擬考 0 題入帳不顯示已記錄 ===");

  await test("A06-1：空待送陣列回 status=idle 且不呼叫 submitFn", async () => {
    const store = createKeyedMemoryStorage();
    let calls = 0;
    const res = await outbox.submitAnswersChunked({
      userId: USER_A,
      rows: [],
      quizMode: "mock",
      storage: store,
      now: NOW,
      submitFn: async () => {
        calls += 1;
        return { ok: true, acceptedIds: [] };
      },
    });
    assert.equal(calls, 0);
    assert.equal(res.ok, true);
    assert.equal(res.status, "idle");
    assert.deepEqual(res.acceptedIds, []);
  });

  await test("A06-2：31 天前過期模擬考 0 題送出，回 ok=false、status=discarded、retryable=false（絕不回 saved）", async () => {
    const store = createKeyedMemoryStorage();
    let calls = 0;
    const res = await outbox.submitAnswersChunked({
      userId: USER_A,
      rows: [{ questionId: "114-3_FA_001", selectedOption: "A", at: NOW - 31 * DAY_MS }],
      quizMode: "mock",
      storage: store,
      now: NOW,
      submitFn: async () => {
        calls += 1;
        return { ok: true, acceptedIds: ["114-3_FA_001"] };
      },
    });
    assert.equal(calls, 0, "過期題目不應送出請求");
    assert.equal(res.ok, false);
    assert.equal(res.status, "discarded");
    assert.equal(res.reason, "expired");
    assert.equal(res.retryable, false);
    assert.deepEqual(res.acceptedIds, []);
    assert.deepEqual(res.expiredIds, ["114-3_FA_001"]);
    assert.ok(!res.message.includes("作答已記錄"));
  });

  await test("A06-3：整批收到 rejected_reset 回 ok=false、status=discarded 且不寫入 recorded 旗標", async () => {
    const store = createKeyedMemoryStorage();
    const flag = `mock-exam:recorded:${USER_A}:114-3:FA:${NOW - 5000}`;
    const q = "114-3_FA_001";
    const key = outbox.answerOutboxItemKey(USER_A, q, NOW - 1000);
    const res = await outbox.submitAnswersChunked({
      userId: USER_A,
      rows: [{ questionId: q, selectedOption: "B", at: NOW - 1000, recordedFlag: flag }],
      quizMode: "mock",
      storage: store,
      now: NOW,
      submitFn: async () => ({
        ok: true,
        acceptedIds: [],
        resetRejectedIds: [q],
        eventResults: [{ k: key, status: "rejected_reset" }],
      }),
    });
    assert.equal(res.ok, false);
    assert.equal(res.status, "discarded");
    assert.equal(res.reason, "rejected_reset");
    assert.equal(res.retryable, false);
    assert.deepEqual(res.acceptedIds, []);
    assert.deepEqual(res.resetRejectedIds, [q]);
    assert.equal(store.getItem(flag), null, "全批 rejected_reset 絕不可寫入 recordedFlag");

    // flushOutbox 路徑同樣不得寫入 recordedFlag
    outbox.enqueueOutbox(
      USER_A,
      [{ questionId: q, selectedOption: "B", at: NOW - 1000, recordedFlag: flag }],
      store,
      outbox.ANSWER_OUTBOX_MAX,
      NOW,
    );
    const flushed = await outbox.flushOutbox(
      USER_A,
      async () => ({
        ok: true,
        acceptedIds: [],
        resetRejectedIds: [q],
        eventResults: [{ k: key, status: "rejected_reset" }],
      }),
      { storage: store, now: NOW },
    );
    assert.equal(flushed.flushed, 0);
    assert.equal(flushed.remaining, 0);
    assert.equal(store.getItem(flag), null, "flushOutbox 遇到 rejected_reset 不可寫入 recordedFlag");
  });

  await test("A06-4：混合批次（1 題確認入帳＋1 題過期）顯示實際筆數；duplicate 視為確認入帳", async () => {
    const store = createKeyedMemoryStorage();
    const mixed = await outbox.submitAnswersChunked({
      userId: USER_A,
      rows: [
        { questionId: "114-3_FA_001", selectedOption: "A", at: NOW - 31 * DAY_MS },
        { questionId: "114-3_FA_002", selectedOption: "C", at: NOW - 1000 },
      ],
      quizMode: "mock",
      storage: store,
      now: NOW,
      submitFn: async (batch) => ({
        ok: true,
        acceptedIds: batch.map((r) => r.questionId),
      }),
    });
    assert.equal(mixed.ok, true);
    assert.equal(mixed.status, "saved");
    assert.deepEqual(mixed.acceptedIds, ["114-3_FA_002"]);
    assert.deepEqual(mixed.expiredIds, ["114-3_FA_001"]);
    assert.ok(mixed.message.includes("1 題"), "混合批次文案應顯示實際入帳與過期筆數");

    const dupKey = outbox.answerOutboxItemKey(USER_A, "114-3_FA_003", NOW - 500);
    const dup = await outbox.submitAnswersChunked({
      userId: USER_A,
      rows: [{ questionId: "114-3_FA_003", selectedOption: "D", at: NOW - 500 }],
      quizMode: "mock",
      storage: store,
      now: NOW,
      submitFn: async () => ({
        ok: true,
        acceptedIds: ["114-3_FA_003"],
        duplicateIds: ["114-3_FA_003"],
        eventResults: [{ k: dupKey, status: "duplicate" }],
      }),
    });
    assert.equal(dup.ok, true);
    assert.equal(dup.status, "saved");
    assert.deepEqual(dup.acceptedIds, ["114-3_FA_003"]);
  });

  console.log("\n=== 2. A07：錯題移出數排除 late 舊事件與未確認寫入 ===");

  await test("A07-1：computeRemovedMistakeCount 只計入 saveStatus=saved，排除 saved_late／queued／failed／discarded", () => {
    const prior = ["Q1", "Q2", "Q3", "Q4", "Q5", "Q6"];
    const count = quizUtils.computeRemovedMistakeCount(prior, [
      { questionId: "Q1", isCorrect: true, saveStatus: "saved" },
      { questionId: "Q2", isCorrect: true, saveStatus: "saved_late" },
      { questionId: "Q3", isCorrect: true, saveStatus: "queued" },
      { questionId: "Q4", isCorrect: true, saveStatus: "failed" },
      { questionId: "Q5", isCorrect: true, saveStatus: "discarded" },
      { questionId: "Q6", isCorrect: false, saveStatus: "saved" },
    ]);
    assert.equal(count, 1, "僅確認更新最新狀態且答對的 Q1 可計入移出數");
  });

  await test("A07-2：續答快照完整保留 saved_late 狀態，還原後不誤算為 saved", () => {
    const store = createKeyedMemoryStorage();
    const written = quizResume.writeResumableQuiz(
      {
        v: 2,
        userId: USER_A,
        roundId: "r-a07",
        kind: "chapter",
        label: "測試章節",
        baseHref: "/chapters/1/quiz",
        scopeKey: "chapter:1",
        questionIds: ["114-3_FA_001"],
        currentIndex: 0,
        optionOrders: ["ABCD"],
        feedback: "immediate",
        lockedFeedback: "immediate",
        seenIds: [],
        feedbackSwitchedToImmediate: false,
        answers: {
          "114-3_FA_001": {
            s: "A",
            sub: true,
            f: "A",
            at: NOW,
            m: 0,
            sec: 5,
            rec: true,
            st: "saved_late",
          },
        },
        elapsedMs: 5000,
        complete: false,
        updatedAt: NOW,
      },
      store,
    );
    assert.equal(written.ok, true);
    const raw = store.getItem(quizResume.quizResumeStorageKey(USER_A));
    const parsed = quizResume.parseResumableQuizRaw(raw);
    assert.equal(parsed.ok, true);
    if (parsed.ok) {
      assert.equal(parsed.session.answers["114-3_FA_001"]?.st, "saved_late");
    }
  });

  console.log("\n=== 3. A08：暫時查不到身分不誤清 AI 金鑰 ===");

  await test("A08-1：classifyAuthUserResponse 區分 authenticated／unauthenticated／unavailable", () => {
    assert.equal(viewerAuth.classifyAuthUserResponse({ id: USER_A }, null).status, "authenticated");
    assert.equal(viewerAuth.classifyAuthUserResponse(null, null).status, "unauthenticated");
    assert.equal(
      viewerAuth.classifyAuthUserResponse(null, { name: "AuthSessionMissingError", status: 400 }).status,
      "unauthenticated",
    );
    assert.equal(
      viewerAuth.classifyAuthUserResponse(null, { name: "AuthApiError", status: 401, code: "session_expired" }).status,
      "unauthenticated",
    );
    assert.equal(
      viewerAuth.classifyAuthUserResponse(null, { name: "AuthRetryableFetchError", status: 503 }).status,
      "unavailable",
    );
    assert.equal(
      viewerAuth.classifyAuthUserResponse(null, { name: "AuthUnknownError", status: 500, message: "gateway timeout" }).status,
      "unavailable",
    );
    assert.equal(viewerAuth.classifyApiMeHttpResponse(false, { authStatus: "unavailable" }), "unavailable");
    assert.equal(viewerAuth.classifyApiMeHttpResponse(true, { authStatus: "unavailable" }), "unavailable");
    assert.equal(viewerAuth.classifyApiMeHttpResponse(true, { authStatus: "unauthenticated", loggedIn: false, userId: null }), "unauthenticated");
    assert.equal(viewerAuth.classifyApiMeHttpResponse(true, { authStatus: "authenticated", loggedIn: true, userId: USER_A }), "authenticated");
  });

  await test("A08-2：暫時無法驗證不呼叫 reconcileKey(null)，保留有效 AI 金鑰；確認登出／換帳號才清除", () => {
    const fakeLocal = createKeyedMemoryStorage();
    const prevWindow = (globalThis as unknown as { window?: unknown }).window;
    const prevLocalStorage = (globalThis as unknown as { localStorage?: unknown }).localStorage;
    Object.defineProperty(globalThis, "localStorage", { value: fakeLocal, configurable: true, writable: true });
    Object.defineProperty(globalThis, "window", {
      value: {
        localStorage: fakeLocal,
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => true,
      },
      configurable: true,
      writable: true,
    });
    try {
      const sampleKey = "AIzaSyAudit2TestKeyValue1234567890";
      assert.equal(keyStore.storeKey(USER_A, sampleKey), true);
      assert.equal(keyStore.readKey(USER_A), sampleKey);

      // 暫時無法驗證：ViewerProvider 不執行 reconcileKey
      if (viewerAuth.shouldReconcileAiKeyForStatus("unavailable")) {
        keyStore.reconcileKey(null);
      }
      assert.equal(keyStore.readKey(USER_A), sampleKey, "Auth 暫時失敗時有效 AI 金鑰必須完整保留");

      // 確認換帳號 B：執行 reconcileKey(USER_B) 清除 USER_A 金鑰
      assert.equal(viewerAuth.shouldReconcileAiKeyForStatus("authenticated"), true);
      keyStore.reconcileKey(USER_B);
      assert.equal(keyStore.readKey(USER_A), null, "確認換帳號後應清除原帳號 AI 金鑰");

      // 重新存 USER_B 金鑰，確認登出（unauthenticated）才清除
      assert.equal(keyStore.storeKey(USER_B, sampleKey), true);
      assert.equal(viewerAuth.shouldReconcileAiKeyForStatus("unauthenticated"), true);
      keyStore.reconcileKey(null);
      assert.equal(keyStore.readKey(USER_B), null, "確認未登入後應清除 AI 金鑰");
    } finally {
      Object.defineProperty(globalThis, "window", { value: prevWindow, configurable: true, writable: true });
      Object.defineProperty(globalThis, "localStorage", { value: prevLocalStorage, configurable: true, writable: true });
    }
  });

  console.log("\n=== 4. A09＋B16：收藏查詢部分失敗保留同帳號快取，不以假空陣列覆蓋 ===");

  await test("A09-1：表格查詢失敗時保留原快取表格，只更新成功的題目與知識頁，並維持 pending 狀態", () => {
    const prev = new Set([
      "question:q-old",
      "knowledge:hf",
      "table:kb-tbl-1",
      "table:kb-tbl-2",
      "question:q-pending-add",
    ]);
    const pending = new Set(["question:q-pending-add"]);
    const partialSnapshot: FavoritesStateMod.PartialFavoriteSnapshot = {
      ids: ["q-new"],
      knowledge: ["hf", "dm"],
      tables: undefined, // 模擬表格查詢失敗
      errors: { question: false, knowledge: false, table: true },
    };
    const merged = favState.mergeFavoriteSets(prev, partialSnapshot, pending);
    assert.equal(favState.hasAnySuccessfulCategory(partialSnapshot), true);
    assert.equal(merged.has("question:q-new"), true);
    assert.equal(merged.has("question:q-old"), false);
    assert.equal(merged.has("question:q-pending-add"), true, "送出中的樂觀收藏應保留");
    assert.equal(merged.has("knowledge:hf"), true);
    assert.equal(merged.has("knowledge:dm"), true);
    assert.equal(merged.has("table:kb-tbl-1"), true, "查詢失敗的表格類別應保留上一份快取");
    assert.equal(merged.has("table:kb-tbl-2"), true, "查詢失敗的表格類別應保留上一份快取");
  });

  await test("A09-2：三類全失敗保留全部快取且不標為可寫回；全新帳號三類成功回空陣列正常歸零", () => {
    const prev = new Set(["question:q1", "table:kb-tbl-1"]);
    const allFailed: FavoritesStateMod.PartialFavoriteSnapshot = {
      errors: { question: true, knowledge: true, table: true },
    };
    assert.equal(favState.hasAnySuccessfulCategory(allFailed), false);
    assert.deepEqual([...favState.mergeFavoriteSets(prev, allFailed)], [...prev]);

    const freshEmpty: FavoritesStateMod.PartialFavoriteSnapshot = {
      ids: [],
      knowledge: [],
      tables: [],
      errors: { question: false, knowledge: false, table: false },
    };
    assert.equal(favState.hasAnySuccessfulCategory(freshEmpty), true);
    assert.deepEqual([...favState.mergeFavoriteSets(prev, freshEmpty)], []);
  });

  console.log("\n=== 5. B05：模擬考交卷快照寫入並回讀驗證 ===");

  await test("B05-1：persistAndVerifyFinishedSession 核對 startedAt、finishedAt 與全部答案；寫入失敗或回讀不符回 false", () => {
    const questions = [
      {
        id: "114-3_FA_001",
        question_no: 1,
        stem: "題幹 1",
        option_a: "A",
        option_b: "B",
        option_c: "C",
        option_d: "D",
        answer: "A",
        images: [],
      },
    ];
    const finished: MockSessionMod.ExamSession = {
      version: 1,
      startedAt: NOW - 60_000,
      finishedAt: NOW,
      orders: { "114-3_FA_001": ["A", "B", "C", "D"] },
      answers: { "114-3_FA_001": "B" },
      marks: {},
      index: 0,
      zoom: 100,
    };

    const goodStore = createKeyedMemoryStorage();
    assert.equal(
      mockSession.persistAndVerifyFinishedSession("114-3", "FA", finished, questions, "guest", goodStore),
      true,
    );

    // 模擬寫入失敗（容量滿 / 無痕停用）
    const throwingStore = {
      getItem: () => null,
      setItem: () => {
        throw new Error("QuotaExceededError");
      },
      removeItem: () => {},
    };
    assert.equal(
      mockSession.persistAndVerifyFinishedSession("114-3", "FA", finished, questions, "guest", throwingStore),
      false,
    );

    // 模擬寫入靜默失效，回讀仍然是未交卷舊版
    const staleStore = createKeyedMemoryStorage({
      [mockSession.sessionStorageKey("114-3", "FA", "guest")]: JSON.stringify({
        ...finished,
        finishedAt: null,
        answers: {},
      }),
    });
    const silentFailStore = {
      getItem: (k: string) => staleStore.getItem(k),
      setItem: () => {
        // 靜默未寫入
      },
      removeItem: (k: string) => staleStore.removeItem(k),
    };
    assert.equal(
      mockSession.persistAndVerifyFinishedSession("114-3", "FA", finished, questions, "guest", silentFailStore),
      false,
      "回讀與本次交卷快照不符時必須回傳 false",
    );
  });

  console.log("\n=== 6. C01：選項行內破圖重試狀態與無巢狀按鈕結構 ===");

  await test("C01-1：選項破圖登記與重試只遞增該選項失敗圖片 attempt，且絕不更動作答狀態", () => {
    const imgA = { src: inlineImg.examImageSrc("105-2_PC_011_A.png"), alt: "105-2_PC_011_A" };
    const imgC = { src: inlineImg.examImageSrc("105-2_PC_011_C.png"), alt: "105-2_PC_011_C" };
    assert.equal(inlineImg.buildExamImageSrc(imgA.src, 0), imgA.src);
    assert.equal(inlineImg.buildExamImageSrc(imgA.src, 2), `${imgA.src}?retry=2`);
    assert.equal(inlineImg.buildExamImageSrc(`${imgA.src}?v=1`, 1), `${imgA.src}?v=1&retry=1`);

    let failed: Record<string, ExamInlineImagesMod.FailedInlineImage[]> = {};
    let attempts: Record<string, number> = {};

    failed = inlineImg.updateFailedInlineImages(failed, "A", imgA, true);
    failed = inlineImg.updateFailedInlineImages(failed, "C", imgC, true);
    assert.equal(failed.A?.length, 1);
    assert.equal(failed.C?.length, 1);

    const retried = inlineImg.retryOptionInlineImages(failed, attempts, "A");
    failed = retried.failedByOption;
    attempts = retried.retryAttempts;
    assert.equal(failed.A, undefined, "重試選項 A 後暫清失敗清單等待重新載圖");
    assert.equal(attempts[imgA.src], 1, "選項 A 破圖重試次數應遞增為 1");
    assert.equal(failed.C?.length, 1, "選項 C 失敗狀態不受影響");
    assert.equal(attempts[imgC.src], undefined);
  });

  await test("C01-2：原始碼結構確認 externalRetry 不含巢狀按鈕、OptionRow 重試鈕移出 radio 按鈕外且阻斷冒泡", () => {
    const examImageSrc = fs.readFileSync(path.join(ROOT, "src/components/ui/ExamImage.tsx"), "utf8");
    const primitivesSrc = fs.readFileSync(path.join(ROOT, "src/components/ui/primitives.tsx"), "utf8");
    const questionCardSrc = fs.readFileSync(path.join(ROOT, "src/components/quiz/QuestionCard.tsx"), "utf8");

    assert.ok(examImageSrc.includes("!externalRetry && ("), "ExamImage 須在 externalRetry 為 true 時省略內部 <button>");
    assert.ok(examImageSrc.includes("e.stopPropagation()"), "ExamImage 行內重試鈕須阻斷冒泡");
    assert.ok(primitivesSrc.includes("aside?: ReactNode"), "OptionRow 須支援按鈕外同列 aside 插槽");
    assert.ok(questionCardSrc.includes("externalRetry: true"), "QuestionCard 選項行內圖須啟用 externalRetry");
    assert.ok(questionCardSrc.includes("重試圖片"), "QuestionCard 須於按鈕外提供獨立重試圖片按鈕");
  });

  console.log(`\n全部通過：${passed} 項測試`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
