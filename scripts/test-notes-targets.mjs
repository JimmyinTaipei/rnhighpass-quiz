// node scripts/test-notes-targets.mjs （Node 22）。只使用記憶體 SQLite 與0001、0002。
import assert from "node:assert/strict";
import { globSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";

const require = createRequire(import.meta.url);
const { build } = require("../" + globSync("node_modules/.pnpm/esbuild@*/node_modules/esbuild")[0]);
const sql = new DatabaseSync(":memory:");
sql.exec(readFileSync("database/d1-notes/migrations/0001_init.sql", "utf8"));
sql.exec("INSERT INTO notes VALUES ('old','legacy','question','q',NULL,x'00',1,0,1,1)");
sql.exec(readFileSync("database/d1-notes/migrations/0002_notes_meta.sql", "utf8"));
assert.deepEqual({ ...sql.prepare("SELECT title,pinned,bg_color FROM notes WHERE id='old'").get() },
  { title: null, pinned: 0, bg_color: null });
let queries = [];
const db = {
  prepare(text) {
    return {
      bind(...values) {
        const run = () => {
          queries.push(text);
          return sql.prepare(text).all(...values.map(v => v instanceof ArrayBuffer ? new Uint8Array(v) : v));
        };
        return { first: async () => run()[0], all: async () => ({ results: run() }) };
      },
    };
  },
  batch: async statements => Promise.all(statements.map(statement => statement.all())),
};

// 替換外部身分與 binding，實際執行 access、action、靜態索引、SQL 及 gzip。
const session = { user: { id: "a" }, dev: true, db };
const { outputFiles } = await build({
  entryPoints: ["src/lib/notes/actions.ts"], bundle: true, write: false, platform: "node", packages: "external",
  plugins: [{ name: "local-session", setup(builder) {
    builder.onLoad({ filter: /src\/lib\/(dev-mode|data|notes\/db)\.ts$/ }, () => ({
      contents: "export const getDevMode=async()=>session.dev, getCurrentUser=async()=>session.user, notesDb=()=>session.db;",
    }));
  } }],
});
const mod = { exports: {} };
new Function("require", "session", "module", outputFiles[0].text)(require, session, mod);
const { saveNote, getTargetNotes, getPageNoteTargets, deleteNote } = mod.exports;
const slug = "obstetric-nursing-foundations";
const pdf = "tbl_obs_ch01_care_models";
const pair = "kb-obstetric-nursing-foundations-care-models-comparison";
const pure = "kb-obstetric-nursing-foundations-family-centered-0f16cac1";
const denied = { ok: false, reason: "not_allowed" };

test("整篇、段落、合併考點、配對表及兩種單邊表", async () => {
  for (const [type, id, canonical] of [
    ["kb", slug, slug], ["kb", slug+"#history", slug+"#history"],
    ["kb", slug+"#exam-points", slug+"#summary"], ["table", pdf, pair],
    ["table", pure, pure], ["table", "tbl_生解Ch05_motor_neuron_and_posture", "tbl_生解Ch05_motor_neuron_and_posture"],
  ]) {
    const saved = await saveNote(type, id, "複習" + id);
    assert.equal(saved.ok, true, id);
    assert.equal(saved.note.target_id, canonical);
    if (type === "kb" || id === pure) assert.equal(saved.note.subject, "08_產科");
    assert.deepEqual((await getTargetNotes(type, canonical)).notes, [saved.note]);
  }
  queries = [];
  const summary = await getPageNoteTargets("kb", slug);
  assert.equal(queries.length, 1);
  assert.doesNotMatch(queries[0], /body_gz/);
  assert.equal(summary.usage.count, 6);
  assert.equal(summary.targets.length, 5);
  assert.equal((await getPageNoteTargets("table", pdf)).targets[0].target_id, pair);
});

test("拒絕非法目標、自由筆記及尚未開放的來源 AI", async () => {
  for (const [type, id] of [["kb","toString"],["kb","__proto__"],["kb",slug+"#"],["kb",slug+"#xx"],
    ["kb",slug+"#history#"],["table","tbl_unknown"],["table","kb-unknown"],["table",slug],["kb",null]]) {
    assert.equal((await saveNote(type,id,"x")).reason, "bad_target");
    assert.equal((await getTargetNotes(type,id)).reason, "bad_target");
  }
  assert.deepEqual(await saveNote("free", "", "x"), denied);
  assert.deepEqual(await saveNote("kb", slug, "x", undefined, true), denied);
});

test("跨帳號與跨目標隔離，關閉後禁止讀寫內容頁，保留本人刪除權", async () => {
  const { note } = await saveNote("table", pdf, "私人");
  assert.equal((await saveNote("table", pure, "x", note.id)).reason, "missing");
  assert.deepEqual(await deleteNote("kb", note.id), denied);
  session.user = { id: "b" };
  assert.deepEqual((await getTargetNotes("table", pdf)).notes, []);
  assert.deepEqual((await getPageNoteTargets("kb", slug)).targets, []);
  assert.equal((await saveNote("table", pdf, "x", note.id)).reason, "missing");
  assert.deepEqual(await deleteNote("table", note.id), denied);
  session.user = { id: "a" };
  session.dev = false;
  queries = [];
  for (const [type,id] of [["kb",slug],["table",pdf]]) {
    assert.deepEqual(await saveNote(type,id,"x"), denied);
    assert.deepEqual(await getTargetNotes(type,id), denied);
    assert.deepEqual(await getPageNoteTargets(type,id), denied);
  }
  assert.equal(queries.length, 0);
  assert.equal((await deleteNote("table", note.id)).ok, true);
  session.dev = true;
});

test("收藏本跨來源、就地編輯、唯讀匯出、連結與轉義", async () => {
  const { getNotePage, getNoteUsage, downloadNotes } = mod.exports;
  const filter = { text: "", subject: "", page: 1 };
  const question = await saveNote("question", "113-2_MS_012", "題目複習");
  assert(question.ok);
  const a = await saveNote("kb", slug + "#history", "命中");
  assert(a.ok);
  const hit = await getNotePage({ ...filter, text: "命中", source: "kb" });
  assert.equal(hit.result.total, 1);
  const row = hit.result.rows[0];
  assert.equal(row.href, "/learn/" + slug + "#history");
  assert.equal(row.title, "〈產科護理概論〉・產科照護的演進");
  assert.equal(row.items.length, 2);
  assert.equal((await getNotePage({ ...filter, source: "table", text: "命中" })).result.total, 0);
  assert.equal((await getNotePage({ ...filter, source: "other" })).reason, "bad_filter");
  const body = '<script>!</script> ![圖](https://example.org/)\n===\n[假連結](javascript:alert(1))';
  assert((await saveNote("kb", row.id, body, a.note.id)).ok);
  session.dev = false;
  assert.deepEqual((await getNoteUsage()).editable, []);
  const page = (await getNotePage(filter)).result;
  assert.deepEqual(page.sourceCounts, { question: 1, kb: 3, table: 3, free: 0 });
  assert.equal(page.rows.find(r => r.id === pair).href, "/tables/" + pdf);
  assert.equal(page.rows.find(r => r.id === pure).href, "/tables/knowledge/" + pure);
  assert.match(page.rows.find(r => r.type === "question").href, /#q-113-2_MS_012/);
  assert.deepEqual(await saveNote("kb", row.id, "x", a.note.id), denied);
  const file = await downloadNotes();
  assert(file.ok);
  assert.match(file.markdown, /題目筆記/);
  assert.match(file.markdown, /表格筆記/);
  assert.match(file.markdown, /知識庫筆記/);
  assert(file.markdown.includes("https://quiz.rnhighpass.com/learn/" + slug + "#history"));
  assert(file.markdown.includes("https://quiz.rnhighpass.com/tables/" + pdf));
  assert.doesNotMatch(file.markdown, /<script>|!\[圖\]|javascript:|^===/m);
  assert.equal((await deleteNote("kb", a.note.id)).ok, true);
  session.user = { id: "b" };
  assert.deepEqual(await getNotePage(filter), denied);
  assert.deepEqual(await downloadNotes(), denied);
  session.user = null;
  assert.deepEqual(await getNotePage(filter), denied);
  assert.deepEqual(await downloadNotes(), denied);
  session.user = { id: "a" };
  session.dev = true;
});

test("所有配對表兩種 ID 共用同一筆，所有純 PDF 均可開啟", async () => {
  const pairs = require("../src/data/table-pairs.json");
  const { tables } = require("../public/content-data/tables.json");
  for (const { id } of tables) {
    const summary = await getPageNoteTargets("table", id);
    assert(summary.ok, id);
    if (!pairs[id]) continue;
    assert.deepEqual(summary, await getPageNoteTargets("table", pairs[id].kb));
  }
});

test("自由筆記獨立分組、字數與位元組、科目、搜尋、隔離、關閉後權利", async () => {
  const { saveFreeNote, getNotePage, downloadNotes } = mod.exports;
  const meta = { title: "週末整理", subject: "01_生解" };
  const filter = { source: "free", subject: "", text: "", page: 1 };
  session.user = { id: "writer" };
  const a = await saveFreeNote(meta, "第一則");
  assert(a.ok);
  const b = await saveFreeNote({ title: "", subject: null }, "**重點**" + "字".repeat(40));
  assert(b.ok);
  assert.equal((await saveFreeNote({ ...meta, title: "😀".repeat(81) }, "x")).reason, "bad_title");
  assert.equal((await saveFreeNote({ ...meta, subject: "bad" }, "x")).reason, "bad_subject");
  assert.equal((await saveFreeNote(meta, "x".repeat(8192))).reason, "too_long");
  assert.equal((await getNotePage(filter)).result.total, 2);
  const none = await getNotePage({ ...filter, subject: "none" });
  assert.equal(none.result.rows[0].title, "重點" + "字".repeat(28));
  assert.equal((await getNotePage({ ...filter, text: "週末" })).result.total, 1);
  assert((await saveFreeNote(meta, "修改後", a.note.id)).ok);
  session.user = { id: "other" };
  assert.equal((await getNotePage(filter)).result.total, 0);
  assert.equal((await saveFreeNote(meta, "x", a.note.id)).reason, "missing");
  assert.deepEqual(await deleteNote("free", a.note.id), denied);
  session.user = { id: "writer" };
  session.dev = false;
  assert.deepEqual(await saveFreeNote(meta, "x", a.note.id), denied);
  assert.equal((await getNotePage(filter)).result.total, 2);
  assert.match((await downloadNotes()).markdown, /自由筆記 · 週末整理[\s\S]*修改後/);
  assert((await deleteNote("free", a.note.id)).ok);
  session.user = { id: "a" };
  session.dev = true;
});

test("置頂優先、科目改為未分類，輕量更新不讀寫內文與額度", async () => {
  session.user = { id: "organize" };
  const { saveFreeNote, updateNoteMeta, getNotePage } = mod.exports;
  const meta = { title: "", subject: "01_生解" };
  const { note } = await saveFreeNote(meta, "最早");
  const pin = { field: "pinned", value: true };
  queries = [];
  assert((await updateNoteMeta("free", note.id, pin)).ok);
  assert((await updateNoteMeta("free", note.id, { field: "subject", value: null })).ok);
  assert.doesNotMatch(queries.join(" "), /body_gz|body_bytes|note_usage/);
  assert(!(await updateNoteMeta("free", note.id, { field: "subject", value: "bad" })).ok);
  assert(!(await updateNoteMeta("free", note.id, { field: "body_gz", value: true })).ok);
  await saveFreeNote(meta, "較新");
  const { result } = await getNotePage({ subject: "", text: "", page: 1 });
  assert.equal(result.rows[0].title, "最早");
  assert.equal(result.counts.none, 1);
  session.dev = false;
  assert.deepEqual(await updateNoteMeta("free", note.id, pin), denied);
  session.dev = true;
  session.user = { id: "a" };
  assert(!(await updateNoteMeta("free", note.id, pin)).ok);
});

test("背景色只接受白名單與 null，換色不改內文或額度", async () => {
  const { note, usage } = await saveNote("kb", slug, "底色");
  const set = value => mod.exports.updateNoteMeta("kb", note.id, { field: "bg_color", value });
  queries = [];
  for (const value of ["cream", "mint", "mist", "blush", null]) assert.equal((await set(value)).meta.bg_color, value);
  for (const value of ["__proto__", "red", {}, 1]) assert(!(await set(value)).ok);
  assert.doesNotMatch(queries.join(" "), /body_gz|body_bytes|note_usage/);
  assert.deepEqual((await mod.exports.getNoteUsage()).usage, usage);
});

test("只追加到本人同題，保留原文、AI 標誌，超過單則或總額不寫入", async () => {
  session.user = { id: "append" };
  const q = "113-2_MS_012";
  const { appendAnswerToNote } = mod.exports;
  const a = await saveNote("question", q, "原文");
  const id = a.note.id;
  const add = text => appendAnswerToNote("question", q, id, text);
  assert.equal((await appendAnswerToNote("question", "105-1_BM_001", id, "x")).reason, "missing");
  assert.deepEqual(await appendAnswerToNote("free", "", id, "x"), denied);
  session.user = { id: "other" };
  assert.equal((await add("x")).reason, "missing");
  session.user = { id: "append" };
  session.dev = false;
  assert.deepEqual(await add("x"), denied);
  session.dev = true;
  assert.equal((await add("x".repeat(8192))).reason, "too_long");
  sql.exec("INSERT INTO note_quota_overrides VALUES ('append',25)");
  assert.equal((await add("回答")).reason, "quota");
  sql.exec("DELETE FROM note_quota_overrides WHERE user_id='append'");
  const added = await add("問答");
  assert.equal(added.note.body, "原文\n\n---\n\n問答");
  assert.equal(added.note.ai_generated, 1);
  assert.equal((await saveNote("question", q, "修改", id)).note.ai_generated, 1);
  const concurrent = await Promise.all([add("甲"), add("乙")]);
  assert(concurrent.some(r => r.ok));
  const final = (await getTargetNotes("question", q)).notes[0].body;
  for (const [i, r] of concurrent.entries()) {
    if (r.ok) assert(final.includes(i ? "乙" : "甲"));
    else assert.equal(r.reason, "conflict");
  }
  session.user = { id: "a" };
});

test("題目 AI 轉存自由筆記，保留來源與標記，清單隔離且關閉時拒絕", async () => {
  session.user = { id: "transfer" };
  const { saveFreeNote, getFreeChoices, transferQuestionAnswer, downloadNotes } = mod.exports;
  const q = "113-2_MS_012";
  const create = () => transferQuestionAnswer(q, "問答", { title: "我的提問" });
  const a = await create();
  assert(a.ok);
  assert.equal(a.note.subject, "07_內外");
  assert.equal(a.note.ai_generated, 1);
  assert.match(a.note.body, /#q-113-2_MS_012/);
  const b = await saveFreeNote({ title: "", subject: null }, "舊筆記");
  const add = () => transferQuestionAnswer(q, "補充", { id: b.note.id });
  const result = await add();
  assert.equal(result.note.subject, null);
  assert.equal(result.note.ai_generated, 1);
  assert.match(result.note.body, /^舊筆記[\s\S]*補充/);
  assert.match((await downloadNotes()).markdown, /\[來源題目\]\(https:\/\/quiz\.rnhighpass\.com\/exams\/113-2\/MS#q-113-2_MS_012\)/);
  assert.deepEqual((await getFreeChoices()).choices.map(c => c.title).sort(), ["我的提問", "舊筆記"]);
  session.user = { id: "other" };
  assert.deepEqual((await getFreeChoices()).choices, []);
  assert.equal((await add()).reason, "missing");
  session.dev = false;
  assert.deepEqual(await create(), denied);
  assert.deepEqual(await getFreeChoices(), denied);
  session.dev = true;
  session.user = { id: "a" };
});

test("分類加總、最大筆記、批次跨帳號或過期整批拒絕、關閉後可刪本人資料", async () => {
  const { getNoteCategories, getLargestNotes, deleteSelectedNotes, saveFreeNote, getNoteUsage } = mod.exports;
  session.user = { id: "batch-a" };
  const a = await saveNote("kb", slug, "一");
  const b = await saveFreeNote({ title: "第二則", subject: null }, "abcdefghijklmnop");
  session.user = { id: "batch-b" };
  const c = await saveNote("table", pdf, "其他人的");
  session.user = { id: "batch-a" };
  session.dev = false;
  queries = [];
  const groups = await getNoteCategories();
  assert.equal(queries.length, 1);
  assert.doesNotMatch(queries[0], /body_gz/);
  assert.equal(groups.rows.length, 2);
  assert.equal(groups.rows.reduce((sum, row) => sum + row.bytes, 0), b.usage.bytes);
  assert.equal((await getLargestNotes("", 0)).items[0].id, b.note.id);
  assert.equal((await getLargestNotes("kb", 0)).items.length, 1);
  for (const invalid of [[], [a.note, a.note], [a.note, c.note], [a.note, { ...b.note, updated_at: 0 }], [null]]) {
    assert(!(await deleteSelectedNotes(invalid)).ok);
    assert.equal((await getNoteUsage()).usage.count, 2);
  }
  const deleted = await deleteSelectedNotes([a.note, b.note]);
  assert.equal(deleted.usage.count, 0);
  assert.equal(deleted.usage.bytes, 0);
  assert.deepEqual(await getNoteCategories(), denied);
  session.user = { id: "batch-b" };
  assert.equal((await getNoteUsage()).usage.count, 1);
  assert.equal((await deleteSelectedNotes([c.note])).usage.count, 0);
  session.user = null;
  assert.deepEqual(await deleteSelectedNotes([b.note]), denied);
  session.user = { id: "a" };
  session.dev = true;
});

test("預設 1 MiB 與單則 8 KiB 邊界含標題，超額追加不動原文與用量", async () => {
  session.user = { id: "limits" };
  const { saveFreeNote, transferQuestionAnswer, getNoteUsage, getNotePage } = mod.exports;
  const meta = { title: "字", subject: null };
  const full = await saveFreeNote(meta, "x".repeat(8189));
  assert.equal(full.usage.max, 8192);
  assert.equal(full.usage.quota, 1048576);
  assert.equal((await saveFreeNote(meta, "x".repeat(8190))).reason, "too_long");
  const add = id => transferQuestionAnswer("113-2_MS_012", "AI 回答", { id });
  assert.equal((await add(full.note.id)).reason, "too_long");
  const small = await saveFreeNote(meta, "原文");
  // 在記憶體 SQLite 製造其他筆記占滿額度的帳戶狀態。
  sql.prepare("UPDATE note_usage SET bytes=? WHERE user_id=?").run(1048576, "limits");
  assert.equal((await add(small.note.id)).reason, "quota");
  assert.equal((await getNoteUsage()).usage.bytes, 1048576);
  const page = await getNotePage({ subject: "", text: "原文", page: 1 });
  assert.equal(page.result.rows[0].preview, "原文");
  session.user = { id: "a" };
});
