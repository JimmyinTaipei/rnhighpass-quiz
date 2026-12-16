// Node 22，沿用筆記測試的 esbuild 載入方式，資料只在記憶體。每次 setup 都有獨立的開關與身分。
import assert from "node:assert/strict";
import { globSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";

const require = createRequire(import.meta.url);
const { build } = require("../" + globSync("node_modules/.pnpm/esbuild@*/node_modules/esbuild")[0]);
const { outputFiles } = await build({
  stdin: {
    contents: `export * from "./src/lib/comments/actions";
      export * from "./src/app/(site)/api/admin/comments/route";
      export {getReviewCounts} from "./src/lib/comments/counts";
      export {reviewCount} from "./src/lib/comments/repo";
      export {clearMyNotes} from "./src/lib/notes/db";`,
    resolveDir: process.cwd(),
  },
  write: false, bundle: true, platform: "node", packages: "external",
  plugins: [{
    name: "local-only",
    setup(builder) {
      builder.onLoad({ filter: /src\/lib\/(dev-mode|data)\.ts$/ }, () => ({
        contents: "export const getDevMode=async()=>session.dev, getCurrentUser=async()=>session.user;",
      }));
      builder.onLoad({ filter: /supabase-server\.ts$/ }, () => ({
        contents: `export const createClient = async () => ({
          from: table => ({ select: (fields, options) => ({ eq(column, value) {
            session.reportReads.push({ table, fields, options, column, value });
            return { count: 7 };
          } }) })
        });`,
      }));
      builder.onLoad({ filter: /comments\/config\.ts$/ }, ({ path }) => ({
        contents: readFileSync(path, "utf8").replace(/COMMENTS_PUBLIC = (true|false)/, "COMMENTS_PUBLIC = session.open"),
        loader: "ts",
      }));
    },
  }],
});

const origin = "https://test.invalid";
const q = "105-1_BM_001";
function setup(open = true) {
  const sql = new DatabaseSync(":memory:");
  for (const path of globSync("database/d1-notes/migrations/*.sql").sort()) sql.exec(readFileSync(path, "utf8"));
  const db = {
    prepare(text) {
      const query = (...args) => ({
        bind: query,
        first: async () => sql.prepare(text).get(...args),
        all: async () => ({ success: true, results: sql.prepare(text).all(...args) }),
      });
      return query();
    },
    batch: list => Promise.all(list.map(stmt => stmt.all())),
  };
  const session = { open, reportReads: [], dev: false, user: { id: "author", email: "student@example.test" } };
  const mod = { exports: {} };
  function localRequire(name) {
    if (name === "@opennextjs/cloudflare") return { getCloudflareContext: () => ({ env: { NOTES_DB: db } }) };
    return require(name);
  }
  new Function("module", "require", "session", outputFiles[0].text)(mod, localRequire, session);
  const api = mod.exports;
  const get = (query = "") => api.GET(new Request(origin + "/api/admin/comments" + query));
  const post = (action, ids, body, source = origin) => api.POST(new Request(origin + "/api/admin/comments", {
    method: "POST", headers: { origin: source, "Content-Type": "application/json" },
    body: JSON.stringify({ action, ids, body }),
  }));
  return { session, get, post, sql, db, ...api };
}

test("DEV 開關與管理 API 的讀寫授權", async () => {
  const env = setup(false);
  assert.equal((await env.getComments(q, "author")).ok, false);
  assert.equal((await env.addComment(q, "留言", "author")).ok, false);
  assert.equal((await env.get()).status, 403);
  assert.equal((await env.post("approved", [])).status, 403);
  env.session.dev = true;
  assert.equal((await env.post("approved", [], "", "https://other.invalid")).status, 403);
  assert((await env.getComments(q, "author")).ok);
});

test("先審後公開、本人隔離、遮罩、批次決定、回覆與移除", async () => {
  const env = setup();
  const second = "105-1_BM_002";
  for (const target of [q, second]) assert((await env.addComment(target, "純文字 <b>內容</b>", "author")).ok);
  const [own] = (await env.getComments(q, "author")).items;
  assert.equal(own.status, "pending");
  env.session.user = { id: "other" };
  assert.equal((await env.getComments(q, "author")).ok, false);
  assert.equal((await env.deleteComment(own.id, "other")).ok, false);
  for (const viewer of ["other", null]) assert.deepEqual((await env.getComments(q, viewer)).items, []);
  env.session.dev = true;
  const page = await (await env.get("?q=bm_00")).json();
  assert.equal(page.pending, 2);
  assert.equal(page.items[0].email_mask, "stu***");
  const ids = page.items.map(item => item.id);
  assert.equal((await (await env.post("approved", ids)).json()).changed, 2);
  assert.equal((await (await env.post("rejected", ids)).json()).changed, 0);
  for (const text of ["回覆", "改過的回覆"]) {
    assert.equal((await (await env.post("reply", [own.id], text)).json()).changed, 1);
    const result = await env.getComments(q, null);
    assert.equal(result.items[0].reply_body, text);
    assert.doesNotMatch(JSON.stringify(result), /email|stu|author|user_id/);
  }
  assert.equal((await (await env.post("deleted", [own.id])).json()).changed, 1);
  assert.deepEqual((await env.getComments(q, null)).items, []);
  assert((await env.addComment(q, "退回範例", "other")).ok);
  const id = (await env.getComments(q, "other")).items[0].id;
  assert.equal((await (await env.post("rejected", [id])).json()).changed, 1);
  assert.equal((await env.getComments(q, "other")).items[0].status, "rejected");
  assert.deepEqual((await env.getComments(q, null)).items, []);
  assert((await env.deleteComment(id, "other")).ok);
  assert((await env.clearMyNotes("author")).ok);
  assert.deepEqual((await env.getComments(second, null)).items, []);
});

test("字數、刪除後仍限流、台灣跨日和一分鐘邊界", async t => {
  const env = setup();
  let now = Date.parse("2026-12-16T15:59:59Z");
  t.mock.method(Date, "now", () => now);
  for (const body of [" ", "文".repeat(501)]) assert.equal((await env.addComment(q, body, "author")).ok, false);
  assert((await env.addComment(q, "🌱".repeat(500), "author")).ok);
  const id = (await env.getComments(q, "author")).items[0].id;
  assert((await env.deleteComment(id, "author")).ok);
  for (let i = 2; i <= 21; i++) {
    const added = await env.addComment("105-1_BM_" + String(i).padStart(3, "0"), "內容", "author");
    assert.equal(added.ok, i <= 20);
  }
  now += 1000;
  assert((await env.addComment("105-1_BM_021", "內容", "author")).ok);
  now += 58_999;
  assert.equal((await env.addComment(q, "內容", "author")).ok, false);
  now++;
  assert((await env.addComment(q, "內容", "author")).ok);
});

async function published(env, owner, target = q, kind = "question") {
  env.session.user = { id: owner };
  assert((await env.addComment(target, "內容", owner, kind)).ok);
  const { id } = (await env.getComments(target, owner)).items.find(row => row.mine);
  env.session.dev = true;
  assert.equal((await (await env.post("approved", [id])).json()).changed, 1);
  env.session.dev = false;
  return id;
}

test("類型、排序、按讚與取消、精選及未回覆篩選", async t => {
  let now = Date.now();
  t.mock.method(Date, "now", () => ++now);
  const env = setup();
  assert.equal((await env.addComment(q, "內容", "author", "toString")).ok, false);
  const a = await published(env, "first", q, "erratum");
  const b = await published(env, "second", q, "supplement");
  const c = await published(env, "third");
  const list = async () => (await env.getComments(q, null)).items.map(item => item.id);
  assert.deepEqual(await list(), [c, b, a]);
  assert.equal((await env.voteComment(c, true, "third")).ok, false);
  assert.equal((await env.voteComment(a, true, "first")).ok, false);
  assert((await env.voteComment(a, true, "third")).ok);
  await env.voteComment(a, true, "third");
  const [voted] = (await env.getComments(q, "third")).items;
  assert.equal(voted.votes, 1);
  assert.equal(voted.voted, true);
  assert.deepEqual(await list(), [a, c, b]);
  env.session.dev = true;
  assert.equal((await env.get("?kind=bad")).status, 400);
  await env.post("pin", [b]);
  assert.deepEqual(await list(), [b, a, c]);
  await env.post("unpin", [b]);
  assert.deepEqual(await list(), [a, c, b]);
  assert((await env.voteComment(a, false, "third")).ok);
  assert.deepEqual(await list(), [c, b, a]);
  assert.equal((await (await env.get("?status=approved&kind=erratum")).json()).items[0].id, a);
  await env.post("reply", [a], "站長回覆");
  assert.equal((await (await env.get("?status=approved&unanswered=1")).json()).total, 2);
});

test("檢舉去重、原因彙整、維持公開、下架與待處理計數", async () => {
  const env = setup();
  const a = await published(env, "first");
  assert.equal((await env.flagComment(a, "other", "first")).ok, false);
  for (const id of ["second", "third", "fourth"]) {
    env.session.user = { id };
    assert.equal((await env.flagComment(a, "invalid", id)).ok, false);
    assert((await env.flagComment(a, id === "second" ? "incorrect" : "other", id)).ok);
    assert.equal((await env.flagComment(a, "other", id)).ok, false);
  }
  assert((await env.addComment(q, "待審", "fourth")).ok);
  assert.equal(await env.reviewCount(env.db), 2);
  const result = await env.getComments(q, null);
  assert.equal(result.items.length, 1);
  assert.doesNotMatch(JSON.stringify(result), /first|second|third|fourth|email|user_id|incorrect|other/);
  env.session.dev = true;
  const flags = async () => (await env.get("?status=flagged")).json();
  assert.deepEqual((await flags()).items[0].flags, { incorrect: 1, other: 2 });
  assert.equal((await (await env.post("keep", [a])).json()).changed, 1);
  assert.equal((await flags()).total, 0);
  assert.equal((await env.getComments(q, null)).items.length, 1);
  assert.equal((await env.flagComment(a, "other", "fourth")).ok, false);
  env.session.user = { id: "fifth" };
  assert((await env.flagComment(a, "inappropriate", "fifth")).ok);
  assert((await env.voteComment(a, true, "fifth")).ok);
  await env.post("deleted", [a]);
  assert.equal(await env.reviewCount(env.db), 1);
  assert.deepEqual((await env.getComments(q, null)).items, []);
  for (const table of ["comment_votes", "comment_flags"]) assert.equal(env.sql.prepare("SELECT * FROM " + table).all().length, 0);
  assert.equal((await env.flagComment(a, "other", "fifth")).ok, false);
  assert.equal((await env.voteComment(a, true, "fifth")).ok, false);
});

test("每日上限含已處理與已刪除，台灣午夜重設", async t => {
  let now = Date.parse("2026-12-16T15:59:59Z");
  t.mock.method(Date, "now", () => now);
  const env = setup();
  for (let i = 1; i <= 21; i++) {
    const id = await published(env, "author" + i, "105-1_BM_" + String(i).padStart(3, "0"));
    env.session.user = { id: "reader" };
    assert.equal((await env.flagComment(id, "incorrect", "reader")).ok, i <= 20);
    if (i === 21) {
      now += 1000;
      assert((await env.flagComment(id, "incorrect", "reader")).ok);
    }
    env.session.dev = true;
    await env.post(i % 2 ? "deleted" : "keep", [id]);
  }
});

test("本人通知、點列表、編輯重現、舊版本隔離及開分頁已讀", async () => {
  const env = setup();
  const id = await published(env, "author");
  env.session.dev = true;
  const notices = async () => (await env.getReplyNotices("author")).items;
  await env.post("reply", [id], "初版");
  const [notice] = await notices();
  assert.equal(notice.summary, "初版");
  env.session.user = { id: "other" };
  assert.equal((await env.getReplyNotices("author")).ok, false);
  assert.deepEqual((await env.getReplyNotices("other")).items, []);
  await env.readReply(id, notice.reply_at, "other");
  await env.getComments(q, "other");
  env.session.user = { id: "author" };
  assert.equal((await notices()).length, 1);
  await env.readReply(id, notice.reply_at, "author");
  assert.deepEqual(await notices(), []);
  await env.post("reply", [id], "改過");
  await env.readReply(id, notice.reply_at, "author");
  assert.equal((await notices())[0].summary, "改過");
  await env.getComments(q, "author");
  assert.deepEqual(await notices(), []);
});

test("自刪與清除所有紀錄：雙向清除，第三人互動保留", async () => {
  const env = setup();
  const a = await published(env, "a");
  const b = await published(env, "b");
  const c = await published(env, "c");
  for (const [user, id] of [["a", b], ["b", a], ["c", b], ["b", c]]) {
    env.session.user = { id: user };
    assert((await env.voteComment(id, true, user)).ok);
    assert((await env.flagComment(id, "other", user)).ok);
  }
  env.session.user = { id: "c" };
  assert((await env.deleteComment(c, "c")).ok);
  assert((await env.clearMyNotes("a")).ok);
  for (const table of ["comment_votes", "comment_flags"]) {
    assert.deepEqual(env.sql.prepare("SELECT * FROM " + table).all().map(row => [row.user_id, row.comment_id]), [["c", b]]);
  }
  for (const table of ["comments", "comment_flag_usage"]) {
    assert.equal(env.sql.prepare("SELECT * FROM " + table + " WHERE user_id = 'a'").all().length, 0);
  }
});

test("管理員 DEV 一次取兩數，非管理員即使呼叫也不查回報", async () => {
  const env = setup(false);
  assert.equal(await env.getReviewCounts(), null);
  assert.deepEqual(env.session.reportReads, []);
  env.session.dev = true;
  assert((await env.addComment(q, "我的疑問", "author")).ok);
  assert.deepEqual(await env.getReviewCounts(), { "/admin/reports": 7, "/admin/comments": 1 });
  assert.deepEqual(env.session.reportReads, [{
    table: "error_reports", fields: "id", options: { count: "exact", head: true }, column: "status", value: "new",
  }]);
});
