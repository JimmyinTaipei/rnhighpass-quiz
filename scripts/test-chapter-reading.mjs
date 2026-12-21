import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { computeBuildId } from "./build-id.mjs";
import { build } from "./build-chapter-reading.mjs";
import { compile, catalogue } from "./lib/chapter-sources.mjs";
import { readFileSync, existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { checkChapterReading } from "./check-chapter-reading.mjs";

const entry = { version: 1, revision: "test-1" };
const list = { schemaVersion: 1, chapters: { 1: entry } };
const empty = { schemaVersion: 1, chapters: {} };
const manifest = { chapterId: 1, status: "approved", ...entry };
const draft = {
  schemaVersion: 1, subject: "test", ...manifest,
  reviewedBy: "tester", reviewedAt: "2026-12-20", sourceDigest: "fixture",
  sections: [{
    key: "one", parent: null, order: 1, natural_key: "sample", title: "sample",
    coverage: "primary", practiceIds: [], extensions: [],
    items: [{ readingItemId: "item", source: "sample#one", includeChildren: true,
      prerequisites: [], sharedAt: null }],
  }],
};

function run(approved = list, file = draft, artifact = manifest, scenario, fixture = draft) {
  const root = mkdtempSync(join(tmpdir(), "chapter-reading-"));
  function write(path, data) {
    if (data === null) return;
    const target = join(root, path);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, typeof data === "string" ? data : JSON.stringify(data));
  }
  try {
    const chapter = { id: 1, subject_id: "test", full_title: "sample" };
    const topics = [{ id: 12, chapter_id: 1, parent_topic_id: null, natural_key: "sample" }];
    const meta = { chapters: [chapter], topics };
    const bank = { chapter_id: 1, topics, questions: [{ id: "115-1_FA_001", topic_id: 12, stem: "test" }], cross_questions: [] };
    const article = { slug: "sample", title: "sample", sections: [
      { id: "one", title: "one", content: { type: "root", children: [] }, children: [
        { id: "child", title: "child", children: [], content: { type: "root", children: [{ type: "text", value: "正文" }] } },
      ] },
    ] };
    write("public/content-data/meta.json", meta);
    write("public/content-data/chapters/1.json", bank);
    write("src/data/knowledge/chapter-outline.json", { chapters: [
      { fullTitle: "sample", subjectId: "test", count: 1, topics: [{ title: "sample", children: [] }] },
    ] });
    write("src/data/cross-placement.json", {});
    write("public/knowledge-data/table-index.json", {});
    write("public/knowledge-data/articles/sample.json", article);
    write("public/content-data/tables.json", { tables: [] });
    write("src/data/table-pairs.json", {});
    write("content/chapter-reading/approved.json", approved);
    write("content/chapter-reading/preview.json", empty);
    const folder = join(root, "content/chapter-reading/test");
    const out = compile({ ...fixture, status: "draft" }, chapter, folder, catalogue(root, meta));
    const signed = { ...file, sourceDigest: file?.sourceDigest === "fixture" ? out.manifest.sourceDigest : file?.sourceDigest };
    write("content/chapter-reading/test/1.json", file && signed);
    write("public/chapter-reading/1/test-1/manifest.json", artifact && { ...out.manifest, ...artifact });
    if (artifact) write("public/chapter-reading/1/test-1/one.json", out.chunks.one);
    if (scenario) return scenario({ root, write, bank, article, signed });
    return checkChapterReading(root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

test("空清單無稿", () => assert.deepEqual(run(empty, null, null), { count: 0, warnings: [] }));
test("核准且版本一致", () => assert.deepEqual(run(), { count: 1, warnings: [] }));
test("未列入清單的錯稿只警告", () => {
  const result = run(empty, { ...draft, status: "bad" }, null);
  assert.equal(result.count, 0);
  assert.match(result.warnings[0], /status/);
});

function runItems(status, items) {
  const file = { ...draft, status, sections: [{ ...draft.sections[0], items }] };
  const approved = status === "approved";
  return run(approved ? list : empty, file, approved ? manifest : null, undefined, file);
}

const parent = { ...draft.sections[0].items[0], includeChildren: false };
const child = { ...parent, source: "sample#child", readingItemId: "child" };
const emptyBlock = /第 1 章 節 one 來源 sample#one 空區塊，改 includeChildren: true 或逐一列子節/;
test("空區塊在 draft 只警告", () => {
  const { warnings } = runItems("draft", [parent]);
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], emptyBlock);
});
for (const status of ["review", "approved"]) {
  test(`${status} 即使同節另有正文也擋空區塊`, () => {
    assert.throws(() => runItems(status, [parent, child]), emptyBlock);
  });
}
test("逐一列子節或 includeChildren 展開子節皆可通過", () => {
  assert.deepEqual(runItems("review", [child]).warnings, []);
  assert.deepEqual(runItems("review", [{ ...parent, includeChildren: true }]).warnings, []);
});
test("sharedAt 回連不算空區塊", () => {
  const shared = { ...child, readingItemId: "shared", sharedAt: child.readingItemId };
  assert.deepEqual(runItems("approved", [child, shared]), { count: 1, warnings: [] });
});

const withEntry = changes => ({ ...list, chapters: { 1: { ...entry, ...changes } } });
for (const [name, pattern, ...args] of [
  ["重複章鍵", /重複鍵/, '{"schemaVersion":1,"chapters":{"1":{},"1":{}}}'],
  ["跳脫重複章鍵", /重複鍵/, '{"schemaVersion":1,"chapters":{"1":{},"\\u0031":{}}}'],
  ["未知清單版本", /schemaVersion/, { ...list, schemaVersion: 2 }],
  ["不存在的章", /未知欄位/, { ...list, chapters: { 2: entry } }],
  ["版本字串", /version/, withEntry({ version: "1" })],
  ["版本零", /version/, withEntry({ version: 0 })],
  ["revision 型別", /revision/, withEntry({ revision: 1 })],
  ["revision 越界", /revision/, withEntry({ revision: ".." })],
  ["缺稿", /缺稿/, list, null],
  ["缺產物", /manifest.json/, list, draft, null],
  ["偽造清單版本", /不符/, withEntry({ version: 2 })],
  ["偽造產物章號", /章號/, list, draft, { ...manifest, chapterId: 2 }],
  ["產物未核准", /未核准/, list, draft, { ...manifest, status: "review" }],
  ["產物版次不符", /不符/, list, draft, { ...manifest, revision: "other" }],
  ["編排版次不符", /不符/, list, { ...draft, revision: "other" }],
  ["未知狀態", /status/, list, { ...draft, status: "published" }],
  ["草稿", /未核准/, list, { ...draft, status: "draft" }],
  ["待審", /未核准/, list, { ...draft, status: "review" }],
  ["缺審核資訊", /sourceDigest/, list, { ...draft, sourceDigest: undefined }],
  ["越界路徑", /路徑/, list, { ...draft, intro: "1/../other.md" }],
  ["題號混入文字", /practiceIds/, list, { ...draft, sections: [{ ...draft.sections[0], practiceIds: ["test"] }] }],
  ["夾帶全文", /未知欄位/, list, { ...draft, fullText: "test" }],
  ["夾帶題幹", /未知欄位/, list, { ...draft, sections: [{ ...draft.sections[0], stem: "test" }] }],
  ["夾帶答案", /未知欄位/, list, { ...draft, sections: [{ ...draft.sections[0],
    items: [{ ...draft.sections[0].items[0], answer: "test" }] }] }],
]) {
  test(name, () => assert.throws(() => run(...args), pattern));
}

for (const [name, edit, error] of [
  ["遺失零題節", ({ write }) => write("src/data/knowledge/chapter-outline.json", { chapters: [
    { fullTitle: "sample", subjectId: "test", count: 1, topics: [{ title: "other", children: [] }] },
  ] }), /缺節/],
  ["舊錨點失效", ({ article }) => { article.sections[0].id = "gone"; }, /舊錨點/],
  ["表格鍵失效", ({ article }) => article.sections[0].content.children.push({
    type: "element", tagName: "table", properties: { "data-table-id": "gone" }, children: [],
  }), /表格 id/],
  ["同題重複", ({ signed }) => { signed.sections[0].practiceIds = Array(2).fill("115-1_FA_001"); }, /重複/],
  ["主跨重疊", ({ write }) => write("src/data/cross-placement.json", { sample: { sample: ["115-1_FA_001"] } }), /重複題/],
  ["題解異動", ({ bank }) => { bank.questions[0].correct_reason = "changed"; }, /重審/],
  ["注入 HTML", ({ article }) => article.sections[0].content.children.push({ type: "element", tagName: "script" }), /HTML/],
]) {
  test(name, () => run(list, structuredClone(draft), manifest, args => {
    edit(args);
    const { root, write, article, bank, signed } = args;
    write("content/chapter-reading/test/1.json", signed);
    write("public/content-data/chapters/1.json", bank);
    write("public/knowledge-data/articles/sample.json", article);
    assert.throws(() => build(root), error);
  }));
}

test("撤章清除靜態分段，私稿單改更新摘要，撤預覽清除私稿", () => {
  run(list, draft, manifest, ({ root, write, signed, article }) => {
    build(root);
    assert.equal(checkChapterReading(root).count, 1);
    write("content/chapter-reading/approved.json", empty);
    write("content/chapter-reading/preview.json", list);
    write("content/chapter-reading/test/1.json", { ...signed, status: "draft" });
    build(root);
    assert(!existsSync(join(root, "public/chapter-reading/1")));
    const file = join(root, "src/lib/chapter-reading/generated/1/one.json");
    assert(existsSync(file));
    article.sections[0].title = "new";
    write("public/knowledge-data/articles/sample.json", article);
    assert.deepEqual(build(root).changed[1].keys, ["sample#one"]);
    write("content/chapter-reading/preview.json", empty);
    build(root);
    assert(!existsSync(file));
  });
});

test("只改選段，私有索引使 build id 更新", () => {
  run(empty, draft, null, ({ root, write, article, signed }) => {
    const previous = { ...process.env };
    try {
      process.env.NODE_ENV = "production";
      process.env.NEXT_SERVER_ACTIONS_ENCRYPTION_KEY = "local-fixture";
      execFileSync("git", ["init", "-q"], { cwd: root });
      write(".gitignore", "/src/lib/chapter-reading/generated/\n");
      write("content/chapter-reading/preview.json", list);
      write("content/chapter-reading/test/1.json", { ...signed, status: "draft" });
      build(root);
      const first = computeBuildId(root);
      assert(first);
      article.sections[0].content.children.push({ type: "text", value: "update" });
      write("public/knowledge-data/articles/sample.json", article);
      build(root);
      assert.notEqual(computeBuildId(root), first);
    } finally {
      for (const key of ["NODE_ENV", "NEXT_SERVER_ACTIONS_ENCRYPTION_KEY"]) {
        if (previous[key] === undefined) delete process.env[key];
        else process.env[key] = previous[key];
      }
    }
  });
});

test("整科放行：試跑不寫，通過後登記版次與角色日期，重跑拒絕", async () => {
  const { approveChapters } = await import("./approve-chapters.mjs");
  run(empty, { ...draft, status: "review" }, null, ({ root, signed }) => {
    const read = file => JSON.parse(readFileSync(join(root, "content/chapter-reading", file)));
    assert.deepEqual(approveChapters("test", { root, dryRun: true }), ["1"]);
    assert.deepEqual(read("test/1.json"), signed);
    assert.deepEqual(read("approved.json"), empty);
    approveChapters("test", { root });
    const data = read("test/1.json");
    assert.equal(data.status, "approved");
    assert.equal(data.reviewedBy, "章節審核者");
    assert.match(data.reviewedAt, /^\d{4}-\d{2}-\d{2}$/);
    assert.deepEqual(read("approved.json"), list);
    assert.deepEqual(build(root).warnings, []);
    assert.throws(() => approveChapters("test", { root }), /review/);
  });
});

test("末章缺稿、非 review、摘要錯誤或 pending 時，首章與清單不變", async () => {
  const { approveChapters } = await import("./approve-chapters.mjs");
  run(empty, { ...draft, status: "review" }, null, ({ root, write, signed }) => {
    const read = file => JSON.parse(readFileSync(join(root, file)));
    const meta = read("public/content-data/meta.json");
    meta.chapters.push({ ...meta.chapters[0], id: 2 });
    write("public/content-data/meta.json", meta);
    const second = { ...signed, chapterId: 2, revision: "test-2" };
    for (const [data, error] of [[null, /ENOENT/], [{ ...second, status: "draft" }, /review/],
      [second, /摘要/], [{ ...second, sections: [{ ...signed.sections[0], coverage: "pending" }] }, /pending/]]) {
      write("content/chapter-reading/test/2.json", data);
      assert.throws(() => approveChapters("test", { root }), error);
      assert.deepEqual(read("content/chapter-reading/test/1.json"), signed);
      assert.deepEqual(read("content/chapter-reading/approved.json"), empty);
    }
  });
});
