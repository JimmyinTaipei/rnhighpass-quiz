import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { inspectReading, notes, saveDraft, skeleton } from "./chapter-skeleton.mjs";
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

test("補強候選保留引號內的頓號", () => {
  const info = notes(chapter, sheet.replace("待查", "「甲、乙」、丙"), "");
  assert.deepEqual([...info.advice.keys()], ["甲、乙", "丙"]);
});

const element = (tagName, ...children) => ({ type: "element", tagName, children });
const child = { id: "two", children: [], content: element("table",
  element("tr", element("td", { type: "text", value: "機會（Opportunity）" }))) };
const resolve = key => ({ section: key === "a#one" ?
  { children: [child], content: element("p") } : child });
const reading = includeChildren => [
  { key: "top", natural_key: "甲", items: [{ source: "a#one", readingItemId: "A", includeChildren }], practiceIds: [] },
  { key: "sub", parent: "top", natural_key: "甲>無題", items: [], practiceIds: [] }
];

test("精選排除附圖、選項圖示和承前題，子節優先、主跨去重，顯示題解與子樹表列", () => {
  const questions = ["獨立題", "如圖", "[承上題](#1)", "依據前一題", "附檔", "選項", "另一題"]
    .map((stem, i) => ({ id: String(i), stem, key_point: i ? "其他" : "機會分析" }));
  questions[4].images = [{}];
  questions[5].option_b = "如下圖";
  const counts = { main: ["0", "1", "2", "3"], cross: ["4", "5", "6"] };
  const input = { topics, questions, counts: new Map([[1, counts], [2, counts]]) };
  const sections = reading(true);
  assert.deepEqual(inspectReading(sections, input, resolve, true).candidates, [
    { nk: "甲>無題", id: "0", keywords: "機會分析", rows: ["a#two › 機會（Opportunity）"] },
    { nk: "甲>無題", id: "6", keywords: "其他", rows: [] }
  ]);
  assert.deepEqual(sections[1].practiceIds, []);
  sections[0].practiceIds.push("0");
  assert.deepEqual(inspectReading(sections, input, resolve, true).candidates.map(c => c.id), ["6"]);
});

test("重疊提示區分已展開與將展開，忽略純共讀", () => {
  const sections = reading(false);
  const item = { source: "a#two", readingItemId: "B", includeChildren: false };
  sections[1].items.push(item);
  const check = () => inspectReading(sections, bank, resolve).warnings;
  assert.match(check()[0], /A .*includeChildren=false 開啟後子樹將重疊 B a#two/);
  sections[0].items[0].includeChildren = true;
  assert.match(check()[0], /includeChildren=true 子樹重疊/);
  item.sharedAt = "A";
  assert.deepEqual(check(), []);
});
