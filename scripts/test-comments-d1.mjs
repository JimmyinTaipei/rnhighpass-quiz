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
      export {reviewCount,alias} from "./src/lib/comments/repo";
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
  const post = (action, id, body, source = origin, purge = false) => api.POST(new Request(origin + "/api/admin/comments", {
    method: "POST", headers: { origin: source, "Content-Type": "application/json" },
    body: JSON.stringify({ action, id, body, purge }),
  }));
  return { session, get, post, sql, db, ...api };
}

test("DEV 開關與管理 API 的讀寫授權", async () => {
  const env = setup(false);
  assert.equal((await env.getComments(q, "author")).ok, false);
  assert.equal((await env.addComment(q, "留言", "author")).ok, false);
  assert.equal((await env.get()).status, 403);
  assert.equal((await env.post("restore", crypto.randomUUID())).status, 403);
  env.session.dev = true;
  assert.equal((await env.post("restore", crypto.randomUUID(), "", "https://other.invalid")).status, 403);
  assert((await env.getComments(q, "author")).ok);
});

test("立即公開、名稱快照、改匿名、跨題和刪除後的代號", async t => {
  let now = Date.now();
  t.mock.method(Date, "now", () => now);
  const env = setup();
  const second = "105-1_BM_002";
  const owner = env.session.user;
  const named = () => env.addComment(q, "說明", "author", "supplement", "mnemonic", false, "冒名");
  assert.equal((await named()).ok, false);
  owner.user_metadata = { full_name: "student@example.test" };
  assert.equal((await named()).ok, false);
  owner.user_metadata = { full_name: "王小明", name: "小明" };
  assert((await env.addComment(q, "純文字 <b>內容</b>", "author")).ok);
  const [own] = (await env.getComments(q, "author")).items;
  assert.equal(own.kind, "supplement");
  assert.equal(own.status, "approved");
  assert.equal(own.author, "匿名同學 A");
  assert(own.mine);
  const b = await published(env, "other");
  assert.equal((await env.getComments(q, "author")).ok, false);
  assert.equal((await env.deleteComment(own.id, "other")).ok, false);
  const list = async () => (await env.getComments(q, null)).items;
  assert.doesNotMatch(JSON.stringify(await list()), /email|stu|user_id|display_name|王小明|example|anon_no/);
  assert.equal((await list()).find(i => i.id === b).author, "匿名同學 B");
  assert((await env.addComment(second, "另一題", "other")).ok);
  assert.equal((await env.getComments(second, null)).items[0].author, "匿名同學 A");
  now += 60000;
  env.session.user = owner;
  assert((await named()).ok);
  owner.user_metadata.full_name = "改名";
  const [real] = await list();
  assert.equal(real.author, "王小明");
  assert.equal(real.subkind, "mnemonic");
  assert.doesNotMatch(JSON.stringify(real), /冒名|anon_no|匿名同學|student/);
  env.session.dev = true;
  assert.equal((await (await env.get("?status=approved&subkind=mnemonic")).json()).total, 1);
  env.session.user = { id: "other" };
  assert.equal((await env.anonymizeComment(real.id, "other")).ok, false);
  env.session.user = owner;
  assert((await env.anonymizeComment(real.id, "author")).ok);
  assert.equal((await list())[0].author, "匿名同學 A");
  for (const id of [own.id, real.id]) assert((await env.deleteComment(id, "author")).ok);
  now += 60000;
  await published(env, "author");
  assert.equal((await list())[0].author, "匿名同學 A");
  assert.equal(env.alias(27), "匿名同學 AA");
  assert.equal(env.alias(28), "匿名同學 AB");
  assert.deepEqual(await env.getCommentCounts([q, second]), { [q]: 2, [second]: 1 });
  assert.equal(await env.getCommentCounts(Array(101).fill(q)), null);
  assert.equal(await setup(false).getCommentCounts([q]), null);
});

