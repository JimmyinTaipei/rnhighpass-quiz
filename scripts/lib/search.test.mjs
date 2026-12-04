// 搜尋：本機比對規則(src/lib/local-search/match.ts)與網址規則(src/lib/search.ts)
// 執行：node --test scripts/lib/search.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { test } from "node:test";
import ts from "typescript";

function load(file) {
  const exports = {};
  runInNewContext(ts.transpileModule(readFileSync(new URL(`../../${file}`, import.meta.url), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText, { exports, URLSearchParams });
  return exports;
}
const m = load("src/lib/local-search/match.ts");
const s = load("src/lib/search.ts");

const row = (id, source, sitting, stem, opts = ["", "", "", ""], explain = "") =>
  [id, source, 1, sitting, stem, ...opts, "A", "", "", "", "", explain];

test("NFKC：全半形、大小寫視為相同", () => {
  assert.equal(JSON.stringify(m.queryTerms("ＤＫＡ　胰島素")), JSON.stringify(["dka", "胰島素"]));
  assert.equal(m.norm("（Ａ）"), "(a)");
});

test("多個關鍵字＝同時含有(AND)", () => {
  const doc = m.questionDoc(row("113-1_MS_001", "113-1-內外-1", 5, "胰島素注射後發生低血糖"));
  assert.ok(m.matchQuestion(doc, m.queryTerms("胰島素 低血糖")));
  assert.equal(m.matchQuestion(doc, m.queryTerms("胰島素 高血壓")), null);
});

test("題目排序：題號 → 題幹 → 選項 → 詳解，同一級新梯次在前", () => {
  const terms = m.queryTerms("胰島素");
  const docs = [
    m.questionDoc(row("110-1_MS_003", "110-1-內外-3", 1, "其他", ["", "", "", ""], "考點：胰島素")),
    m.questionDoc(row("110-1_MS_002", "110-1-內外-2", 1, "下列何者", ["", "", "胰島素", ""])),
    m.questionDoc(row("110-1_MS_001", "110-1-內外-1", 1, "胰島素的作用")),
    m.questionDoc(row("115-1_MS_001", "115-1-內外-1", 9, "胰島素的作用")),
  ];
  const hits = docs.map((d) => {
    const h = m.matchQuestion(d, terms);
    return { id: d.row[0], sitting: d.row[3], rank: m.QUESTION_RANK[h.where], where: h.where, option: h.option };
  }).sort(m.compareQuestionHits);
  assert.equal(JSON.stringify(hits.map((h) => h.id)), JSON.stringify(["115-1_MS_001", "110-1_MS_001", "110-1_MS_002", "110-1_MS_003"]));
  assert.equal(hits[2].option, "C");
  assert.equal(hits[3].where, "詳解");
});

test("題號只找那一題(-4 不帶出 -40)，只寫到科目找整卷", () => {
  const four = m.questionDoc(row("113-1_BM_004", "113-1-基醫-4", 1, "a"));
  const forty = m.questionDoc(row("113-1_BM_040", "113-1-基醫-40", 1, "b"));
  assert.equal(m.matchQuestion(four, [], "113-1_BM_004", null).where, "題號");
  assert.equal(m.matchQuestion(forty, [], "113-1_BM_004", null), null);
  assert.ok(m.matchQuestion(forty, [], null, "113-1-基醫-"));
});

test("反白：正規化後的位置對回原文", () => {
  const parts = m.highlightSegments("服用ＤＫＡ藥物", m.queryTerms("dka"));
  assert.equal(JSON.stringify(parts.filter((p) => p.match).map((p) => p.text)), JSON.stringify(["ＤＫＡ"]));
  const mg = m.highlightSegments("劑量5㎎每天", m.queryTerms("每天"));
  assert.equal(JSON.stringify(mg.filter((p) => p.match).map((p) => p.text)), JSON.stringify(["每天"]));
});

test("知識庫：篇名優先，麵包屑不算命中", () => {
  const article = m.knowledgeDoc({ k: "diabetes", t: "糖尿病", s: "DM", c: "disease", d: "endo", b: "" });
  const section = m.knowledgeDoc({ k: "x#y", t: "治療", s: "糖尿病 › 藥物", c: "disease", d: "endo", b: "使用胰島素" });
  assert.equal(m.matchKnowledge(article, ["糖尿病"]).rank, 0);
  assert.equal(m.matchKnowledge(section, ["糖尿病"]), null);
  assert.equal(m.matchKnowledge(section, ["胰島素"]).where, "內文");
});

test("網址：選了科目才帶章節，知識庫類型只在全部科目", () => {
  assert.equal(s.searchHref({ q: "心衰", scope: "questions", subject: "07_內外", chapter: "42", from: "113-1" }), "/search?q=%E5%BF%83%E8%A1%B0&scope=questions&subject=07_%E5%85%A7%E5%A4%96&chapter=42&from=113-1");
  assert.equal(s.searchHref({ q: "", scope: "all", chapter: "42", type: "drug" }), "/search?type=drug");
  assert.equal(s.searchReturnHref("https://evil.example/search"), "/search");
  assert.equal(s.withSearchReturn("/tables/abc", "/search?q=a"), "/tables/abc?returnTo=%2Fsearch%3Fq%3Da");
});
