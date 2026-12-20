// Node 22，真實計分與 outbox，測試替身只接收事件，不連線。
import test from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { existsSync, readFileSync } from "node:fs";
import { setImmediate as settle } from "node:timers/promises";

registerHooks({ resolve(specifier, context, next) {
  if (specifier.startsWith("@/") && specifier.endsWith(".json"))
    return { url:new URL("../src/" + specifier.slice(2),import.meta.url).href, shortCircuit:true, importAttributes:{type:"json"} };
  if (specifier.startsWith(".") || specifier.startsWith("@/")) {
    const url = specifier.startsWith("@/") ? new URL("../src/" + specifier.slice(2) + ".ts", import.meta.url)
      : new URL(specifier + ".ts", context.parentURL);
    if (existsSync(url)) return { url: url.href, shortCircuit: true };
  }
  return next(specifier, context);
} });
const { chapterAnswers } = await import("../src/lib/chapter-reading/answers.ts");
const { executeGradedSubmit } = await import("../src/lib/answer-grading.ts");
const { readFailedOutbox, readOutbox, flushOutbox, ANSWER_OUTBOX_FLUSHED_EVENT, submitAnswersChunked } = await import("../src/lib/answer-outbox.ts");
const { buildChapterContent } = await import("../src/lib/topic-tree.ts");
const { buildTreeNodesFromRefs } = await import("../src/lib/reading-nav.ts");
const { schoolSequence, chapterHref } = await import("../src/lib/reading-position.ts");
const id = "105-2_FA_012";
const bank = JSON.parse(readFileSync("public/content-data/chapters/390.json"));
const answer = bank.questions.find(q => q.id === id).answer;
const wrong = answer === "A" ? "B" : "A";
function setup() {
  const data = new Map();
  globalThis.window = Object.assign(new EventTarget(), { localStorage: {
    get length() { return data.size; }, key: i => [...data.keys()][i],
    getItem: k => data.get(k) ?? null, setItem: (k,v) => data.set(k,v), removeItem: k => data.delete(k),
  } });
  const state = { calls: [], activity: 0, wrong: 0, paper: {}, mode: "success" };
  async function send(rows, mode, user) {
    assert.equal(user, "u");
    return executeGradedSubmit(rows, async () => new Map([[id, answer]]), async chunk => {
      state.calls.push(...chunk);
      if (state.mode === "missing") return { data: null, error: { code: "PGRST202", message: "record_answer_events" } };
      if (state.mode === "offline") throw Error("offline");
      return { error: null, data: chunk.map(row => {
        assert.equal(row.q, id);
        state.activity++;
        state.paper[row.q.slice(-3)] = row.o;
        if (!row.c) state.wrong++;
        return { k: row.k, status: "ok" };
      }) };
    }, { eventUserId: user });
  }
  function create(user = "u") {
    const store = chapterAnswers(user, send, () => {});
    window.addEventListener(ANSWER_OUTBOX_FLUSHED_EVENT, e => store.sync(e.detail));
    return store;
  }
  return { state, create, send };
}

test("等待身分、看答案、訪客、待發布均不送答", async () => {
  const { state, create } = setup();
  const store = create();
  assert.equal(store.select(id, wrong, false), false);
  store.activate();
  store.display(id, { peek: true });
  assert(!store.select(id, wrong, false));
  store.display(id, { peek: false });
  assert(store.select(id, wrong, true));
  const guest = create(null);
  guest.activate();
  assert(guest.select(id, wrong, false));
  await settle();
  assert.equal(state.calls.length, 0);
  assert.deepEqual(readOutbox("u"), []);
});

test("同題跨秒、快速連按、切頁、舊帳號晚到回覆", async () => {
  const { state, create } = setup();
  const store = create();
  store.activate();
  assert(store.select(id, wrong, false));
  assert(!store.select(id, answer, false));
  assert(!store.restart(id));
  assert(readOutbox("u")[0].inFlightUntil);
  store.pause();
  store.activate();
  await settle();
  assert.equal(store.get(id).status, "saved");
  const now = Date.now;
  try {
    Date.now = () => now() + 2000;
    assert(!store.select(id, answer, false));
    const restored = create();
    restored.activate();
    restored.restore(JSON.parse(JSON.stringify(store.snapshot())));
    assert.equal(restored.get(id).selected, wrong);
    assert(!restored.select(id, answer, false));
    assert(store.restart(id));
  } finally { Date.now = now; }
  assert.deepEqual([state.calls.length, state.activity, state.wrong, Object.keys(state.paper).length], [1,1,1,1]);
  assert.equal(state.paper["012"], wrong);
  assert(store.select(id, answer, false));
  store.reset();
  const other = create("v");
  other.activate();
  await settle();
  assert.equal(other.get(id).selected, null);
  assert.equal(store.get(id).selected, null);
});