test("字數、跨台灣午夜滾動一小時、含刪除和同題一分鐘邊界", async t => {
  const env = setup();
  let now = Date.parse("2026-12-16T15:59:59Z");
  t.mock.method(Date, "now", () => now);
  for (const body of [" ", "文".repeat(301)]) assert.equal((await env.addComment(q, body, "author")).ok, false);
  assert((await env.addComment(q, "🌱".repeat(300), "author")).ok);
  const id = (await env.getComments(q, "author")).items[0].id;
  assert((await env.deleteComment(id, "author")).ok);
  now += 59999;
  assert.equal((await env.addComment(q, "內容", "author")).ok, false);
  now++;
  assert((await env.addComment(q, "內容", "author")).ok);
  for (let i = 2; i <= 20; i++) {
    const added = await env.addComment("105-1_BM_" + String(i).padStart(3, "0"), "內容", "author");
    assert.equal(added.ok, i <= 19);
  }
  now += 3540000;
  assert((await env.addComment("105-1_BM_020", "內容", "author")).ok);
});

async function published(env, owner, target = q, kind = "question") {
  env.session.user = { id: owner };
  assert((await env.addComment(target, "內容", owner, kind)).ok);
  const { id } = (await env.getComments(target, owner)).items.find(row => row.mine);
  env.session.dev = false;
  return id;
}

test("類型、排序、按讚與取消、精選及未回覆篩選", async t => {
  let now = Date.now();
  t.mock.method(Date, "now", () => ++now);
  const env = setup();
  assert.equal((await env.addComment(q, "內容", "author", "toString")).ok, false);
  const a = await published(env, "first", q, "question");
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
  await env.post("pin", b);
  assert.deepEqual(await list(), [b, a, c]);
  await env.post("unpin", b);
  assert.deepEqual(await list(), [a, c, b]);
  assert((await env.voteComment(a, false, "third")).ok);
  assert.deepEqual(await list(), [c, b, a]);
  assert.equal((await (await env.get("?status=approved&kind=supplement")).json()).items[0].id, b);
  await env.post("reply", a, "站長回覆");
  assert.equal((await (await env.get("?status=approved&unanswered=1")).json()).total, 2);
});

test("檢舉去重、原因彙整、恢復後三名新檢舉者、刪除與側欄", async () => {
  const env = setup();
  const a = await published(env, "first");
  assert.equal((await env.flagComment(a, "other", "first")).ok, false);
  env.session.dev = true;
  for (let round = 0; round < 2; round++) {
    for (let i = 1; i <= 3; i++) {
      const id = "student" + round + i;
      env.session.user = { id };
      assert.equal((await env.flagComment(a, "invalid", id)).ok, false);
      assert((await env.flagComment(a, i === 1 ? "incorrect" : "other", id)).ok);
      assert.equal((await env.flagComment(a, "other", id)).ok, false);
      assert.equal(await env.reviewCount(env.db), i === 3 ? 1 : 0);
      assert.equal((await env.getCommentCounts([q]))[q] ?? 0, i === 3 ? 0 : 1);
      if (i < 3) assert.equal((await (await env.get("?status=approved")).json()).items[0].flags.incorrect, 1);
    }
    assert.deepEqual((await env.getComments(q, null)).items, []);
    const item = (await (await env.get()).json()).items[0];
    assert.equal(item.hidden_reason, "flags");
    assert.deepEqual(item.flags, { incorrect: 1, other: 2 });
    if (!round) {
      assert.equal((await (await env.post("restore", a)).json()).changed, 1);
      assert.equal((await env.flagComment(a, "other", "student03")).ok, false);
      assert((await env.voteComment(a, true, "student03")).ok);
    }
  }
  await env.post("deleted", a);
  assert.equal(await env.reviewCount(env.db), 0);
  for (const table of ["comment_votes", "comment_flags"]) assert.equal(env.sql.prepare("SELECT * FROM " + table).all().length, 0);
  assert.equal((await env.voteComment(a, true, "student13")).ok, false);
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
    if (i % 2) await env.post("deleted", id);
  }
});

