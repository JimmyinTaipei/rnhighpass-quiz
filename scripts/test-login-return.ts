/** 登入後回到原本那一段：段落判斷（目錄共用）＋回跳網址。純邏輯，用假的 DOM，不需瀏覽器 */
import assert from "node:assert/strict";
import { currentSectionId, lastPassed } from "../src/lib/reader-anchor";
import { currentPageNext } from "../src/lib/routes";

type Fake = { id: string; top: number; bottom: number; order: number; offsetParent: object | null };
const el = (id: string, top: number, { bottom = top + 30, order = 0, visible = true } = {}) => ({
  id, top, bottom, order,
  offsetParent: visible ? {} : null,
  isConnected: true,
  getBoundingClientRect: () => ({ top, bottom }),
  compareDocumentPosition: (other: Fake) => (other.order > order ? 4 : 2),
}) as unknown as HTMLElement;

function page(selector: string, sections: HTMLElement[], hash = "", others: HTMLElement[] = []) {
  Object.assign(globalThis, {
    scrollY: 0,
    location: { hash },
    Node: { DOCUMENT_POSITION_FOLLOWING: 4 },
    document: {
      querySelectorAll: (s: string) => (s === selector ? sections : []),
      getElementById: (id: string) => [...sections, ...others].find((n) => n.id === id) ?? null,
    },
  });
  return currentSectionId();
}

const KB = "[data-kb-heading]", READING = "[data-cr-section]";
const QUIZ = "details[data-topic][id^='topic-']", MAP = "section[data-map-topic][id^='map-']";

// 1. 最後一個捲過判斷線（140px）的才是目前段落；收合藏起來的不算
assert.equal(lastPassed([el("a", -500), el("b", 140), el("c", 141)])?.id, "b");
assert.equal(lastPassed([el("a", -500), el("b", 20, { visible: false }), el("c", 300)])?.id, "a");
assert.equal(lastPassed([el("a", 200)]), null);

// 2. 四種有目錄的頁面都判斷得出來
for (const selector of [KB, READING, QUIZ, MAP])
  assert.equal(page(selector, [el("one", -900), el("two", 80), el("three", 700)]), "two");

// 3. 沒有段落的頁面 → null；還在第一段之前 → 空字串
assert.equal(page("沒有", []), null);
assert.equal(page(KB, [el("one", 400)]), "");

// 4. 網址的 # 已經過時：以目前看到的那一段為準
const old = el("old", -3000, { order: 1 });
assert.equal(page(KB, [old, el("now", 60, { order: 2 })], "#old"), "now");
assert.equal(page(KB, [el("one", 400)], "#one"), "");

// 5. # 指到目前段落裡更細的位置：還停在那裡就保留，捲走就用段落
const topic = el("topic-7", -200, { order: 1 });
assert.equal(page(QUIZ, [topic], "#question-1", [el("question-1", 70, { bottom: 500, order: 2 })]), "question-1");
assert.equal(page(QUIZ, [topic], "#question-1", [el("question-1", -900, { bottom: -400, order: 2 })]), "topic-7");
// 整頁外框（例如跳到主要內容的 #main）不算
assert.equal(page(QUIZ, [topic], "#main", [el("main", -900, { bottom: 5000, order: 0 })]), "topic-7");
// 格式錯誤的 # 不會丟例外
assert.equal(page(QUIZ, [topic], "#%E0%A4%A"), "topic-7");

// 6. 回跳網址
const at = (pathname: string, search = "", hash = "") => ({ pathname, search, hash });
assert.equal(currentPageNext(at("/learn/heart-failure", "", "#old"), "now"), "/learn/heart-failure#now");
assert.equal(currentPageNext(at("/chapters/390", "?view=quiz&from=110-1"), "topic-7"), "/chapters/390?view=quiz&from=110-1#topic-7");
assert.equal(currentPageNext(at("/learn/heart-failure", "", "#old"), ""), "/learn/heart-failure");
assert.equal(currentPageNext(at("/learn/x"), "急性 表現"), "/learn/x#" + encodeURIComponent("急性 表現"));
// 沒有段落的頁面照原樣
assert.equal(currentPageNext(at("/stats", "?range=30", "#weak"), null), "/stats?range=30#weak");
// 首頁用登入流程留下的 next，而且一律經過 safeNextPath
assert.equal(currentPageNext(at("/", "?error=auth&next=" + encodeURIComponent("/learn/x#now")), null), "/learn/x#now");
assert.equal(currentPageNext(at("/", "?next=//evil.example"), null), "/");
assert.equal(currentPageNext(at("//evil.example"), "now"), "/");

console.log("ALL login-return tests passed!");