for (const failure of ["missing", "offline"]) test(failure + " 重掛鎖題，原鍵重試", async () => {
  const { state, create, send } = setup();
  state.mode = failure;
  const first = create();
  first.activate();
  first.select(id, wrong, false);
  await settle();
  first.pause();
  const second = create();
  second.activate();
  assert(!second.select(id, answer, false));
  assert(!second.restart(id));
  assert.equal(second.get(id).selected, wrong);
  state.mode = "success";
  if (failure === "missing") {
    assert.equal(readFailedOutbox("u")[0].reason, "events_unavailable");
    assert.equal(readOutbox("u").length, 0);
    assert(second.blocked());
    assert(!second.select("114-3_FA_005", "B", false));
    await second.retry(id);
  } else {
    assert.equal(readOutbox("u").length, 1);
    await flushOutbox("u", send);
  }
  assert.equal(second.get(id).status, "saved");
  assert.equal(state.calls.length, 2);
  assert.deepEqual(state.calls[0], state.calls[1]);
  assert.equal(state.wrong, 1);
  assert.deepEqual(readOutbox("u"), []);
  assert.deepEqual(readFailedOutbox("u"), []);
});

test("正式測驗「不會」仍送錯答事件，缺 RPC 不降級", async () => {
  const { state, send } = setup();
  const r = await submitAnswersChunked({ userId: "u", quizMode: "quiz", submitFn: send, rows: [{ questionId: id, selectedOption: "" }] });
  assert(r.ok);
  assert.equal(state.wrong, 1);
  assert(!readFileSync("src/lib/actions.ts","utf8").includes('rpc("record_answers"'));
});

test("兄弟重疊、主跨重疊、唯一卡片與側欄同口徑", () => {
  const topics = [1,2,3].map(i => ({ id:i, order_index:i, parent_topic_id:i===1 ? null : 1 }));
  const refs = [2,3].map(topic_id => ({ topic_id, id }));
  const cross = new Map([[2,[id,"x"]],[3,["x"]]]);
  const root = buildChapterContent(topics, refs, new Map([...cross].map(([k,v])=>[k,v.map(id=>({id}))]))).tree[0];
  const nav = buildTreeNodesFromRefs(topics, refs, cross)[0];
  assert.deepEqual([root.totalQuestions,root.totalCross,nav.questionCount,nav.crossCount],[1,1,1,1]);
  assert.deepEqual(root.children.flatMap(c => [...c.questions,...c.crossQuestions].map(q=>q.id)),[id,"x"]);
  assert.deepEqual(root.children[1].references,[id,"x"]);
});

test("04→06→09、末章、一般科目、換帳號及續讀", () => {
  const plans = [{id:"p",subjectId:"s",chapterIds:[4,6,9]}];
  const raw = JSON.stringify({uid:"u",planId:"p"});
  const seq = (id,uid="u") => schoolSequence(raw,uid,plans,"s",[4,5,6,7,8,9],id);
  assert.deepEqual([seq(4).next,seq(6).next,seq(9).next,seq(6,"v").next],[6,9,undefined,7]);
  assert.equal(chapterHref({chapterId:390,sectionKey:"assessment",query:"from=106-1&xchap=1"}),"/chapters/390?view=map&from=106-1&xchap=1#cr-390-section-assessment");
});

test("換帳號清除承上題選答、舊錯題與看答案", async () => {
  globalThis.document = { querySelector: () => null, querySelectorAll: () => [] };
  const chain = await import("../src/lib/chain-store.ts");
  chain.noteChainSelection(id, wrong);
  chain.noteChainKnownStatuses({ [id]: "wrong" });
  chain.noteChainBrowse(id, true);
  assert.equal(chain.chainStateFor(id).selected, wrong);
  chain.resetChainUserState();
  assert.deepEqual(chain.chainStateFor(id), { selected:null, knownOnly:null, revealed:false });
});

test("學校全部歷年優先，全域近十年保留，舊題號與束帶定位", async () => {
  const { schoolChapterReadingHref, allSittingsRange } = await import("../src/lib/plans.ts");
  const { ALL_SITTINGS, recentYearsRange, resolveSittingFilter } = await import("../src/lib/global-scope.ts");
  const all = allSittingsRange();
  const global = recentYearsRange(ALL_SITTINGS, 10);
  const href = new URL(schoolChapterReadingHref(390, all), "http://localhost");
  assert.deepEqual(resolveSittingFilter(Object.fromEntries(href.searchParams), global).filter, all);
  assert.deepEqual(resolveSittingFilter({}, global).filter, global);
  assert.equal(chapterHref({chapterId:390,topicId:7297}), "/chapters/390?view=quiz#topic-7297");
  const map = JSON.parse(readFileSync("src/data/knowledge/chapter-section-map.json"));
  const [first] = map["基護-Ch16繃帶束帶的運用 > 束帶的應用"];
  assert.equal(first.slug + "#" + first.anchor, "bandaging#triangle-binders");
  const chapter = JSON.parse(readFileSync("public/content-data/chapters/400.json"));
  assert.equal(chapter.questions.filter(q => [6048,7407,7408].includes(q.topic_id)).length, 3);
});