test("本人通知、點列表、編輯重現、舊版本隔離及開分頁已讀", async () => {
  const env = setup();
  const id = await published(env, "author");
  env.session.dev = true;
  const notices = async () => (await env.getReplyNotices("author")).items;
  await env.post("reply", id, "初版");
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
  await env.post("reply", id, "改過");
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
  assert((await env.addComment(q, "私訊我", "author")).ok);
  assert.deepEqual(await env.getReviewCounts(), { "/admin/reports": 7, "/admin/comments": 1 });
  assert.deepEqual(env.session.reportReads, [{
    table: "error_reports", fields: "id", options: { count: "exact", head: true }, column: "status", value: "new",
  }]);
});

test("網址、聯絡、道謝、類型與護理內容", async () => {
  const env = setup();
  for (const body of ["https://test", "www.test", "abc.tw", "點com", "dot com", "a@b.test",
    "0912-345 678", "(02) 2345-6789", "謝謝！🙏🏽", "推+1", "學到了，感恩", "原來如此！"]) {
    assert.equal((await env.addComment(q, body, "author")).ok, false, body);
  }
  assert.equal((await env.addComment(q, "內容", "author", "question", "related")).ok, false);
  for (const [i, body] of ["0.9% NaCl", "Na+/K+ 幫浦", "e.g. 測量體溫", "i.e. 即", "收縮壓 vs. 舒張壓",
    "血壓單位 mmHg.", "藥名縮寫 ASA.", "陰道出血", "肛門周圍皮膚", "乳房檢查", "性病防治", "死亡與哀傷",
    "間隔三小時", "低能量飲食", "代謝廢物", "含氮廢物蓄積", "病人說一直有叫我去死的聲音", "先天性甲狀腺低能症", "精神疾病或智障者", "自殺評估與憂鬱症", "謝謝！這個口訣很好記：先看呼吸"].entries()) {
    const id = "nurse" + i;
    env.session.user = { id };
    assert((await env.addComment(q, body, id)).ok, body);
    assert.equal((await env.getComments(q, null)).items.length, i + 1);
  }
});

test("敏感詞拆字、實名、匿名不採名稱、後台遮蔽", async () => {
  const env = setup();
  env.session.user.user_metadata = { name: "加 Ｌ Ｉ Ｎ Ｅ" };
  for (const [i, body] of ["加 L I N E", "私．訊 我", "正常內容", "匿名內容"].entries()) {
    const target = "105-1_BM_00" + (i + 1);
    assert((await env.addComment(target, body, "author", "supplement", null, i !== 2)).ok);
    assert.equal((await env.getComments(target, "author")).items[0].status, i < 3 ? "hidden" : "approved");
    assert.equal((await env.getComments(target, null)).items.length, i < 3 ? 0 : 1);
  }
  env.session.dev = true;
  const result = await (await env.get()).json();
  assert.equal(result.total, 3);
  assert.equal(result.items.filter(item => item.nameFlagged).length, 1);
  assert.doesNotMatch(JSON.stringify(result), /review_name|display_name|加 Ｌ Ｉ Ｎ Ｅ/);
  assert(result.items.every(item => item.hidden_reason === "words"));
  assert.doesNotMatch(JSON.stringify(result), /user_id|email|stu|example/);
});

test("停權、恢復、全刪、帳號清除保留停權與最大號", async () => {
  const env = setup();
  const a = await published(env, "abcdefgh-private");
  const b = await published(env, "reader");
  env.session.dev = true;
  assert.equal((await env.post("ban", a, "student@example.test")).status, 400);
  await env.post("ban", a, "重複廣告");
  const banned = async () => (await env.get("?status=banned")).json();
  assert.doesNotMatch(JSON.stringify(await banned()), /private|user_id/);
  const [ban] = (await banned()).bans;
  assert.equal(ban.account, "abcdefgh");
  const id = "abcdefgh-private";
  env.session.user = { id };
  assert((await env.getComments("empty", id)).banned);
  assert.equal((await env.addComment("105-1_BM_002", "內容", id)).reason, "目前無法留言");
  assert((await env.voteComment(b, true, id)).ok);
  assert((await env.flagComment(b, "other", id)).ok);
  assert.equal((await env.getComments(q, null)).items.length, 2);
  await env.post("unban", ban.id);
  assert((await env.addComment("105-1_BM_002", "內容", id)).ok);
  await env.post("ban", a, "", origin, true);
  assert.deepEqual(await env.getCommentCounts([q, "105-1_BM_002"]), { [q]: 1 });
  assert((await env.clearMyNotes(id)).ok);
  assert.equal((await banned()).total, 1);
  await env.clearMyNotes("reader");
  await published(env, "new");
  assert.equal((await env.getComments(q, null)).items[0].author, "匿名同學 C");
});

