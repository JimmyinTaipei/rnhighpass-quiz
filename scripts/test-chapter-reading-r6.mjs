// R6 章節頁照知識頁統一與科目頁進度圈可重跑測試（Node 22+：node --test scripts/test-chapter-reading-r6.mjs）
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../", import.meta.url));

registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith("@/") && specifier.endsWith(".json")) {
      return {
        url: new URL("../src/" + specifier.slice(2), import.meta.url).href,
        shortCircuit: true,
        importAttributes: { type: "json" },
      };
    }
    if (specifier.startsWith(".") || specifier.startsWith("@/")) {
      const url = specifier.startsWith("@/")
        ? new URL("../src/" + specifier.slice(2) + ".ts", import.meta.url)
        : new URL(specifier + ".ts", context.parentURL);
      if (existsSync(url)) return { url: url.href, shortCircuit: true };
    }
    return next(specifier, context);
  },
});

const { allGroupPracticeIds, groupPracticeIds } = await import("../src/lib/chapter-reading/types.ts");
const { NOTES_SCOPE_PUBLIC } = await import("../src/lib/notes/config.ts");

function read(rel) {
  return readFileSync(join(ROOT, rel), "utf8");
}

test("第 5 項：groupPracticeIds 依子節輪流精選 0～3 題且去重，allGroupPracticeIds 回傳整大節池", () => {
  const sections = [
    { key: "steps", parent: null, group: "steps", title: "步驟", topicId: 1, id: "s1", main: [], cross: [], practiceIds: [] },
    { key: "a", parent: "steps", group: "steps", title: "評估", topicId: 2, id: "s2", main: [], cross: [], practiceIds: ["q1", "q2"] },
    { key: "b", parent: "steps", group: "steps", title: "診斷", topicId: 3, id: "s3", main: [], cross: [], practiceIds: ["q3", "q1"] },
    { key: "c", parent: "steps", group: "steps", title: "計畫", topicId: 4, id: "s4", main: [], cross: [], practiceIds: ["q4", "q5", "q6"] },
    { key: "d", parent: "steps", group: "steps", title: "執行", topicId: 5, id: "s5", main: [], cross: [], practiceIds: ["q7"] },
    { key: "other", parent: null, group: "other", title: "他節", topicId: 6, id: "s6", main: [], cross: [], practiceIds: ["q9"] },
  ];
  assert.deepEqual(groupPracticeIds(sections, "steps", 3), ["q1", "q3", "q4"]);
  assert.deepEqual(allGroupPracticeIds(sections, "steps"), ["q1", "q2", "q3", "q4", "q5", "q6", "q7"]);
  assert.deepEqual(groupPracticeIds(sections, "other", 3), ["q9"]);
  assert.deepEqual(groupPracticeIds(sections, "empty", 3), []);
});

test("第 1 項：國考章節趨勢直接展開，無 collapsible 模式", () => {
  const trendSrc = read("src/components/reading/ChapterTrendBar.tsx");
  const pageSrc = read("src/app/(site)/chapters/[chapterId]/page.tsx");
  assert.doesNotMatch(trendSrc, /collapsible|<details/);
  assert.doesNotMatch(pageSrc, /ChapterTrendBar[^>]*collapsible/);
});

test("第 2 項：章節頁與知識頁共用工具列元件，螢光維持 highlight=false", () => {
  assert.equal(NOTES_SCOPE_PUBLIC.highlight, false);
  const articleView = read("src/components/learn/ArticleView.tsx");
  const collapsible = read("src/components/learn/CollapsibleSection.tsx");
  const chapterTools = read("src/components/reading/ChapterTools.tsx");
  assert.match(articleView, /KnowledgeHeaderToolbar/);
  assert.match(collapsible, /KnowledgeSectionActions/);
  assert.match(chapterTools, /KnowledgeHeaderToolbar/);
  assert.match(chapterTools, /KnowledgeSectionActions/);
  assert.match(chapterTools, /TableNotesProvider/);
  assert.match(chapterTools, /NoteIcon/);
});

test("第 3、8 項：章節頁目錄與知識頁共用 TocTreeList，加上「一、」「(一)」編號且不顯示題數", () => {
  const tocSrc = read("src/components/learn/ArticleToc.tsx");
  const readerSrc = read("src/components/reading/ChapterReader.tsx");
  assert.match(tocSrc, /export function TocTreeList/);
  assert.match(readerSrc, /TocTreeList/);
  assert.match(readerSrc, /topicNumber\(0,/);
  assert.match(readerSrc, /topicNumber\(1,/);
});

test("第 4 項：章節頁表格直接使用 ScrollableTable，移除「開啟原表」", () => {
  const passageSrc = read("src/components/reading/ChapterPassage.tsx");
  assert.match(passageSrc, /ScrollableTable/);
  assert.doesNotMatch(passageSrc, /開啟原表/);
  assert.doesNotMatch(passageSrc, /function ReadingTable/);
});

test("第 5、6 項：每大節唯一題目框＋嵌入題一律走 QuestionCard（詳解／筆記／留言）", () => {
  const readerSrc = read("src/components/reading/ChapterReader.tsx");
  const practiceSrc = read("src/components/reading/ChapterPractice.tsx");
  assert.match(readerSrc, /本節考題/);
  assert.match(readerSrc, /刷本節考題/);
  assert.match(readerSrc, /題出自其他章/);
  assert.doesNotMatch(readerSrc, /function QuizLinks|另有跨章/);
  assert.match(practiceSrc, /QuestionCard/);
  assert.match(practiceSrc, /ChapterCard/);
  assert.doesNotMatch(practiceSrc, /function TrialExplanation|function Trial\(/);
});

test("第 7 項：看考題左側目錄維持正式版「N 題」，不顯示「N＋M」", () => {
  const treeSrc = read("src/components/reading/TopicTree.tsx");
  assert.match(treeSrc, /\{node\.questionCount\} 題/);
  assert.doesNotMatch(treeSrc, /\+ "＋" \+/);
});

test("第 9 項：科目頁章節卡改用 48px 進度圈、移除「本章 N 題／已答 N 題」、保留延伸連結", () => {
  const gridSrc = read("src/components/subjects/ChapterGrid.tsx");
  const meterSrc = read("src/components/subjects/ProgressMeter.tsx");
  assert.match(gridSrc, /ChapterProgressRing/);
  assert.doesNotMatch(gridSrc, /chapterCardCountText|ChapterAnsweredCount/);
  assert.match(gridSrc, /after:inset-0/);
  assert.match(gridSrc, /z-10/);
  assert.match(meterSrc, /RING_SIZE = 48/);
  assert.match(meterSrc, /stroke-subj-accent/);
  assert.match(meterSrc, /stroke-line/);
  assert.match(meterSrc, /text-caption/);
  assert.match(meterSrc, /已答 \$\{doneFmt\} 題，共 \$\{totalFmt\} 題/);
  assert.match(meterSrc, /本章 \$\{totalFmt\} 題/);
  assert.doesNotMatch(meterSrc, /\.from\(|\.rpc\(/);
});
