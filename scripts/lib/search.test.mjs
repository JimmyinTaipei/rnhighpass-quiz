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

test("考古題欄位過濾：題幹／選項／詳解獨立與組合比對", () => {
  const doc = m.questionDoc(
    row(
      "114-1_MS_010",
      "114-1-內外-10",
      8,
      "糖尿病病人出現酮酸中毒",
      ["口服降血糖藥", "胰島素注射", "類固醇", "利尿劑"],
      "詳解重點：靜脈輸液與電解質校正",
    ),
  );

  // 僅搜題幹
  assert.equal(m.matchQuestion(doc, m.queryTerms("酮酸中毒"), null, null, ["stem"])?.where, "題幹");
  assert.equal(m.matchQuestion(doc, m.queryTerms("胰島素"), null, null, ["stem"]), null);
  assert.equal(m.matchQuestion(doc, m.queryTerms("電解質"), null, null, ["stem"]), null);

  // 僅搜選項
  assert.equal(m.matchQuestion(doc, m.queryTerms("酮酸中毒"), null, null, ["options"]), null);
  const optHit = m.matchQuestion(doc, m.queryTerms("胰島素"), null, null, ["options"]);
  assert.equal(optHit?.where, "選項");
  assert.equal(optHit?.option, "B");
  assert.equal(m.matchQuestion(doc, m.queryTerms("電解質"), null, null, ["options"]), null);

  // 僅搜詳解
  assert.equal(m.matchQuestion(doc, m.queryTerms("酮酸中毒"), null, null, ["explain"]), null);
  assert.equal(m.matchQuestion(doc, m.queryTerms("胰島素"), null, null, ["explain"]), null);
  assert.equal(m.matchQuestion(doc, m.queryTerms("電解質"), null, null, ["explain"])?.where, "詳解");

  // 跨欄位組合（題幹＋選項）
  assert.equal(m.matchQuestion(doc, m.queryTerms("酮酸中毒 胰島素"), null, null, ["stem", "options"])?.where, "選項");
  assert.equal(m.matchQuestion(doc, m.queryTerms("酮酸中毒 胰島素"), null, null, ["stem"]), null);

  // 空欄位不命中文字，但題號精準查詢仍有效
  assert.equal(m.matchQuestion(doc, m.queryTerms("酮酸中毒"), null, null, []), null);
  assert.equal(m.matchQuestion(doc, [], "114-1_MS_010", null, [])?.where, "題號");
});

test("知識庫欄位過濾：篇名／別名／內文獨立比對", () => {
  const article = m.knowledgeDoc({
    k: "diabetes",
    t: "糖尿病",
    s: "DM / Diabetes Mellitus",
    c: "disease",
    d: "endo",
    b: "胰島素分泌不足造成高血糖",
  });
  const section = m.knowledgeDoc({
    k: "diabetes#tx",
    t: "藥物治療",
    s: "糖尿病 › 治療",
    c: "disease",
    d: "endo",
    b: "第一型需注射胰島素",
  });

  // 僅搜篇名（文章篇名與段落標題）
  assert.equal(m.matchKnowledge(article, m.queryTerms("糖尿病"), ["title"])?.where, "篇名");
  assert.equal(m.matchKnowledge(article, m.queryTerms("dm"), ["title"]), null);
  assert.equal(m.matchKnowledge(article, m.queryTerms("高血糖"), ["title"]), null);
  assert.equal(m.matchKnowledge(section, m.queryTerms("藥物治療"), ["title"])?.where, "標題");
  assert.equal(m.matchKnowledge(section, m.queryTerms("胰島素"), ["title"]), null);

  // 僅搜別名
  assert.equal(m.matchKnowledge(article, m.queryTerms("dm"), ["alias"])?.where, "別名");
  assert.equal(m.matchKnowledge(article, m.queryTerms("糖尿病"), ["alias"]), null);
  assert.equal(m.matchKnowledge(article, m.queryTerms("高血糖"), ["alias"]), null);
  assert.equal(m.matchKnowledge(section, m.queryTerms("藥物治療"), ["alias"]), null);

  // 僅搜內文
  assert.equal(m.matchKnowledge(article, m.queryTerms("高血糖"), ["body"])?.where, "內文");
  assert.equal(m.matchKnowledge(article, m.queryTerms("糖尿病"), ["body"]), null);
  assert.equal(m.matchKnowledge(article, m.queryTerms("dm"), ["body"]), null);
  assert.equal(m.matchKnowledge(section, m.queryTerms("胰島素"), ["body"])?.where, "內文");
  assert.equal(m.matchKnowledge(section, m.queryTerms("藥物治療"), ["body"]), null);
});

test("網址：細選欄位全選省略、子集正規化序列化與解析", () => {
  assert.equal(
    s.searchHref({ q: "胰島素", scope: "all", qf: ["stem", "options", "explain"], kf: ["title", "alias", "body"] }),
    "/search?q=%E8%83%B0%E5%B3%B6%E7%B4%A0",
  );
  assert.equal(
    s.searchHref({ q: "胰島素", scope: "all", qf: ["explain", "stem"], kf: ["body"] }),
    "/search?q=%E8%83%B0%E5%B3%B6%E7%B4%A0&qf=stem%2Cexplain&kf=body",
  );
  // 選了科目不帶 kf
  assert.equal(
    s.searchHref({ q: "胰島素", scope: "all", subject: "07_內外", qf: ["options"], kf: ["alias"] }),
    "/search?q=%E8%83%B0%E5%B3%B6%E7%B4%A0&subject=07_%E5%85%A7%E5%A4%96&qf=options",
  );
  assert.equal(JSON.stringify(s.parseQuestionFields("explain,stem,bad")), JSON.stringify(["stem", "explain"]));
  assert.equal(JSON.stringify(s.parseQuestionFields("invalid")), JSON.stringify(["stem", "options", "explain"]));
  assert.equal(JSON.stringify(s.parseKnowledgeFields("body,alias")), JSON.stringify(["alias", "body"]));
  assert.equal(JSON.stringify(s.parseKnowledgeFields("")), JSON.stringify(["title", "alias", "body"]));
});

test("18c #15：搜尋關鍵字共用 100 Unicode 字元上限，超長截斷並寫進分享網址不爆長度", () => {
  assert.equal(s.SEARCH_QUERY_MAX_CHARS, 100);
  const exact100Emoji = "🙏".repeat(100);
  assert.equal(exact100Emoji.length, 200); // UTF-16 code units = 200, Unicode chars = 100
  const ok = s.clampSearchQuery(exact100Emoji);
  assert.equal(ok.truncated, false);
  assert.equal([...ok.value].length, 100);

  const overEmoji = "🙏".repeat(105);
  const clampedEmoji = s.clampSearchQuery(overEmoji);
  assert.equal(clampedEmoji.truncated, true);
  assert.equal([...clampedEmoji.value].length, 100);
  assert.equal(clampedEmoji.value, exact100Emoji);

  const longChinese = "心衰竭".repeat(1000); // 3,000 字
  const clampedZh = s.clampSearchQuery(longChinese);
  assert.equal(clampedZh.truncated, true);
  assert.equal([...clampedZh.value].length, 100);

  const href = s.searchHref({ q: longChinese, scope: "all" });
  const parsed = new URLSearchParams(href.split("?")[1]);
  assert.equal([...(parsed.get("q") ?? "")].length, 100);
});
