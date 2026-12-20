// R4 科目頁章節卡、學校範圍與續讀可重跑測試（Node 22+：node --test scripts/test-chapter-reading-r4.mjs）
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

const { allSittingsRange, schoolChapterReadingHref } = await import("../src/lib/plans.ts");
const {
  chapterHref,
  clearReadingPositions,
  mergeReadingStores,
  savedSectionForItem,
  schoolSequence,
  schoolSequenceKey,
  startSchoolSequence,
  subscribeSchoolSequence,
  writeChapterPosition,
} = await import("../src/lib/reading-position.ts");
const { clearLocalActivityOnLogout, clearTabActivityOnAccountChange } = await import(
  "../src/lib/logout-cleanup.ts"
);
const { answeredCountText, chapterCardCountText } = await import("../src/lib/question-sets.ts");

function makeMemoryStorage() {
  const map = new Map();
  return {
    map,
    get length() {
      return map.size;
    },
    key(i) {
      return [...map.keys()][i] ?? null;
    },
    getItem(k) {
      return map.has(k) ? map.get(k) : null;
    },
    setItem(k, v) {
      map.set(k, String(v));
    },
    removeItem(k) {
      map.delete(k);
    },
  };
}

function makeThrowingStorage() {
  return {
    get length() {
      throw new Error("storage blocked");
    },
    key() {
      throw new Error("storage blocked");
    },
    getItem() {
      throw new Error("storage blocked");
    },
    setItem() {
      throw new Error("storage blocked");
    },
    removeItem() {
      throw new Error("storage blocked");
    },
  };
}

test("題數與已答數共用 question-sets.ts 格式", () => {
  assert.equal(chapterCardCountText(62), "本章 62 題");
  assert.equal(chapterCardCountText(1290), "本章 1,290 題");
  assert.equal(answeredCountText(8), "已答 8 題");
});

test("LOC-5：schoolChapterReadingHref 區分跟隨全域、指定範圍與明選全部", () => {
  assert.equal(
    schoolChapterReadingHref(390, { from: null, to: null }),
    "/chapters/390?view=map",
  );
  assert.equal(
    schoolChapterReadingHref(390, { from: "110-1", to: "115-2" }),
    "/chapters/390?view=map&from=110-1&to=115-2",
  );
  const full = allSittingsRange(["105-1", "110-1", "115-3"]);
  assert.equal(
    schoolChapterReadingHref(390, { from: full.from, to: full.to }),
    "/chapters/390?view=map&from=105-1&to=115-3",
  );
  assert.equal(
    schoolChapterReadingHref(390, { from: null, to: null }, {
      explicitAll: true,
      sittings: ["105-1", "115-3"],
    }),
    "/chapters/390?view=map&from=105-1&to=115-3",
  );
});

test("LOC-5：學校考試 04→06→09、末章回考試、兩場考試與科目分頁互不搶下一章、目標刪除失效", () => {
  const allSubjectChapters = [388, 389, 390, 391, 392, 393]; // 04, 05, 06, 07, 08, 09
  const plans = [
    { id: "exam-mid", subjectId: "05_基護", chapterIds: [388, 390, 393] }, // 04, 06, 09
    { id: "exam-quiz", subjectId: "05_基護", chapterIds: [390, 391] }, // 06, 07
  ];

  // 分頁 A：期中考（04, 06, 09）→ 06 後到 09，09 後回考試（next=undefined, plan=exam-mid）
  const rawMid = JSON.stringify({ uid: "u1", planId: "exam-mid" });
  const step06 = schoolSequence(rawMid, "u1", plans, "05_基護", allSubjectChapters, 390);
  assert.equal(step06.invalid, false);
  assert.equal(step06.plan?.id, "exam-mid");
  assert.equal(step06.next, 393);

  const step09 = schoolSequence(rawMid, "u1", plans, "05_基護", allSubjectChapters, 393);
  assert.equal(step09.invalid, false);
  assert.equal(step09.plan?.id, "exam-mid");
  assert.equal(step09.next, undefined);

  // 分頁 B：小考（06, 07）→ 同章 06 後到 07
  const rawQuiz = JSON.stringify({ uid: "u1", planId: "exam-quiz" });
  const quizStep06 = schoolSequence(rawQuiz, "u1", plans, "05_基護", allSubjectChapters, 390);
  assert.equal(quizStep06.plan?.id, "exam-quiz");
  assert.equal(quizStep06.next, 391);

  // 分頁 C：科目入口（無上下文）→ 06 後走一般連讀到 07
  const normalStep06 = schoolSequence(null, "u1", plans, "05_基護", allSubjectChapters, 390);
  assert.equal(normalStep06.invalid, false);
  assert.equal(normalStep06.plan, undefined);
  assert.equal(normalStep06.next, 391);

  // 換帳號（u2 讀 u1 的分頁狀態）→ 忽略前帳號考試上下文，退回一般連讀
  const otherUser = schoolSequence(rawMid, "u2", plans, "05_基護", allSubjectChapters, 390);
  assert.equal(otherUser.invalid, false);
  assert.equal(otherUser.plan, undefined);
  assert.equal(otherUser.next, 391);

  // 目標被刪除 → invalid=true
  const deleted = schoolSequence(rawMid, "u1", [plans[1]], "05_基護", allSubjectChapters, 390);
  assert.equal(deleted.invalid, true);
  assert.equal(deleted.plan, undefined);

  // 損壞資料與未知章節 id（不可回捲到 order[0]）
  const corrupted = schoolSequence("{bad", "u1", plans, "05_基護", allSubjectChapters, 390);
  assert.equal(corrupted.invalid, false);
  assert.equal(corrupted.next, 391);
  const missingChapter = schoolSequence(null, "u1", plans, "05_基護", allSubjectChapters, 999);
  assert.equal(missingChapter.next, undefined);
});