test("0007 保留互動與額度，移除舊遮罩，依作者首次留言編號", () => {
  const db = new DatabaseSync(":memory:");
  for (const path of globSync("database/d1-notes/migrations/000[1-6]*.sql").sort()) db.exec(readFileSync(path, "utf8"));
  db.exec(`
    INSERT INTO comments(id,target_type,target_id,user_id,email_mask,body,status,kind,created_at) VALUES
      ('a','question','q','u2','old***','文字','pending','question',1),
      ('b','question','q','u1','old***','文字','rejected','supplement',2),
      ('c','question','q','u1','old***','文字','approved','erratum',3),
      ('d','question','q','u2','old***','文字','deleted','question',4);
    INSERT INTO comment_votes VALUES ('c','u2',50);
    INSERT INTO comment_flags VALUES ('c','u2','other',60);
  `);
  db.exec(readFileSync("database/d1-notes/migrations/0007_comments_v3.sql", "utf8"));
  assert.deepEqual(db.prepare("PRAGMA foreign_key_check").all(), []);
  assert(!db.prepare("PRAGMA table_info(comments)").all().some(col => col.name === "email_mask"));
  assert.deepEqual(db.prepare("SELECT * FROM comments ORDER BY id").all().map(r =>
    [r.status, r.kind, r.anon_no, r.display_name, r.body]), [
    ["deleted", "question", 1, null, ""], ["deleted", "supplement", 2, null, ""],
    ["approved", "question", 2, null, "文字"], ["deleted", "question", 1, null, ""],
  ]);
  assert.equal(db.prepare("SELECT used FROM comment_flag_usage").get().used, 1);
  for (const table of ["comment_flags", "comment_votes"]) assert.equal(db.prepare("SELECT comment_id FROM " + table).get().comment_id, "c");
  db.exec("UPDATE comments SET status='deleted' WHERE id='c'");
  for (const table of ["comment_flags", "comment_votes"]) assert.equal(db.prepare("SELECT * FROM " + table).all().length, 0);
  db.close();
});

test("名稱上限、管理頁總數、臨床標籤、停權及復原識別碼不使用帳號前綴", async () => {
  const env = setup();
  const author = "12345678-a";
  env.session.user = { id: author, user_metadata: { full_name: " ", name: "🌱".repeat(55) } };
  assert((await env.addComment(q, "看題目關鍵字", author, "supplement", "clinical", false)).ok);
  const [item] = (await env.getComments(q, null)).items;
  assert.equal(item.author, "🌱".repeat(50));
  assert.equal(item.subkind, "clinical");
  const id = await published(env, "12345678-b");
  env.session.dev = true;
  assert.equal((await (await env.get()).json()).all, 2);
  assert.equal((await (await env.get("?status=approved&total=0")).json()).all, undefined);
  assert.equal((await env.post("reply", id, "a@b.test")).status, 400);
  await env.post("ban", item.id, "", origin, true);
  assert.deepEqual((await env.getComments(q, null)).items.map(c => c.id), [id]);
  assert.equal((await env.getComments(q, "12345678-b")).banned, false);
  const saved = env.sql.prepare("SELECT * FROM comments WHERE id=?").get(item.id);
  assert.equal(saved.display_name, null);
  assert.equal(saved.body, "");
});

