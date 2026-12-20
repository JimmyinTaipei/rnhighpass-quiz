import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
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

function run(approved = list, file = draft, artifact = manifest) {
  const root = mkdtempSync(join(tmpdir(), "chapter-reading-"));
  function write(path, data) {
    if (data === null) return;
    const target = join(root, path);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, typeof data === "string" ? data : JSON.stringify(data));
  }
  try {
    write("public/content-data/meta.json", {
      chapters: [{ id: 1, subject_id: "test" }], topics: [{ chapter_id: 1, natural_key: "sample" }],
    });
    write("content/chapter-reading/approved.json", approved);
    write("content/chapter-reading/test/1.json", file);
    write("public/chapter-reading/1/test-1/manifest.json", artifact);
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
