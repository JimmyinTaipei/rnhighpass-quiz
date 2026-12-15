/**
 * UT-0 / D2 同組續答測試：
 * 涵蓋隨機抽題、跳題、兩種對答模式、新題／錯題池範圍驗證、離線 outbox 去重與放棄保留、
 * 跨帳號隔離、DeleteMyData／共用電腦登出清除、格式損壞與舊版處理、QuestionTimer 續接，
 * 以及最大題組（1,860 題）本機容量與恢復耗時量測。
 *
 * 執行：node --experimental-strip-types scripts/test-quiz-resume.ts
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import module from "node:module";
import path from "node:path";
import { performance } from "node:perf_hooks";
import { fileURLToPath, pathToFileURL } from "node:url";
import type * as OutboxMod from "../src/lib/answer-outbox";
import type * as LogoutMod from "../src/lib/logout-cleanup";
import type * as TimerMod from "../src/lib/question-timer";
import type * as ResumeMod from "../src/lib/quiz-resume";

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

const { enqueueOutbox, readOutbox } = (await import("../src/lib/answer-outbox")) as typeof OutboxMod;
const { clearUserDeviceAnswersOnLogout } = (await import("../src/lib/logout-cleanup")) as typeof LogoutMod;
const { QuestionTimer } = (await import("../src/lib/question-timer")) as typeof TimerMod;
const {
  buildChapterResumeScopeKey,
  buildCustomResumeScopeKey,
  buildOptionOrdersMap,
  clearResumableQuiz,
  decodeOptionOrder,
  encodeOptionOrder,
  parseResumableQuizRaw,
  QUIZ_RESUME_SCHEMA_VERSION,
  quizResumeStorageKey,
  readResumableQuiz,
  resumeErrorCopy,
  stripResumeParam,
  validateResumableQuizForRoute,
  withResumeParam,
  writeResumableQuiz,
  ownsResumeSnapshot,
} = (await import("../src/lib/quiz-resume")) as typeof ResumeMod;
type ResumableQuizSession = ResumeMod.ResumableQuizSession;

class MemoryStorage {
  private map = new Map<string, string>();
  failSet = false;
  failGet = false;

  get length(): number {
    return this.map.size;
  }
  key(index: number): string | null {
    return [...this.map.keys()][index] ?? null;
  }
  getItem(key: string): string | null {
    if (this.failGet) throw new Error("SecurityError");
    return this.map.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    if (this.failSet) throw new Error("QuotaExceededError");
    this.map.set(key, value);
  }
  removeItem(key: string): void {
    this.map.delete(key);
  }
  clear(): void {
    this.map.clear();
  }
}

let passed = 0;
async function test(name: string, fn: () => void | Promise<void>) {
  await fn();
  passed += 1;
  console.log(`  ✓ ${name}`);
}

function makeIds(n: number, prefix = "115-3_MS_"): string[] {
  return Array.from({ length: n }, (_, i) => `${prefix}${String(i + 1).padStart(3, "0")}`);
}

function makeSession(overrides: Partial<ResumableQuizSession> = {}): ResumableQuizSession {
  const ids = overrides.questionIds ?? makeIds(20);
  return {
    v: QUIZ_RESUME_SCHEMA_VERSION,
    userId: "user-a",
    roundId: "round-001",
    kind: "custom",
    label: "兒科 Ch09 兒童循環系統",
    baseHref: "/quiz/09_%E5%85%92%E7%A7%91/run?chapters=411&count=20&order=random&pool=new",
    scopeKey: buildCustomResumeScopeKey({
      subjectId: "09_兒科",
      chapterIds: [411],
      from: null,
      to: null,
      count: 20,
      order: "random",
      pool: "new",
    }),
    questionIds: ids,
    currentIndex: 3,
    optionOrders: ids.map((_, i) => (i % 2 === 0 ? "BADC" : "CDAB")),
    feedback: "immediate",
    lockedFeedback: "immediate",
    seenIds: [],
    feedbackSwitchedToImmediate: false,
    answers: {
      [ids[0]]: { s: "B", sub: true, f: "B", at: 1734000001000, m: 0, sec: 12, rec: true, st: "saved" },
      [ids[1]]: { s: "C", sub: true, f: "C", at: 1734000002000, m: 1, sec: 18, rec: true, st: "saved" },
      [ids[2]]: { s: "", sub: true, f: "", at: 1734000003000, m: 2, sec: 9, rec: true, st: "queued" },
    },
    elapsedMs: 42_000,
    questionMs: { [ids[3]]: 6_500 },
    complete: false,
    updatedAt: 1734000005000,
    ...overrides,
  };
}

async function main() {
  console.log("UT-0 / D2 同組續答測試");

  await test("舊頁停在 1／20，不能覆寫新頁的 3／20；新頁仍可主動回看第 1 題", () => {
    const old = makeSession({ currentIndex: 0 });
    const next = makeSession({ currentIndex: 2, updatedAt: old.updatedAt + 1 });
    assert.equal(ownsResumeSnapshot(next, old.roundId, old.updatedAt), false);
    assert.equal(ownsResumeSnapshot(next, next.roundId, next.updatedAt), true);
    assert.equal(ownsResumeSnapshot(null, old.roundId, old.updatedAt), false);
    assert.equal(ownsResumeSnapshot(next, "new", undefined), true);
  });

  await test("快照保留打亂與原序兩種開關，不受下一輪偏好影響", () => {
    for (const shuffleOptions of [false, true]) {
      const store = new MemoryStorage();
      const session = makeSession({ shuffleOptions });
      assert.ok(writeResumableQuiz(session, store).ok);
      const restored = readResumableQuiz("user-a", store);
      assert.ok(restored.ok);
      assert.equal(restored.session.shuffleOptions, shuffleOptions);
      assert.deepEqual(restored.session.optionOrders, session.optionOrders);
    }
  });

  await test("隨機 20 題答 3 題停第 4 題：完整保存與還原全部 ID、選項排列、已答狀態與位置", () => {
    const store = new MemoryStorage();
    const session = makeSession();
    const writeRes = writeResumableQuiz(session, store);
    assert.equal(writeRes.ok, true);

    const readRes = readResumableQuiz("user-a", store);
    assert.equal(readRes.ok, true);
    if (!readRes.ok) return;

    const validated = validateResumableQuizForRoute(readRes, {
      userId: "user-a",
      roundId: "round-001",
      scopeKey: session.scopeKey,
      allowedQuestionIds: new Set(session.questionIds),
    });
    assert.equal(validated.ok, true);
    if (!validated.ok) return;

    assert.deepEqual(validated.session.questionIds, session.questionIds);
    assert.deepEqual(validated.session.optionOrders, session.optionOrders);
    assert.equal(validated.session.currentIndex, 3);
    assert.equal(Object.keys(validated.session.answers).length, 3);
    assert.equal(validated.session.answers[session.questionIds[2]].st, "queued");
    assert.equal(validated.session.answers[session.questionIds[2]].rec, true);

    const ordersMap = buildOptionOrdersMap(validated.session);
    assert.deepEqual(ordersMap[session.questionIds[0]], ["B", "A", "D", "C"]);
    assert.deepEqual(ordersMap[session.questionIds[1]], ["C", "D", "A", "B"]);
  });

  await test("跳題還原：答第 1、5 題並停在第 10 題，還原停在第 10 題且中間未答保持空白", () => {
    const store = new MemoryStorage();
    const ids = makeIds(20);
    const session = makeSession({
      questionIds: ids,
      currentIndex: 9,
      answers: {
        [ids[0]]: { s: "A", sub: true, f: "A", at: 1000, m: 0, sec: 5, rec: true, st: "saved" },
        [ids[4]]: { s: "D", sub: true, f: "D", at: 2000, m: 0, sec: 8, rec: true, st: "saved" },
      },
    });
    writeResumableQuiz(session, store);
    const res = readResumableQuiz("user-a", store);
    assert.equal(res.ok, true);
    if (!res.ok) return;
    assert.equal(res.session.currentIndex, 9);
    assert.equal(res.session.answers[ids[1]], undefined);
    assert.equal(res.session.answers[ids[4]].s, "D");
  });

  await test("交卷後顯示模式全選完仍可續答（complete=false），交卷後轉為已完成（already_completed）", () => {
    const store = new MemoryStorage();
    const ids = makeIds(5);
    const allSelected = Object.fromEntries(
      ids.map((id, i) => [id, { s: "A" as const, sub: false, f: null, at: 1000 + i, m: 0, sec: 0 }]),
    );
    const inProgress = makeSession({
      questionIds: ids,
      optionOrders: ids.map(() => "DCBA"),
      feedback: "end",
      lockedFeedback: "end",
      currentIndex: 4,
      answers: allSelected,
      complete: false,
    });
    writeResumableQuiz(inProgress, store);
    const res1 = validateResumableQuizForRoute(readResumableQuiz("user-a", store), {
      userId: "user-a",
      roundId: inProgress.roundId,
      scopeKey: inProgress.scopeKey,
      allowedQuestionIds: new Set(ids),
    });
    assert.equal(res1.ok, true);
    if (res1.ok) {
      assert.equal(res1.session.answers[ids[0]].rec, undefined);
      assert.equal(res1.session.answers[ids[0]].sub, false);
    }

    writeResumableQuiz({ ...inProgress, complete: true }, store);
    const res2 = validateResumableQuizForRoute(readResumableQuiz("user-a", store), {
      userId: "user-a",
      roundId: inProgress.roundId,
      scopeKey: inProgress.scopeKey,
      allowedQuestionIds: new Set(ids),
    });
    assert.equal(res2.ok, false);
    if (!res2.ok) assert.equal(res2.reason, "already_completed");
  });

  await test("新題／錯題池縮小後仍可依範圍合法題庫還原，題目不在範圍內則回報 missing_questions", () => {
    const store = new MemoryStorage();
    const ids = makeIds(10);
    const scopeKey = buildChapterResumeScopeKey({
      chapterId: 411,
      topicId: null,
      withCross: false,
      unansweredOnly: true,
      wrongOnly: false,
      from: null,
      to: null,
    });
    const session = makeSession({
      kind: "chapter",
      questionIds: ids,
      optionOrders: ids.map(() => "ABCD"),
      scopeKey,
    });
    writeResumableQuiz(session, store);

    // 即使新題池目前剩 0 題，只要原 10 題都在本章範圍內就能還原
    const fullChapterScope = new Set([...ids, ...makeIds(5, "115-2_MS_")]);
    const okRes = validateResumableQuizForRoute(readResumableQuiz("user-a", store), {
      userId: "user-a",
      roundId: session.roundId,
      scopeKey,
      allowedQuestionIds: fullChapterScope,
    });
    assert.equal(okRes.ok, true);

    // 若缺少其中一題，絕不默默換題，必須回報 missing_questions
    const shrunkScope = new Set(ids.slice(0, 9));
    const missRes = validateResumableQuizForRoute(readResumableQuiz("user-a", store), {
      userId: "user-a",
      roundId: session.roundId,
      scopeKey,
      allowedQuestionIds: shrunkScope,
    });
    assert.equal(missRes.ok, false);
    if (!missRes.ok) assert.equal(missRes.reason, "missing_questions");
  });

  await test("放棄本輪只清暫存，絕不刪除既有 outbox 待補送事件", () => {
    const store = new MemoryStorage();
    const session = makeSession();
    writeResumableQuiz(session, store);
    enqueueOutbox(
      "user-a",
      [{ questionId: session.questionIds[0], selectedOption: "B", at: Date.now() }],
      store,
    );

    clearResumableQuiz("user-a", { roundId: session.roundId, storage: store });
    assert.equal(readResumableQuiz("user-a", store).ok, false);
    assert.equal(readOutbox("user-a", store).length, 1);
  });

  await test("跨帳號隔離、DeleteMyData 清除與共用電腦登出清除互不影響", () => {
    const store = new MemoryStorage();
    const sA = makeSession({ userId: "user-a", roundId: "round-a" });
    const sB = makeSession({ userId: "user-b", roundId: "round-b" });
    writeResumableQuiz(sA, store);
    writeResumableQuiz(sB, store);

    // 未登入讀不到任何帳號暫存
    const guestRes = readResumableQuiz(null, store);
    assert.equal(guestRes.ok, false);
    if (!guestRes.ok) assert.equal(guestRes.reason, "not_logged_in");

    // 帳號 A 與 B 各自讀自己的
    const readA = readResumableQuiz("user-a", store);
    const readB = readResumableQuiz("user-b", store);
    assert.equal(readA.ok && readA.session.roundId, "round-a");
    assert.equal(readB.ok && readB.session.roundId, "round-b");

    // 若人為篡改 key 內容的 userId，驗出 account_mismatch
    store.setItem(quizResumeStorageKey("user-b"), JSON.stringify(sA));
    const mismatch = readResumableQuiz("user-b", store);
    assert.equal(mismatch.ok, false);
    if (!mismatch.ok) assert.equal(mismatch.reason, "account_mismatch");

    // 恢復 B 後，清除 A（DeleteMyData／共用電腦登出）不影響 B
    writeResumableQuiz(sB, store);
    clearUserDeviceAnswersOnLogout("user-a", store);
    assert.equal(readResumableQuiz("user-a", store).ok, false);
    const readBAfter = readResumableQuiz("user-b", store);
    assert.equal(readBAfter.ok && readBAfter.session.roundId, "round-b");
  });

  await test("同網址新開不繼承、舊輪次 roundId 回報 round_mismatch", () => {
    const store = new MemoryStorage();
    const s1 = makeSession({ roundId: "round-1" });
    const s2 = makeSession({ roundId: "round-2" });
    writeResumableQuiz(s1, store);
    writeResumableQuiz(s2, store);

    assert.equal(withResumeParam(s1.baseHref, "round-1").includes("resume=round-1"), true);
    assert.equal(stripResumeParam(withResumeParam(s1.baseHref, "round-1")), s1.baseHref);

    const stale = validateResumableQuizForRoute(readResumableQuiz("user-a", store), {
      userId: "user-a",
      roundId: "round-1",
      scopeKey: s1.scopeKey,
    });
    assert.equal(stale.ok, false);
    if (!stale.ok) assert.equal(stale.reason, "round_mismatch");
  });

  await test("舊格式、資料損壞、儲存失敗皆明確回報原因且有對應提示文案", () => {
    const store = new MemoryStorage();
    store.setItem(quizResumeStorageKey("user-a"), JSON.stringify({ v: 1, label: "old" }));
    const oldVer = readResumableQuiz("user-a", store);
    assert.equal(oldVer.ok, false);
    if (!oldVer.ok) {
      assert.equal(oldVer.reason, "unsupported_version");
      assert.ok(resumeErrorCopy(oldVer.reason).title.length > 0);
    }

    assert.equal(parseResumableQuizRaw("{bad json").ok, false);
    const badOrders = makeSession({ optionOrders: ["AAAA", ...makeIds(19).map(() => "ABCD")] });
    assert.equal(parseResumableQuizRaw(JSON.stringify(badOrders)).ok, false);
    assert.equal(encodeOptionOrder(["C", "A", "D", "B"]), "CADB");
    assert.deepEqual(decodeOptionOrder("CADB"), ["C", "A", "D", "B"]);
    assert.equal(decodeOptionOrder("AABC"), null);

    store.failSet = true;
    const writeFail = writeResumableQuiz(makeSession(), store);
    assert.equal(writeFail.ok, false);
    store.failSet = false;
    store.failGet = true;
    const readFail = readResumableQuiz("user-a", store);
    assert.equal(readFail.ok, false);
    if (!readFail.ok) assert.equal(readFail.reason, "storage_failed");
  });

  await test("QuestionTimer snapshot 與 restore 保留未答累計時間與已凍結題目", () => {
    const t1 = new QuestionTimer();
    t1.enter("q1", 1000);
    assert.equal(t1.freeze("q1", 11_000), 10);
    t1.enter("q2", 11_000);
    const snap = t1.snapshot(16_000);
    assert.equal(snap.q2, 5000);

    const t2 = new QuestionTimer();
    t2.restore({ q1: 10_000, q2: snap.q2 }, ["q1"]);
    t2.enter("q2", 50_000);
    assert.equal(t2.getSeconds("q1", 60_000), 10); // 已凍結不再增加
    assert.equal(t2.getSeconds("q2", 57_000), 12); // 原 5s + 新 7s = 12s
  });

  await test("最大題組容量與恢復耗時量測（單科上限 1,860 題全答完）", () => {
    const store = new MemoryStorage();
    const maxIds = makeIds(1860, "115-3_MS_");
    const answers = Object.fromEntries(
      maxIds.map((id, i) => [
        id,
        {
          s: (["A", "B", "C", "D"] as const)[i % 4],
          sub: true,
          f: (["A", "B", "C", "D"] as const)[i % 4],
          at: 1734000000000 + i * 1000,
          m: i % 5 === 0 ? 1 : 0,
          sec: 15,
          rec: true,
          st: "saved" as const,
        },
      ]),
    );
    const bigSession = makeSession({
      questionIds: maxIds,
      optionOrders: maxIds.map(() => "BDAC"),
      currentIndex: 1859,
      answers,
      questionMs: undefined,
    });

    const tWrite0 = performance.now();
    const writeRes = writeResumableQuiz(bigSession, store);
    const writeMs = performance.now() - tWrite0;
    assert.equal(writeRes.ok, true);
    const bytes = writeRes.ok ? writeRes.bytes : 0;

    const allowedSet = new Set(maxIds);
    const tRead0 = performance.now();
    const loaded = readResumableQuiz("user-a", store);
    const validated = validateResumableQuizForRoute(loaded, {
      userId: "user-a",
      roundId: bigSession.roundId,
      scopeKey: bigSession.scopeKey,
      allowedQuestionIds: allowedSet,
    });
    assert.equal(validated.ok, true);
    if (validated.ok) buildOptionOrdersMap(validated.session);
    const restoreMs = performance.now() - tRead0;

    console.log(
      `    [容量與耗時] 1,860 題全答完：${(bytes / 1024).toFixed(1)} KB（寫入 ${writeMs.toFixed(2)} ms、解析驗證還原 ${restoreMs.toFixed(2)} ms）`,
    );
    assert.ok(bytes < 512 * 1024, "最大題組暫存應遠低於 512 KB（localStorage 5 MB 上限）");
  });

  console.log(`\n全部通過：${passed} 項`);
}

void main();
