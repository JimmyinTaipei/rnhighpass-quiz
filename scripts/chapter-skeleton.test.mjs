import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { notes, saveDraft, skeleton } from "./chapter-skeleton.mjs";
import { collect, project } from "./check-chapter-reading.mjs";

const chapter = { id: 123, subject_id: "06_行政", full_title: "行政-Ch02測試", chapter_no: "Ch02" };
const topics = ["甲", "甲>無題", "甲>待查", "乙", "綜合題型", "綜合題型>綜合題型"]
  .map((natural_key, i) => ({ id: i + 1, order_index: i, natural_key,
    heading_text: natural_key.split(">").at(-1), parent_topic_id: [null,1,1,null,null,5][i] }));
const bank = { topics, counts: new Map(topics.map(t => [t.id,
  { main: t.id === 3 ? ["a"] : [], cross: t.id === 3 ? ["b"] : [] }])) };
const index = {
  articles: { a: { slug: "a", chapters: ["行政-Ch02測試 > 甲"] } },
  sections: { "a#one": { slug: "a", id: "one", title: "無題", path: [] },
    "a#two": { slug: "a", id: "two", title: "參考", path: [] } }
};
const sheet = `### 行政 Ch02 測試　1＋1 題
補強候選　待查
| 2　乙 | 0＋0 | [段](https://example.org/learn/a#one) |
| 1　甲 | 1＋1 | [段](https://example.org/learn/a#two) |`;
const analysis = `<a id="ch123"></a>
| 待查 | 補 | [段][a#two] | 需查證 |`;

test("照單重排、共讀、保留零題和綜合父子、列出主跨與查補位置", () => {
  const { data, gaps } = skeleton(chapter, bank, index, {}, notes(chapter, sheet, analysis));
  assert.deepEqual(data.sections.map(s => s.coverage),
    ["primary", "primary", "shared", "pending", "practice-only", "practice-only"]);
  assert.equal(data.sections[0].title, "乙");
  assert.equal(data.sections[2].parent, data.sections[1].key);
  assert.equal(data.sections[2].items[0].sharedAt, data.sections[0].items[0].readingItemId);
  assert.deepEqual(gaps, [{ nk: "甲>待查", count: "1＋1", target: "a#two", note: "需查證" }]);
  assert.throws(() => skeleton(chapter, bank, index, {}, notes(chapter, sheet.replace("a#one", "a#old"), "")), /錨點/);
});

test("無審閱單時由 frontmatter 限定同名段與題號交集，無關頁不直接選入", () => {
  const slots = new Map([["a", new Set(["a#two"])]]);
  const make = i => skeleton(chapter, bank, i, {}, notes(chapter, "", ""), slots).data.sections;
  assert.equal(make(index)[1].items[0].source, "a#one");
  assert.equal(make(index)[2].items[0].source, "a#two");
  assert.equal(make({ ...index, articles: {} })[2].coverage, "pending");
});

test("重跑不覆蓋人工稿，也不放第二份 JSON 進編譯目錄", t => {
  const dir = mkdtempSync(join(tmpdir(), "chapter-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const draft = { chapterId: 123, sections: [], revision: "hand" };
  saveDraft(dir, draft);
  saveDraft(dir, { ...draft, revision: "auto" });
  assert.deepEqual(JSON.parse(readFileSync(join(dir, "123.json"))), draft);
});

test("行政全科實編譯，404 內容、共讀與題數核帳", () => {
  const { artifacts, warnings } = collect(project);
  assert.deepEqual(warnings, []);
  for (let id = 403; id <= 410; id++) assert(artifacts.has(String(id)));
  const { manifest: m, chunks } = artifacts.get("404");
  assert.equal(m.sections.length, 16);
  assert.equal(m.sections.filter(s => !s.parent).reduce((n,s) => n+s.main.length+s.cross.length,0), 73);
  assert.equal(m.intro.length, 5);
  assert.equal(new Set(m.sections.flatMap(s => s.practiceIds)).size, 14);
  assert(m.anchors["clinical-ladder-training#career"]);
  assert(m.anchors["objectives-time-management#meeting"]);
  const blocks = Object.values(chunks).flatMap(c => c.rows.flatMap(r => r.blocks));
  assert.equal(blocks.filter(b => b.back?.includes("--row-")).length, 2);
});