test("管理頁分開現有與刪除，歷程不保留原文與完整帳號", async () => {
  const env = setup();
  const owner = "abcdefgh-private";
  env.session.user = { id: owner, user_metadata: { name: "測試姓名" } };
  for (const status of ["history", "deleted"]) assert.equal((await env.get("?status=" + status)).status, 403);
  const add = await env.addComment(q, "想找讀書夥伴，可以私訊我", owner, "supplement", null, false);
  assert.equal(add.pending, true);
  env.session.dev = true;
  const page = async status => (await env.get("?status=" + status)).json();
  const hidden = await page("hidden");
  assert.doesNotMatch(JSON.stringify(hidden), /測試姓名|display_name|private/);
  const id = hidden.items[0].id;
  await env.post("restore", id);
  await env.post("pin", id);
  await env.post("reply", id, "管理回覆");
  await env.post("deleted", id);
  await env.post("deleted", id);
  const deleted = await page("deleted");
  assert.deepEqual([deleted.all, deleted.deleted, deleted.total, deleted.items[0].posts], [1, 1, 1, 0]);
  assert.equal(deleted.items[0].delete_source, "admin");
  assert(deleted.items[0].deleted_at > 0);
  const history = await page("history&q=105-1_bm_001");
  assert.deepEqual(history.events.map(e => e.action), ["admin", "reply", "pin", "restore", "hide"]);
  assert.equal(history.events[3].reason, "words");
  assert.equal((await page("history&q=002")).total, 0);
  assert.doesNotMatch(JSON.stringify([history, deleted]), /私訊我|測試姓名|管理回覆|private|user_id/);
  assert.equal((await env.getComments(q, null)).items.length, 0);
  assert((await env.clearMyNotes(owner)).ok);
  assert.equal((await page("history")).total, 0);
  assert.equal((await page("deleted")).total, 0);
});

test("區分自刪及停用連帶刪除，恢復權限保留事件", async () => {
  const env = setup();
  const a = await published(env, "one");
  assert((await env.deleteComment(a, "one")).ok);
  const b = await published(env, "two");
  env.session.dev = true;
  await env.post("ban", b, "內部備註", origin, true);
  const ban = (await (await env.get("?status=banned")).json()).bans[0];
  await env.post("unban", ban.id);
  const events = (await (await env.get("?status=history")).json()).events;
  assert.deepEqual(events.map(e => e.action), ["unban", "purge", "ban", "author"]);
  assert.doesNotMatch(JSON.stringify(events), /內部備註/);
  assert.deepEqual(env.sql.prepare("PRAGMA foreign_key_check").all(), []);
});

test("升級前的已刪除留言不推測來源或刪除時間", async () => {
  const sql = new DatabaseSync(":memory:");
  for (const path of globSync("database/d1-notes/migrations/000[1-7]*.sql").sort()) sql.exec(readFileSync(path, "utf8"));
  sql.exec(`INSERT INTO comments(id,target_type,target_id,user_id,body,status,created_at,anon_no)
    VALUES ('legacy','question','q','a','','deleted',1,1)`);
  sql.exec(readFileSync("database/d1-notes/migrations/0008_comment_history.sql", "utf8"));
  assert.equal(sql.prepare("SELECT delete_source FROM comments").get().delete_source, null);
  assert.equal(sql.prepare("SELECT COUNT(*) AS n FROM comment_events").get().n, 0);
  assert.deepEqual(sql.prepare("PRAGMA foreign_key_check").all(), []);
  sql.close();
});

test("歷程以台灣午夜分日，動作及題號可合併篩選", async () => {
  const env = setup();
  const a = await published(env, "one");
  env.session.dev = true;
  await env.post("pin", a);
  await env.post("unpin", a);
  env.sql.exec(`UPDATE comment_events SET happened_at=CASE action WHEN 'pin' THEN 0 ELSE 57600000 END`);
  const list = async params => (await env.get("?status=history&q=BM&" + params)).json();
  assert.equal((await list("day=1970-01-01&action=pin")).total, 1);
  assert.equal((await list("day=1970-01-01&action=unpin")).total, 0);
  assert.equal((await list("day=1970-01-02")).total, 1);
  assert.equal((await env.get("?status=history&day=2026-02-30")).status, 400);
  assert.equal((await env.get("?status=history&action=not-valid")).status, 400);
});