test("LOC-6：續讀分帳號與範圍、上限 20、合併舊紀錄、網址不含私有資訊、裝置拒存不崩潰與登出清理", () => {
  const ls = makeMemoryStorage();
  const ss = makeMemoryStorage();
  globalThis.localStorage = ls;
  globalThis.sessionStorage = ss;
  globalThis.window = Object.assign(new EventTarget(), {
    localStorage: ls,
    sessionStorage: ss,
  });

  // 寫入 25 個不同範圍，只保留最新 20 筆
  for (let i = 0; i < 25; i++) {
    writeChapterPosition("u1", {
      subjectId: "05_基護",
      chapterId: 390,
      sectionKey: `sec-${i}`,
      readingItemId: `cr-390-item-${i}`,
      version: 1,
      query: `from=10${i % 5}-1`,
      label: "基護 Ch06 護理過程",
    });
  }
  const savedU1 = JSON.parse(ls.getItem("reading:chapter:v1:u1"));
  assert.equal(savedU1.length, 5); // 5 distinct query scopes for same subject

  for (let i = 0; i < 25; i++) {
    writeChapterPosition("u1", {
      subjectId: `sub-${i}`,
      chapterId: 390 + i,
      sectionKey: "steps",
      readingItemId: `cr-${390 + i}-main`,
      version: 1,
      query: "",
      label: `科${i} Ch01`,
    });
  }
  assert.equal(JSON.parse(ls.getItem("reading:chapter:v1:u1")).length, 20);

  // 帳號隔離：u2 與 guest 不會看到 u1 的紀錄
  writeChapterPosition("guest", {
    subjectId: "05_基護",
    chapterId: 390,
    sectionKey: "concepts",
    readingItemId: "cr-390-concepts-main",
    version: 1,
    query: "from=110-1&to=115-2&planId=secret-plan",
    label: "基護 Ch06 護理過程",
  });
  assert.equal(savedSectionForItem("guest", 390, "cr-390-concepts-main"), "concepts");
  assert.equal(savedSectionForItem("u2", 390, "cr-390-concepts-main"), undefined);

  // chapterHref 只保留公開查詢（from/to/xchap），絕不輸出私有 planId
  const guestRow = JSON.parse(ls.getItem("reading:chapter:v1:guest"))[0];
  const url = chapterHref(guestRow);
  assert.equal(url, "/chapters/390?view=map&from=110-1&to=115-2#cr-390-concepts-main");
  assert.doesNotMatch(url, /planId|secret/);

  // 合併舊 reading:position：較新的優先，無新紀錄退回舊紀錄
  const merged = mergeReadingStores(
    {
      bySubject: {
        "05_基護": { subjectId: "05_基護", chapterId: 391, label: "基護 Ch07", updatedAt: 200 },
        "06_行政": { subjectId: "06_行政", chapterId: 403, topicId: 7432, label: "行政 Ch01", updatedAt: 150 },
      },
    },
    [
      {
        subjectId: "05_基護",
        chapterId: 390,
        sectionKey: "steps",
        readingItemId: "cr-390-assess",
        query: "",
        label: "基護 Ch06",
        updatedAt: 300,
      },
    ],
  );
  assert.equal(merged.bySubject["05_基護"].chapterId, 390);
  assert.equal(merged.bySubject["06_行政"].chapterId, 403);
  assert.equal(chapterHref(merged.bySubject["06_行政"]), "/chapters/403?view=quiz#topic-7432");
  assert.equal(merged.last?.chapterId, 390);

  // 較舊的章節紀錄不會覆蓋較新的舊版紀錄
  const mergedOlder = mergeReadingStores(
    {
      bySubject: {
        "05_基護": { subjectId: "05_基護", chapterId: 391, label: "基護 Ch07", updatedAt: 500 },
      },
    },
    [
      {
        subjectId: "05_基護",
        chapterId: 390,
        sectionKey: "steps",
        query: "",
        label: "基護 Ch06",
        updatedAt: 100,
      },
    ],
  );
  assert.equal(mergedOlder.bySubject["05_基護"].chapterId, 391);

  // startSchoolSequence 立即通知訂閱者，登出清除 localStorage + sessionStorage
  let seqEvents = 0;
  const unsub = subscribeSchoolSequence(() => {
    seqEvents += 1;
  });
  startSchoolSequence("u1", "exam-mid");
  assert.equal(seqEvents, 1);
  assert.ok(ss.getItem(schoolSequenceKey));

  ls.setItem("reading:position", JSON.stringify({ bySubject: {} }));
  clearLocalActivityOnLogout({ localStorage: ls, sessionStorage: ss });
  assert.equal(ls.getItem("reading:position"), null);
  assert.equal(ls.getItem("reading:chapter:v1:u1"), null);
  assert.equal(ls.getItem("reading:chapter:v1:guest"), null);
  assert.equal(ss.getItem(schoolSequenceKey), null);

  startSchoolSequence("u1", "exam-mid");
  clearTabActivityOnAccountChange({ sessionStorage: ss });
  assert.equal(ss.getItem(schoolSequenceKey), null);

  clearReadingPositions();
  unsub();

  // 裝置拒存（storage throw）不拋例外
  const broken = makeThrowingStorage();
  globalThis.localStorage = broken;
  globalThis.sessionStorage = broken;
  globalThis.window = Object.assign(new EventTarget(), {
    localStorage: broken,
    sessionStorage: broken,
  });
  assert.doesNotThrow(() =>
    writeChapterPosition("u1", {
      subjectId: "05_基護",
      chapterId: 390,
      sectionKey: "steps",
      query: "",
      label: "基護 Ch06",
    }),
  );
  assert.doesNotThrow(() => startSchoolSequence("u1", "exam-mid"));
  assert.doesNotThrow(() => clearReadingPositions());
});

test("R4 靜態結構護欄：ChapterGrid 無巢狀連結、延伸連結、Tab 順序與零鎖頭", () => {
  const gridSrc = readFileSync(join(ROOT, "src/components/subjects/ChapterGrid.tsx"), "utf8");
  assert.match(gridSrc, /after:inset-0/);
  assert.match(gridSrc, /z-10/);
  assert.match(gridSrc, /讀本章/);
  assert.match(gridSrc, /看考點/);
  assert.match(gridSrc, /看考題/);
  assert.match(gridSrc, /\?view=quiz/);
  assert.match(gridSrc, /aria-describedby=\{headingId\}/);
  assert.doesNotMatch(gridSrc, /Lock\b|鎖/);
  assert.doesNotMatch(gridSrc, /\.from\(|\.rpc\(/);

  // ReadingSidebar 與 TopicTree 分模式追蹤 data-cr-section / data-cr-item
  const sidebarSrc = readFileSync(join(ROOT, "src/components/reading/ReadingSidebar.tsx"), "utf8");
  assert.match(sidebarSrc, /\[data-cr-section\]/);
  assert.match(sidebarSrc, /\[data-cr-item\]/);
  assert.doesNotMatch(sidebarSrc, /writePosition/);
});
