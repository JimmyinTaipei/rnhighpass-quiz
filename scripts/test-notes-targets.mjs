// node scripts/test-notes-targets.mjs （Node 22）。只使用記憶體 SQLite 與 0001、0002。
import assert from "node:assert/strict";
import { globSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";

const require = createRequire(import.meta.url);
const { build } = require("../" + globSync("node_modules/.pnpm/esbuild@*/node_modules/esbuild")[0]);
const MIGRATION_0001 = readFileSync("database/d1-notes/migrations/0001_init.sql", "utf8");
const MIGRATION_0002 = readFileSync("database/d1-notes/migrations/0002_notes_meta.sql", "utf8");

// 打包一次，後續每個測試案例以獨立 SQLite、session 與公開開關實例化，互不汙染。
const { outputFiles } = await build({
  entryPoints: ["src/lib/notes/actions.ts"],
  bundle: true,
  write: false,
  platform: "node",
  packages: "external",
  plugins: [
    {
      name: "local-session-and-config",
      setup(builder) {
        builder.onResolve({ filter: /^server-only$/ }, () => ({ path: "server-only", namespace: "marker" }));
        builder.onLoad({ filter: /.*/, namespace: "marker" }, () => ({ contents: "" }));
        builder.onLoad({ filter: /src\/lib\/(dev-mode|data|notes\/db)\.ts$/ }, () => ({
          contents: "export const getDevMode=async()=>session.dev, getCurrentUser=async()=>session.user, notesDb=()=>session.db;",
        }));
        // U2-c1 測試「AI 尚未公開」的權限邊界，不依賴正式站開關。
        builder.onLoad({ filter: /src\/lib\/ai\/config\.ts$/ }, ({ path }) => ({
          contents: readFileSync(path, "utf8").replace("export const AI_PUBLIC = true;", "export const AI_PUBLIC = testConfig.ai ?? true;"),
          loader: "ts",
        }));
        builder.onLoad({ filter: /src\/lib\/notes\/config\.ts$/ }, () => ({
          contents: "export const NOTES_PUBLIC=testConfig.notes; export const NOTES_SCOPE_PUBLIC=testConfig.noteScopes;",
        }));
      },
    },
  ],
});
const bundleCode = outputFiles[0].text;

const CONFIG_ALL_OPEN = {
  notes: true,
  noteScopes: { question: true, kb: true, table: true, free: true, highlight: false },
};
const CONFIG_ALL_CLOSED = {
  notes: false,
  noteScopes: { question: false, kb: false, table: false, free: false, highlight: false },
};
const CONFIG_PARTIAL_TABLE_ONLY = {
  notes: true,
  noteScopes: { question: false, kb: false, table: true, free: false, highlight: false },
};

function createEnv({ user = { id: "a" }, dev = true, config = CONFIG_ALL_OPEN } = {}) {
  const sql = new DatabaseSync(":memory:");
  sql.exec(MIGRATION_0001);
  sql.exec("INSERT INTO notes VALUES ('old','legacy','question','q',NULL,x'00',1,0,1,1)");
  sql.exec(MIGRATION_0002);
  assert.deepEqual(
    { ...sql.prepare("SELECT title,pinned,bg_color FROM notes WHERE id='old'").get() },
    { title: null, pinned: 0, bg_color: null },
  );

  let queries = [];
  const db = {
    prepare(text) {
      return {
        bind(...values) {
          const run = () => {
            queries.push(text);
            return sql.prepare(text).all(...values.map((v) => (v instanceof ArrayBuffer ? new Uint8Array(v) : v)));
          };
          return { first: async () => run()[0], all: async () => ({ results: run() }) };
        },
      };
    },
    batch: async (statements) => Promise.all(statements.map((statement) => statement.all())),
  };

  const session = { user, dev, db };
  let actions = loadActions(config);

  function loadActions(nextConfig) {
    const mod = { exports: {} };
    new Function("require", "session", "testConfig", "module", bundleCode)(require, session, nextConfig, mod);
    return mod.exports;
  }

  return {
    sql,
    session,
    get actions() {
      return actions;
    },
    get queries() {
      return queries;
    },
    resetQueries() {
      queries = [];
    },
    useConfig(nextConfig) {
      actions = loadActions(nextConfig);
      return actions;
    },
    uid() {
      return session.user?.id ?? null;
    },
  };
}

const pairs = require("../src/data/table-pairs.json");
const { tables } = require("../public/content-data/tables.json");
const slug = "obstetric-nursing-foundations";
const pdf = "tbl_obs_ch01_care_models";
const pair = "kb-obstetric-nursing-foundations-care-models-comparison";
const pure = "kb-obstetric-nursing-foundations-family-centered-0f16cac1";
const newlyPairedPdf = "tbl_生解Ch05_motor_neuron_and_posture";
const newlyPairedKb = pairs[newlyPairedPdf]?.kb;
const purePdf = tables.find((t) => !pairs[t.id])?.id;
assert.ok(newlyPairedKb, "expected tbl_生解Ch05_motor_neuron_and_posture to be paired");
assert.ok(purePdf, "expected at least one unpaired pure PDF table");

const denied = { ok: false, reason: "not_allowed" };
const accountChanged = { ok: false, reason: "account_changed" };

test("1. 整篇、段落、合併考點、配對表及兩種單邊表", async () => {
  const env = createEnv({ config: CONFIG_ALL_OPEN, dev: false });
  const { saveNote, getTargetNotes, getPageNoteTargets } = env.actions;
  const uid = env.uid();

  for (const [type, id, canonical] of [
    ["kb", slug, slug],
    ["kb", slug + "#history", slug + "#history"],
    ["kb", slug + "#exam-points", slug + "#summary"],
    ["table", pdf, pair],
    ["table", pure, pure],
    ["table", newlyPairedPdf, newlyPairedKb],
    ["table", purePdf, purePdf],
  ]) {
    const saved = await saveNote(type, id, "複習" + id, undefined, false, { expectedUserId: uid });
    assert.equal(saved.ok, true, id);
    assert.equal(saved.note.target_id, canonical);
    if (type === "kb" || id === pure) assert.equal(saved.note.subject, "08_產科");
    const loaded = await getTargetNotes(type, canonical, uid);
    assert.equal(loaded.ok, true);
    assert.equal(loaded.owner, uid);
    assert.deepEqual(loaded.notes, [saved.note]);
  }

  env.resetQueries();
  const summary = await getPageNoteTargets("kb", slug, uid);
  assert.equal(summary.ok, true);
  assert.equal(summary.owner, uid);
  assert.equal(env.queries.length, 1);
  assert.doesNotMatch(env.queries[0], /body_gz/);
  assert.equal(summary.usage.count, 7);
  assert.equal(summary.targets.length, 5);
  const tableSummary = await getPageNoteTargets("table", pdf, uid);
  assert.equal(tableSummary.targets[0].target_id, pair);
});

test("2. 拒絕非法目標、自由筆記及整篇文章 AI", async () => {
  const env = createEnv({ config: CONFIG_ALL_OPEN, dev: true });
  const { saveNote, getTargetNotes } = env.actions;
  const uid = env.uid();

  for (const [type, id] of [
    ["kb", "toString"],
    ["kb", "__proto__"],
    ["kb", slug + "#"],
    ["kb", slug + "#xx"],
    ["kb", slug + "#history#"],
    ["table", "tbl_unknown"],
    ["table", "kb-unknown"],
    ["table", slug],
    ["kb", null],
  ]) {
    assert.equal((await saveNote(type, id, "x", undefined, false, { expectedUserId: uid })).reason, "bad_target");
    assert.equal((await getTargetNotes(type, id, uid)).reason, "bad_target");
  }
  assert.deepEqual(await saveNote("free", "", "x", undefined, false, { expectedUserId: uid }), denied);
  assert.deepEqual(await saveNote("kb", slug, "x", undefined, true, { expectedUserId: uid }), denied);
});

test("3. 跨帳號與跨目標隔離，全關與部分開啟後禁止讀寫未開內容頁，保留本人刪除權", async () => {
  const env = createEnv({ config: CONFIG_ALL_OPEN, dev: false });
  const savedKb = await env.actions.saveNote("kb", slug, "文章私密", undefined, false, { expectedUserId: "a" });
  const savedTable = await env.actions.saveNote("table", pdf, "表格私密", undefined, false, { expectedUserId: "a" });
  assert(savedKb.ok && savedTable.ok);
  const { note } = savedTable;

  assert.equal(
    (await env.actions.saveNote("table", pure, "x", note.id, false, {
      expectedUserId: "a",
      expectedUpdatedAt: note.updated_at,
    })).reason,
    "missing",
  );
  assert.deepEqual(await env.actions.deleteNote("kb", note.id, "a"), denied);

  // 換帳號 B：讀不到 A 的筆記，也無法修改或刪除 A 的筆記
  env.session.user = { id: "b" };
  assert.deepEqual((await env.actions.getTargetNotes("table", pdf, "b")).notes, []);
  assert.deepEqual((await env.actions.getPageNoteTargets("kb", slug, "b")).targets, []);
  assert.equal(
    (await env.actions.saveNote("table", pdf, "x", note.id, false, {
      expectedUserId: "b",
      expectedUpdatedAt: note.updated_at,
    })).reason,
    "missing",
  );
  assert.deepEqual(await env.actions.deleteNote("table", note.id, "b"), denied);

  // 部分開啟：只開 table、關閉 kb
  env.session.user = { id: "a" };
  env.useConfig(CONFIG_PARTIAL_TABLE_ONLY);
  assert.deepEqual(await env.actions.getTargetNotes("kb", slug, "a"), denied);
  assert.deepEqual(await env.actions.saveNote("kb", slug, "x", undefined, false, { expectedUserId: "a" }), denied);
  const partialSummary = await env.actions.getPageNoteTargets("kb", slug, "a");
  assert.equal(partialSummary.ok, true);
  assert.deepEqual(
    partialSummary.targets.map((t) => t.target_type),
    ["table"],
  );
  assert.equal((await env.actions.getTargetNotes("table", pdf, "a")).notes.length, 1);

  // 全關（非 DEV）：內容頁全拒絕且 0 查詢，但仍可刪除本人舊筆記
  env.useConfig(CONFIG_ALL_CLOSED);
  env.resetQueries();
  for (const [type, id] of [
    ["kb", slug],
    ["table", pdf],
  ]) {
    assert.deepEqual(await env.actions.saveNote(type, id, "x", undefined, false, { expectedUserId: "a" }), denied);
    assert.deepEqual(await env.actions.getTargetNotes(type, id, "a"), denied);
    assert.deepEqual(await env.actions.getPageNoteTargets(type, id, "a"), denied);
  }
  assert.equal(env.queries.length, 0);
  assert.equal((await env.actions.deleteNote("table", note.id, "a")).ok, true);
  assert.equal((await env.actions.deleteNote("kb", savedKb.note.id, "a")).ok, true);
});

test("4. 收藏本跨來源、就地編輯、唯讀匯出、連結與轉義", async () => {
  const env = createEnv({ config: CONFIG_ALL_OPEN, dev: false });
  const filter = { text: "", subject: "", page: 1 };

  assert((await env.actions.saveNote("kb", slug, "整篇", undefined, false, { expectedUserId: "a" })).ok);
  assert((await env.actions.saveNote("kb", slug + "#history", "段落舊", undefined, false, { expectedUserId: "a" })).ok);
  assert((await env.actions.saveNote("kb", slug + "#exam-points", "考點", undefined, false, { expectedUserId: "a" })).ok);
  assert((await env.actions.saveNote("table", pdf, "配對表", undefined, false, { expectedUserId: "a" })).ok);
  assert((await env.actions.saveNote("table", pure, "知識表", undefined, false, { expectedUserId: "a" })).ok);
  assert((await env.actions.saveNote("table", purePdf, "純表", undefined, false, { expectedUserId: "a" })).ok);

  const question = await env.actions.saveNote("question", "113-2_MS_012", "題目複習", undefined, false, { expectedUserId: "a" });
  assert(question.ok);
  const a = await env.actions.saveNote("kb", slug + "#history", "命中", undefined, false, { expectedUserId: "a" });
  assert(a.ok);

  const hit = await env.actions.getNotePage({ ...filter, text: "命中", source: "kb" }, "a");
  assert.equal(hit.ok, true);
  assert.equal(hit.owner, "a");
  assert.equal(hit.result.total, 1);
  const row = hit.result.rows[0];
  assert.equal(row.href, "/learn/" + slug + "#history");
  assert.equal(row.title, "〈產科護理概論〉・產科照護的演進");
  assert.equal(row.items.length, 2);
  assert.equal((await env.actions.getNotePage({ ...filter, source: "table", text: "命中" }, "a")).result.total, 0);
  assert.equal((await env.actions.getNotePage({ ...filter, source: "other" }, "a")).reason, "bad_filter");

  const body = '<script>!</script> ![圖](https://example.org/)\n===\n[假連結](javascript:alert(1))';
  const edited = await env.actions.saveNote("kb", row.id, body, a.note.id, false, {
    expectedUserId: "a",
    expectedUpdatedAt: a.note.updated_at,
  });
  assert(edited.ok);

  // 切換為全關設定（一般使用者）：收藏本唯讀、可匯出、可刪除、不可編輯
  env.useConfig(CONFIG_ALL_CLOSED);
  assert.deepEqual((await env.actions.getNoteUsage("a")).editable, []);
  const page = (await env.actions.getNotePage(filter, "a")).result;
  assert.deepEqual(page.sourceCounts, { question: 1, kb: 3, table: 3, free: 0 });
  assert.equal(page.rows.find((r) => r.id === pair).href, "/tables/" + pdf);
  assert.equal(page.rows.find((r) => r.id === pure).href, "/tables/knowledge/" + pure);
  assert.match(page.rows.find((r) => r.type === "question").href, /#q-113-2_MS_012/);
  assert.deepEqual(
    await env.actions.saveNote("kb", row.id, "x", a.note.id, false, {
      expectedUserId: "a",
      expectedUpdatedAt: edited.note.updated_at,
    }),
    denied,
  );
  const file = await env.actions.downloadNotes("a");
  assert(file.ok);
  assert.equal(file.owner, "a");
  assert.match(file.markdown, /題目筆記/);
  assert.match(file.markdown, /表格筆記/);
  assert.match(file.markdown, /知識庫筆記/);
  assert(file.markdown.includes("https://quiz.rnhighpass.com/learn/" + slug + "#history"));
  assert(file.markdown.includes("https://quiz.rnhighpass.com/tables/" + pdf));
  assert.doesNotMatch(file.markdown, /<script>|!\[圖\]|javascript:|^===/m);
  assert.equal((await env.actions.deleteNote("kb", a.note.id, "a")).ok, true);

  // 無舊資料的帳號 B 及未登入訪客在關閉時一律拒絕
  env.session.user = { id: "b" };
  assert.deepEqual(await env.actions.getNotePage(filter, "b"), denied);
  assert.deepEqual(await env.actions.downloadNotes("b"), denied);
  env.session.user = null;
  assert.deepEqual(await env.actions.getNotePage(filter), denied);
  assert.deepEqual(await env.actions.downloadNotes(), denied);
});

test("5. 所有配對表兩種 ID 共用同一筆，所有純 PDF 均可開啟", async () => {
  const env = createEnv({ config: CONFIG_ALL_OPEN, dev: false });
  const { getPageNoteTargets } = env.actions;
  const uid = env.uid();

  for (const { id } of tables) {
    const summary = await getPageNoteTargets("table", id, uid);
    assert(summary.ok, id);
    if (!pairs[id]) continue;
    assert.deepEqual(summary, await getPageNoteTargets("table", pairs[id].kb, uid));
  }
});

test("6. 自由筆記獨立分組、字數與位元組、科目、搜尋、隔離、關閉後權利", async () => {
  const env = createEnv({ user: { id: "writer" }, config: CONFIG_ALL_OPEN, dev: false });
  const meta = { title: "週末整理", subject: "01_生解" };
  const filter = { source: "free", subject: "", text: "", page: 1 };

  const a = await env.actions.saveFreeNote(meta, "第一則", undefined, { expectedUserId: "writer" });
  assert(a.ok);
  const b = await env.actions.saveFreeNote({ title: "", subject: null }, "**重點**" + "字".repeat(40), undefined, {
    expectedUserId: "writer",
  });
  assert(b.ok);
  assert.equal(
    (await env.actions.saveFreeNote({ ...meta, title: "😀".repeat(81) }, "x", undefined, { expectedUserId: "writer" })).reason,
    "bad_title",
  );
  assert.equal(
    (await env.actions.saveFreeNote({ ...meta, subject: "bad" }, "x", undefined, { expectedUserId: "writer" })).reason,
    "bad_subject",
  );
  assert.equal(
    (await env.actions.saveFreeNote(meta, "x".repeat(8192), undefined, { expectedUserId: "writer" })).reason,
    "too_long",
  );
  assert.equal((await env.actions.getNotePage(filter, "writer")).result.total, 2);
  const none = await env.actions.getNotePage({ ...filter, subject: "none" }, "writer");
  assert.equal(none.result.rows[0].title, "重點" + "字".repeat(28));
  assert.equal((await env.actions.getNotePage({ ...filter, text: "週末" }, "writer")).result.total, 1);

  const edited = await env.actions.saveFreeNote(meta, "修改後", a.note.id, {
    expectedUserId: "writer",
    expectedUpdatedAt: a.note.updated_at,
  });
  assert(edited.ok);

  env.session.user = { id: "other" };
  assert.equal((await env.actions.getNotePage(filter, "other")).result.total, 0);
  assert.equal(
    (await env.actions.saveFreeNote(meta, "x", a.note.id, {
      expectedUserId: "other",
      expectedUpdatedAt: edited.note.updated_at,
    })).reason,
    "missing",
  );
  assert.deepEqual(await env.actions.deleteNote("free", a.note.id, "other"), denied);

  env.session.user = { id: "writer" };
  env.useConfig(CONFIG_ALL_CLOSED);
  assert.deepEqual(
    await env.actions.saveFreeNote(meta, "x", a.note.id, {
      expectedUserId: "writer",
      expectedUpdatedAt: edited.note.updated_at,
    }),
    denied,
  );
  assert.equal((await env.actions.getNotePage(filter, "writer")).result.total, 2);
  assert.match((await env.actions.downloadNotes("writer")).markdown, /自由筆記 · 週末整理[\s\S]*修改後/);
  assert((await env.actions.deleteNote("free", a.note.id, "writer")).ok);
});

test("7. 置頂優先、科目改為未分類，輕量更新不讀寫內文與額度", async () => {
  const env = createEnv({ user: { id: "organize" }, config: CONFIG_ALL_OPEN, dev: false });
  const meta = { title: "", subject: "01_生解" };
  const { note } = await env.actions.saveFreeNote(meta, "最早", undefined, { expectedUserId: "organize" });
  const pin = { field: "pinned", value: true };

  env.resetQueries();
  const pinned = await env.actions.updateNoteMeta("free", note.id, pin, { expectedUserId: "organize" });
  assert(pinned.ok);
  assert(
    (await env.actions.updateNoteMeta("free", note.id, { field: "subject", value: null }, {
      expectedUserId: "organize",
      expectedUpdatedAt: pinned.meta.updated_at,
    })).ok,
  );
  assert.doesNotMatch(env.queries.join(" "), /body_gz|body_bytes|note_usage/);
  assert(!(await env.actions.updateNoteMeta("free", note.id, { field: "subject", value: "bad" }, { expectedUserId: "organize" })).ok);
  assert(!(await env.actions.updateNoteMeta("free", note.id, { field: "body_gz", value: true }, { expectedUserId: "organize" })).ok);

  await env.actions.saveFreeNote(meta, "較新", undefined, { expectedUserId: "organize" });
  const { result } = await env.actions.getNotePage({ subject: "", text: "", page: 1 }, "organize");
  assert.equal(result.rows[0].title, "最早");
  assert.equal(result.counts.none, 1);

  env.useConfig(CONFIG_ALL_CLOSED);
  assert.deepEqual(await env.actions.updateNoteMeta("free", note.id, pin, { expectedUserId: "organize" }), denied);

  env.useConfig(CONFIG_ALL_OPEN);
  env.session.user = { id: "a" };
  assert(!(await env.actions.updateNoteMeta("free", note.id, pin, { expectedUserId: "a" })).ok);
});

test("8. 背景色只接受白名單與 null，換色不改內文或額度", async () => {
  const env = createEnv({ config: CONFIG_ALL_OPEN, dev: false });
  const uid = env.uid();
  const { note, usage } = await env.actions.saveNote("kb", slug, "底色", undefined, false, { expectedUserId: uid });
  const set = (value) => env.actions.updateNoteMeta("kb", note.id, { field: "bg_color", value }, { expectedUserId: uid });

  env.resetQueries();
  for (const value of ["cream", "mint", "mist", "blush", null]) {
    assert.equal((await set(value)).meta.bg_color, value);
  }
  for (const value of ["__proto__", "red", {}, 1]) {
    assert(!(await set(value)).ok);
  }
  assert.doesNotMatch(env.queries.join(" "), /body_gz|body_bytes|note_usage/);
  assert.deepEqual((await env.actions.getNoteUsage(uid)).usage, usage);
});

test("9. 只追加到本人同題，保留原文、AI 標誌，超過單則或總額不寫入", async () => {
  const env = createEnv({ user: { id: "append" }, config: CONFIG_ALL_OPEN, dev: true });
  const q = "113-2_MS_012";
  const a = await env.actions.saveNote("question", q, "原文", undefined, false, { expectedUserId: "append" });
  const id = a.note.id;
  const add = (text, uid = "append") => env.actions.appendAnswerToNote("question", q, id, text, uid);

  assert.equal((await env.actions.appendAnswerToNote("question", "105-1_BM_001", id, "x", "append")).reason, "missing");
  assert.deepEqual(await env.actions.appendAnswerToNote("free", "", id, "x", "append"), denied);

  env.session.user = { id: "other" };
  assert.equal((await add("x", "other")).reason, "missing");

  // 明確關閉題目來源，避免依賴正式公開狀態。
  env.useConfig({ ...CONFIG_ALL_OPEN, noteScopes: { ...CONFIG_ALL_OPEN.noteScopes, question: false } });
  env.session.user = { id: "append" };
  env.session.dev = false;
  assert.deepEqual(await add("x", "append"), denied);

  env.session.dev = true;
  assert.equal((await add("x".repeat(8192))).reason, "too_long");
  env.sql.exec("INSERT INTO note_quota_overrides VALUES ('append',25)");
  assert.equal((await add("回答")).reason, "quota");
  env.sql.exec("DELETE FROM note_quota_overrides WHERE user_id='append'");

  const added = await add("問答");
  assert.equal(added.note.body, "原文\n\n---\n\n問答");
  assert.equal(added.note.ai_generated, 1);

  const edited = await env.actions.saveNote("question", q, "修改", id, false, {
    expectedUserId: "append",
    expectedUpdatedAt: added.note.updated_at,
  });
  assert.equal(edited.ok, true);
  assert.equal(edited.note.ai_generated, 1);

  const concurrent = await Promise.all([add("甲"), add("乙")]);
  assert(concurrent.some((r) => r.ok));
  const final = (await env.actions.getTargetNotes("question", q, "append")).notes[0].body;
  for (const [i, r] of concurrent.entries()) {
    if (r.ok) assert(final.includes(i ? "乙" : "甲"));
    else assert.equal(r.reason, "conflict");
  }
});

test("10. 題目 AI 轉存自由筆記，保留來源與標記，清單隔離且關閉時拒絕", async () => {
  const env = createEnv({ user: { id: "transfer" }, config: CONFIG_ALL_OPEN, dev: true });
  const q = "113-2_MS_012";
  const create = (uid = "transfer") => env.actions.transferAnswerToFree("question", q, "問答", { title: "我的提問" }, uid);

  const a = await create();
  assert(a.ok);
  assert.equal(a.note.subject, "07_內外");
  assert.equal(a.note.ai_generated, 1);
  assert.match(a.note.body, /#q-113-2_MS_012/);

  const b = await env.actions.saveFreeNote({ title: "", subject: null }, "舊筆記", undefined, { expectedUserId: "transfer" });
  const add = (uid = "transfer") => env.actions.transferAnswerToFree("question", q, "補充", { id: b.note.id }, uid);
  const result = await add();
  assert.equal(result.note.subject, null);
  assert.equal(result.note.ai_generated, 1);
  assert.match(result.note.body, /^舊筆記[\s\S]*補充/);
  assert.match((await env.actions.downloadNotes("transfer")).markdown, /\[來源題目\]\(https:\/\/quiz\.rnhighpass\.com\/exams\/113-2\/MS#q-113-2_MS_012\)/);

  const choices = await env.actions.getFreeChoices("question", "transfer");
  assert.equal(choices.owner, "transfer");
  assert.deepEqual(choices.choices.map((c) => c.title).sort(), ["我的提問", "舊筆記"]);

  env.session.user = { id: "other" };
  assert.deepEqual((await env.actions.getFreeChoices("question", "other")).choices, []);
  assert.equal((await add("other")).reason, "missing");

  env.session.dev = false;
  assert.equal((await create("other")).ok, true);
  env.useConfig({ ...CONFIG_ALL_OPEN, noteScopes: { ...CONFIG_ALL_OPEN.noteScopes, free: false } });
  assert.deepEqual(await create("other"), denied);
  assert.deepEqual(await env.actions.getFreeChoices("question", "other"), denied);
});

test("11. 分類加總、最大筆記、批次跨帳號或過期整批拒絕、關閉後可刪本人資料", async () => {
  const env = createEnv({ user: { id: "batch-a" }, config: CONFIG_ALL_OPEN, dev: false });
  const a = await env.actions.saveNote("kb", slug, "一", undefined, false, { expectedUserId: "batch-a" });
  const b = await env.actions.saveFreeNote({ title: "第二則", subject: null }, "abcdefghijklmnop", undefined, {
    expectedUserId: "batch-a",
  });
  env.session.user = { id: "batch-b" };
  const c = await env.actions.saveNote("table", pdf, "其他人的", undefined, false, { expectedUserId: "batch-b" });

  // 切換為全關設定（一般使用者）：本人仍可檢視分類、最大筆記並批次刪除
  env.session.user = { id: "batch-a" };
  env.useConfig(CONFIG_ALL_CLOSED);
  env.resetQueries();
  const groups = await env.actions.getNoteCategories("batch-a");
  assert.equal(groups.ok, true);
  assert.equal(groups.owner, "batch-a");
  assert.equal(env.queries.length, 1);
  assert.doesNotMatch(env.queries[0], /body_gz/);
  assert.equal(groups.rows.length, 2);
  assert.equal(groups.rows.reduce((sum, row) => sum + row.bytes, 0), b.usage.bytes);
  assert.equal((await env.actions.getLargestNotes("", 0, "batch-a")).items[0].id, b.note.id);
  assert.equal((await env.actions.getLargestNotes("kb", 0, "batch-a")).items.length, 1);

  for (const invalid of [[], [a.note, a.note], [a.note, c.note], [a.note, { ...b.note, updated_at: 0 }], [null]]) {
    assert(!(await env.actions.deleteSelectedNotes(invalid, "batch-a")).ok);
    assert.equal((await env.actions.getNoteUsage("batch-a")).usage.count, 2);
  }
  const deleted = await env.actions.deleteSelectedNotes([a.note, b.note], "batch-a");
  assert.equal(deleted.usage.count, 0);
  assert.equal(deleted.usage.bytes, 0);
  assert.deepEqual(await env.actions.getNoteCategories("batch-a"), denied);

  env.session.user = { id: "batch-b" };
  assert.equal((await env.actions.getNoteUsage("batch-b")).usage.count, 1);
  assert.equal((await env.actions.deleteSelectedNotes([c.note], "batch-b")).usage.count, 0);

  env.session.user = null;
  assert.deepEqual(await env.actions.deleteSelectedNotes([b.note], "batch-a"), denied);
});

test("12. 預設 1 MiB 與單則 8 KiB 邊界含標題，超額追加不動原文與用量", async () => {
  const env = createEnv({ user: { id: "limits" }, config: CONFIG_ALL_OPEN, dev: true });
  const meta = { title: "字", subject: null };
  const full = await env.actions.saveFreeNote(meta, "x".repeat(8189), undefined, { expectedUserId: "limits" });
  assert.equal(full.usage.max, 8192);
  assert.equal(full.usage.quota, 1048576);
  assert.equal(
    (await env.actions.saveFreeNote(meta, "x".repeat(8190), undefined, { expectedUserId: "limits" })).reason,
    "too_long",
  );
  const add = (id) => env.actions.transferAnswerToFree("question", "113-2_MS_012", "AI 回答", { id }, "limits");
  assert.equal((await add(full.note.id)).reason, "too_long");

  const small = await env.actions.saveFreeNote(meta, "原文", undefined, { expectedUserId: "limits" });
  // 在記憶體 SQLite 製造其他筆記占滿額度的帳戶狀態。
  env.sql.prepare("UPDATE note_usage SET bytes=? WHERE user_id=?").run(1048576, "limits");
  assert.equal((await add(small.note.id)).reason, "quota");
  assert.equal((await env.actions.getNoteUsage("limits")).usage.bytes, 1048576);
  const page = await env.actions.getNotePage({ subject: "", text: "原文", page: 1 }, "limits");
  assert.equal(page.result.rows[0].preview, "原文");
});

test("A01. 換帳號空窗與缺預期帳號：新增、轉存、編刪與讀取全數核對擁有者且絕不寫入他帳", async () => {
  const env = createEnv({ user: { id: "user-a" }, config: CONFIG_ALL_OPEN, dev: true });
  const q = "113-2_MS_012";
  const aNote = await env.actions.saveNote("question", q, "A 的筆記", undefined, false, { expectedUserId: "user-a" });
  const aFree = await env.actions.saveFreeNote({ title: "A 自由", subject: "01_生解" }, "A 內容", undefined, {
    expectedUserId: "user-a",
  });
  assert(aNote.ok && aFree.ok);

  // 模擬另一分頁已切換為 user-b，但原頁草稿仍固定 expectedUserId = "user-a"
  env.session.user = { id: "user-b" };
  assert.deepEqual(await env.actions.saveNote("kb", slug, "A 新草稿", undefined, false, { expectedUserId: "user-a" }), accountChanged);
  assert.deepEqual(
    await env.actions.saveFreeNote({ title: "A 草稿", subject: null }, "A 內容", undefined, { expectedUserId: "user-a" }),
    accountChanged,
  );
  assert.deepEqual(
    await env.actions.transferAnswerToFree("question", q, "A 問答", { title: "轉存" }, "user-a"),
    accountChanged,
  );
  assert.deepEqual(
    await env.actions.appendAnswerToNote("question", q, aNote.note.id, "A 補充", "user-a"),
    accountChanged,
  );
  assert.deepEqual(
    await env.actions.updateNoteMeta("free", aFree.note.id, { field: "pinned", value: true }, { expectedUserId: "user-a" }),
    accountChanged,
  );
  assert.deepEqual(await env.actions.deleteNote("question", aNote.note.id, "user-a"), accountChanged);
  assert.deepEqual(await env.actions.deleteSelectedNotes([aNote.note], "user-a"), accountChanged);

  // 缺少 expectedUserId（身分未明）也不得寫入
  assert.deepEqual(await env.actions.saveNote("kb", slug, "無主草稿"), accountChanged);
  assert.deepEqual(await env.actions.saveFreeNote({ title: "無主", subject: null }, "內容"), accountChanged);
  assert.deepEqual(await env.actions.transferAnswerToFree("question", q, "無主問答", { title: "轉存" }), accountChanged);

  // 讀取帶入舊 expectedUserId 亦回傳 account_changed
  assert.deepEqual(await env.actions.getMyNotedQuestionIds("user-a"), accountChanged);
  assert.deepEqual(await env.actions.getPageNoteTargets("kb", slug, "user-a"), accountChanged);
  assert.deepEqual(await env.actions.getTargetNotes("question", q, "user-a"), accountChanged);
  assert.deepEqual(await env.actions.getNotePage({ text: "", subject: "", page: 1 }, "user-a"), accountChanged);
  assert.deepEqual(await env.actions.getFreeChoices("question", "user-a"), accountChanged);
  assert.deepEqual(await env.actions.getNoteUsage("user-a"), accountChanged);
  assert.deepEqual(await env.actions.getNoteCategories("user-a"), accountChanged);
  assert.deepEqual(await env.actions.getLargestNotes("", 0, "user-a"), accountChanged);
  assert.deepEqual(await env.actions.downloadNotes("user-a"), accountChanged);

  // 確認 user-b 資料庫完全沒有被寫入任何 A 的草稿
  const bUsage = await env.actions.getNoteUsage("user-b");
  assert.equal(bUsage.ok, true);
  assert.equal(bUsage.owner, "user-b");
  assert.equal(bUsage.usage.count, 0);
});

test("A02. 一般編輯與自由筆記標題／科目核對版本號，防覆蓋已追加 AI 回答或他機編輯", async () => {
  const env = createEnv({ user: { id: "user-a" }, config: CONFIG_ALL_OPEN, dev: true });
  const q = "113-2_MS_012";

  // 1. 題目筆記：開啟舊版 v1 → 另一處追加 AI 回答變成 v2 → 舊版一般編輯必須 conflict 不覆蓋
  const created = await env.actions.saveNote("question", q, "舊版", undefined, false, { expectedUserId: "user-a" });
  assert(created.ok);
  const v1 = created.note.updated_at;
  const appended = await env.actions.appendAnswerToNote("question", q, created.note.id, "甲回答", "user-a");
  assert(appended.ok);
  assert(appended.note.updated_at > v1, "updated_at must monotonically increase even within same ms");

  const staleEdit = await env.actions.saveNote("question", q, "舊版＋人工", created.note.id, false, {
    expectedUserId: "user-a",
    expectedUpdatedAt: v1,
  });
  assert.equal(staleEdit.ok, false);
  assert.equal(staleEdit.reason, "conflict");

  // 未傳版本號亦拒絕覆寫
  const noVersionEdit = await env.actions.saveNote("question", q, "無版本覆寫", created.note.id, false, {
    expectedUserId: "user-a",
  });
  assert.equal(noVersionEdit.ok, false);
  assert.equal(noVersionEdit.reason, "conflict");

  // 資料庫仍保有 AI 追加後的最新內容
  const latestQ = (await env.actions.getTargetNotes("question", q, "user-a")).notes[0];
  assert.equal(latestQ.body, "舊版\n\n---\n\n甲回答");

  // 帶入最新 v2 即可成功儲存
  const freshEdit = await env.actions.saveNote("question", q, "合併後內容", created.note.id, false, {
    expectedUserId: "user-a",
    expectedUpdatedAt: latestQ.updated_at,
  });
  assert.equal(freshEdit.ok, true);
  assert(freshEdit.note.updated_at > latestQ.updated_at);

  // 2. 自由筆記：另一處改內容或追加 AI 後，舊版本改標題、科目或正文一律 conflict
  const free1 = await env.actions.saveFreeNote({ title: "原標題", subject: "01_生解" }, "原正文", undefined, {
    expectedUserId: "user-a",
  });
  assert(free1.ok);
  const fv1 = free1.note.updated_at;

  const freeUpdated = await env.actions.saveFreeNote(
    { title: "他機標題", subject: "07_內外" },
    "他機正文",
    free1.note.id,
    { expectedUserId: "user-a", expectedUpdatedAt: fv1 },
  );
  assert(freeUpdated.ok);
  assert(freeUpdated.note.updated_at > fv1);

  // 舊版改標題與正文 → conflict
  const staleFree = await env.actions.saveFreeNote(
    { title: "舊頁標題", subject: "01_生解" },
    "舊頁正文",
    free1.note.id,
    { expectedUserId: "user-a", expectedUpdatedAt: fv1 },
  );
  assert.equal(staleFree.ok, false);
  assert.equal(staleFree.reason, "conflict");

  // 舊版僅改科目（走 updateNoteMeta）→ conflict
  const staleSubject = await env.actions.updateNoteMeta(
    "free",
    free1.note.id,
    { field: "subject", value: "08_產科" },
    { expectedUserId: "user-a", expectedUpdatedAt: fv1 },
  );
  assert.equal(staleSubject.ok, false);
  assert.equal(staleSubject.reason, "conflict");

  // 資料庫仍保留他機最新版本
  const page = await env.actions.getNotePage({ source: "free", subject: "", text: "", page: 1 }, "user-a");
  const savedFree = page.result.rows[0].items[0];
  assert.equal(savedFree.title, "他機標題");
  assert.equal(savedFree.subject, "07_內外");
  assert.equal(savedFree.body, "他機正文");
});

test("15. 刪除後即時復原（restoreNote）：完整救回內容、標題、科目、背景色與置頂，並擋跨帳號與無效背景色", async () => {
  const env = createEnv({ user: { id: "user-a" }, config: CONFIG_ALL_OPEN, dev: false });
  const created = await env.actions.saveFreeNote(
    { title: "心衰竭藥物整理", subject: "07_內外" },
    "| 藥物 | 機轉 |\n|---|---|\n| Digoxin | 正性肌力 |",
    undefined,
    { expectedUserId: "user-a" },
  );
  assert(created.ok);
  const pinned = await env.actions.updateNoteMeta("free", created.note.id, { field: "pinned", value: true }, { expectedUserId: "user-a" });
  assert(pinned.ok);
  const bg = await env.actions.updateNoteMeta("free", created.note.id, { field: "bg_color", value: "mint" }, { expectedUserId: "user-a" });
  assert(bg.ok);

  const deleted = await env.actions.deleteNote("free", created.note.id, "user-a");
  assert(deleted.ok);
  assert.equal(deleted.usage.count, 0);

  // 跨帳號復原必須被擋
  env.session.user = { id: "user-b" };
  const cross = await env.actions.restoreNote(
    {
      target_type: "free",
      target_id: "",
      body: created.note.body,
      title: "心衰竭藥物整理",
      subject: "07_內外",
      pinned: 1,
      bg_color: "mint",
      ai_generated: 0,
    },
    "user-a",
  );
  assert.deepEqual(cross, { ok: false, reason: "account_changed" });

  // 回到原帳號，無效背景色被拒，正常還原完整保留全部欄位
  env.session.user = { id: "user-a" };
  const badBg = await env.actions.restoreNote(
    {
      target_type: "free",
      target_id: "",
      body: created.note.body,
      title: "心衰竭藥物整理",
      subject: "07_內外",
      pinned: 1,
      bg_color: "invalid",
      ai_generated: 0,
    },
    "user-a",
  );
  assert.deepEqual(badBg, { ok: false, reason: "bad_target" });

  const restored = await env.actions.restoreNote(
    {
      target_type: "free",
      target_id: "",
      body: created.note.body,
      title: "心衰竭藥物整理",
      subject: "07_內外",
      pinned: 1,
      bg_color: "mint",
      ai_generated: 0,
    },
    "user-a",
  );
  assert(restored.ok);
  assert.equal(restored.note.title, "心衰竭藥物整理");
  assert.equal(restored.note.subject, "07_內外");
  assert.equal(restored.note.body, created.note.body);
  assert.equal(restored.note.pinned, 1);
  assert.equal(restored.note.bg_color, "mint");
  assert.equal(restored.usage.count, 1);
});

for (const [type, target, canonical, href, label] of [
  ["kb", slug + "#history", slug + "#history", "/learn/" + slug + "#history", "來源段落"],
  ["table", pdf, pair, "/tables/" + pdf, "來源表格"],
  ["table", pure, pure, "/tables/knowledge/" + pure, "來源表格"],
]) {
  test("U2-c1 來源權限、跨帳號、追加和自由筆記 " + target, async () => {
    const env = createEnv({ dev: false, config: { ...CONFIG_ALL_OPEN, ai: false } });
    const actions = env.actions;
    const save = (uid = "a") => actions.saveNote(type, target, "回答", undefined, true, { expectedUserId: uid });
    const append = (id, uid = "a") => actions.appendAnswerToNote(type, target, id, "補充", uid);
    const transfer = (dest, uid = "a") => actions.transferAnswerToFree(type, target, "問答", dest, uid);
    const dest = { title: "重點" };
    assert.deepEqual(await save(), denied);
    assert.deepEqual(await actions.restoreNote({ target_type: type, target_id: target, body: "x", ai_generated: 1 }, "a"), denied);
    assert.deepEqual(await append("x"), denied);
    assert.deepEqual(await transfer(dest), denied);
    assert.deepEqual(await actions.getFreeChoices(type, "a"), denied);
    assert.equal(env.queries.length, 0);
    env.session.dev = true;
    assert.deepEqual(await save("b"), accountChanged);
    assert.deepEqual(await transfer(dest, "b"), accountChanged);
    const created = await save();
    assert.equal(created.note.target_id, canonical);
    assert.equal(created.note.ai_generated, 1);
    const original = await actions.saveNote(type, target, "原文", undefined, false, { expectedUserId: "a" });
    assert.deepEqual(await append(original.note.id, "b"), accountChanged);
    const added = await append(original.note.id);
    assert.equal(added.note.ai_generated, 1);
    assert.equal(added.note.body, "原文\n\n---\n\n補充");
    const free = await transfer(dest);
    assert.equal(free.note.target_type, "free");
    assert.equal(free.note.subject, created.note.subject);
    assert.equal(free.note.ai_generated, 1);
    assert.ok(free.note.body.endsWith("https://quiz.rnhighpass.com" + href));
    assert.equal((await transfer({ id: free.note.id })).note.ai_generated, 1);
    assert.equal((await actions.getFreeChoices(type, "a")).choices.length, 1);
    assert.ok((await actions.downloadNotes("a")).markdown.includes("[" + label + "](https://quiz.rnhighpass.com" + href + ")"));
    env.session.user = { id: "b" };
    assert.equal((await transfer({ id: free.note.id }, "b")).reason, "missing");
    assert.equal((await append(original.note.id, "b")).reason, "missing");
  });
}

test("U2-c1 不允許整篇追加、轉存或偽造來源", async () => {
  const { actions } = createEnv();
  assert.deepEqual(await actions.appendAnswerToNote("kb", slug, "id", "回答", "a"), denied);
  for (const type of ["kb", "free", "highlight", "toString", false]) {
    assert.deepEqual(await actions.transferAnswerToFree(type, slug, "回答", { title: "x" }, "a"), denied);
  }
});

test("94b 整章筆記沿用 kb 與章收藏鍵，驗章號、科目和帳號隔離", async () => {
  const env = createEnv({ dev: false });
  const { saveNote, getTargetNotes } = env.actions;
  const target = "chapter-390";
  const saved = await saveNote("kb", target, "整章", undefined, false, { expectedUserId: "a" });
  assert.equal(saved.ok, true);
  assert.equal(saved.note.target_id, target);
  assert.equal(saved.note.subject, "05_基護");
  assert.equal((await getTargetNotes("kb", target, "a")).notes.length, 1);
  for (const bad of ["chapter-0", "chapter-999999", "chapter-390#abc"]) {
    assert.equal((await saveNote("kb", bad, "無效", undefined, false, { expectedUserId: "a" })).ok, false);
  }
  env.session.user = { id: "b" };
  assert.equal((await getTargetNotes("kb", target, "b")).notes.length, 0);
  assert.deepEqual(await getTargetNotes("kb", target, "a"), accountChanged);
  env.sql.close();
});

test("105a 公開大節、單引用、多引用、整章與原篇分開保存，收藏本匯出定位到原節", async () => {
  const env = createEnv({ dev: false });
  const { saveNote, getTargetNotes, downloadNotes, getChapterKbNoteTargets } = env.actions;
  const targets = ["chapter-385", "chapter-385#t-5987", "chapter-385#t-7245", "chapter-385#t-7247",
    "nursing-concepts-health#scope", "nursing-concepts-health#stress"];
  for (const target of targets) {
    const result = await saveNote("kb", target, "測試 " + target, undefined, false, { expectedUserId: "a" });
    assert.equal(result.ok, true, target);
    assert.equal(result.note.target_id, target);
  }
  const { targets: counts } = await getChapterKbNoteTargets("a");
  for (const target of targets) {
    assert.equal(counts.find(t => t.target_id === target)?.cnt, 1);
    const { notes } = await getTargetNotes("kb", target, "a");
    assert.deepEqual(notes.map(n => n.body), ["測試 " + target]);
  }
  const { markdown } = await downloadNotes("a");
  assert.match(markdown, /護理的範圍及工作模式.*chapters\/385#cr-385-section-t-5987/);
  assert.match(markdown, /護理的範圍.*chapters\/385#cr-385-section-t-7247/);
  assert.match(markdown, /learn\/nursing-concepts-health#scope/);
  for (const bad of ["chapter-390#t-5987", "chapter-441#t-5987", "chapter-385#t-7247#x", "chapter-385#missing"]) {
    assert.equal((await saveNote("kb", bad, "錯誤", undefined, false, { expectedUserId: "a" })).ok, false);
  }
  assert.equal((await saveNote("kb", targets[1], "AI", undefined, true, { expectedUserId: "a" })).ok, false);
  env.session.user = { id: "b" };
  assert.equal((await getTargetNotes("kb", targets[1], "b")).notes.length, 0);
  env.sql.close();
});
