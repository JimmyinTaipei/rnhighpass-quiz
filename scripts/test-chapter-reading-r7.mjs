// R7 章節頁與科目頁章節卡可重跑測試（Node 22+：node --test scripts/test-chapter-reading-r7.mjs）
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../", import.meta.url));

function read(rel) {
  return readFileSync(join(ROOT, rel), "utf8");
}

test("第 0 項：伺服器端 Supabase client 與 proxy 優先讀取執行期環境變數，避免本機正式建置覆蓋替身網址", () => {
  const serverSrc = read("src/lib/supabase-server.ts");
  const proxySrc = read("src/proxy.ts");
  assert.match(serverSrc, /runtimeServerEnv\(['"]NEXT_PUBLIC_SUPABASE_URL['"]/);
  assert.match(serverSrc, /runtimeServerEnv\(['"]NEXT_PUBLIC_SUPABASE_ANON_KEY['"]/);
  assert.match(proxySrc, /runtimeServerEnv\(['"]NEXT_PUBLIC_SUPABASE_URL['"]/);
  assert.match(proxySrc, /runtimeServerEnv\(['"]NEXT_PUBLIC_SUPABASE_ANON_KEY['"]/);
});

test("第 1～4 項：科目頁章節卡雙淺色按鈕靠左、64px 進度圈跨整卡高度、考試標記移至按鈕列", () => {
  const gridSrc = read("src/components/subjects/ChapterGrid.tsx");
  const meterSrc = read("src/components/subjects/ProgressMeter.tsx");
  // 第 1 項：左鈕一律 soft（讀本章／看考點皆科目色淺底），右鈕白底（bg-card）＋科目色細框（border-subj-accent）＋科目色字（text-subj-deep）
  assert.match(gridSrc, /variant:\s*"soft"/);
  assert.doesNotMatch(gridSrc, /variant:\s*hasReading\s*\?\s*"soft"\s*:\s*"gray"/);
  assert.match(gridSrc, /border border-subj-accent bg-card/);
  assert.match(gridSrc, /text-subj-deep/);
  assert.doesNotMatch(gridSrc, /variant:\s*"gray"/);
  // 第 2、4 項：按鈕靠左緊鄰、期中／期末標記在按鈕列後面、拿掉章名下方 min-h-6 舊列
  assert.doesNotMatch(gridSrc, /min-h-6/);
  assert.match(gridSrc, /<SchoolPlanChapterBadge chapterId=\{c\.id\} compact \/>/);
  // 第 3 項：64px 進度圈與放大圈內數字
  assert.match(meterSrc, /RING_SIZE = 64/);
  assert.match(meterSrc, /size-16/);
  assert.match(meterSrc, /text-ui font-bold/);
  assert.match(meterSrc, /text-meta leading-none/);
});

test("第 5、6、7 項：大節與子節標題皆用科目色、收合箭頭改灰色、章節頁表頭改科目色且知識頁維持藍色", () => {
  const readerSrc = read("src/components/reading/ChapterReader.tsx");
  const passageSrc = read("src/components/reading/ChapterPassage.tsx");
  const cssSrc = read("src/app/globals.css");
  // 第 5 項：h2 與 h3 標題文字皆用 text-subj-deep
  assert.match(readerSrc, /<h2[^>]*text-subj-deep/);
  assert.match(readerSrc, /<h3[^>]*text-subj-deep/);
  assert.doesNotMatch(readerSrc, /<h3[^>]*text-strong/);
  // 第 6 項：展開／收合箭頭與知識頁同為 text-muted
  const chevronBlock = passageSrc.slice(passageSrc.indexOf("<ChevronRight"), passageSrc.indexOf("/>", passageSrc.indexOf("<ChevronRight")) + 2);
  assert.match(chevronBlock, /text-muted/);
  assert.doesNotMatch(chevronBlock, /text-subj-deep/);
  // 第 7 項：globals.css 維持知識頁 .kb-table-wrap th 為 var(--color-deep)，僅章節頁覆寫為 var(--subj-deep)
  assert.match(readerSrc, /data-chapter-reading=""/);
  assert.match(cssSrc, /\.kb-table-wrap th\s*\{[^}]*color:\s*var\(--color-deep\)/);
  assert.match(cssSrc, /\[data-chapter-reading\] \.kb-table-wrap th\s*\{\s*color:\s*var\(--subj-deep\);\s*\}/);
});

test("第 8 項：移除右上「看考題」按鈕，改在「重點摘要」上方放「本章考題 N 題」框＋看考題鈕", () => {
  const readerSrc = read("src/components/reading/ChapterReader.tsx");
  const examBoxIdx = readerSrc.indexOf('data-chapter-exam-box=""');
  const introIdx = readerSrc.indexOf('id="cr-intro"');
  assert.ok(examBoxIdx > 0, "缺少本章考題框");
  assert.ok(introIdx > examBoxIdx, "本章考題框必須位於重點摘要上方");
  assert.match(readerSrc, /本章考題/);
  // 右上角 header 操作列只留「考點總覽」，不再出現第二顆「看考題」
  const headerTopEnd = readerSrc.indexOf("</ChapterHeading>");
  assert.ok(headerTopEnd > 0);
  const headerTop = readerSrc.slice(0, headerTopEnd);
  assert.doesNotMatch(headerTop, /\?view=quiz/);
});

test("第 9 項：含跨章收錄移到範圍選擇右邊同一行，讀本章與看考題的範圍選單皆降高至 h-8", () => {
  const pageSrc = read("src/app/(site)/chapters/[chapterId]/page.tsx");
  const barSrc = read("src/components/reading/SittingFilterBar.tsx");
  const actionsSrc = read("src/components/reading/ChapterActions.tsx");
  assert.match(pageSrc, /inlineTrailing=\{<CrossChapterToggle \/>\}/);
  assert.match(barSrc, /\[&_select\]:h-8 \[&_select\]:min-h-8/);
  assert.doesNotMatch(barSrc, /max-md:\[&_select\]:h-8/);
  assert.match(actionsSrc, /CrossChapterToggle[\s\S]*?min-h-8/);
});

test("第 10 項：讀本章（含 DEV 預覽）左側目錄比照考題頁提供搜尋與切章下拉，預覽維持 DATA-2 不寫儲存區", () => {
  const sidebarSrc = read("src/components/reading/ReadingSidebar.tsx");
  const pickerSrc = read("src/components/reading/ChapterPicker.tsx");
  assert.doesNotMatch(sidebarSrc, /const picker = paused \?/);
  assert.match(sidebarSrc, /<ChapterPicker[\s\S]*?preview=\{paused\}/);
  assert.match(pickerSrc, /if \(preview\) return;/);
  assert.match(pickerSrc, /if \(preview\)/);
});
