import { safeDecodeURIComponent } from "./routes";

/** 跟讀判斷線 */
const READ_LINE = 140;

// 點選時量實際遮擋高度，包含頂欄既有的安全區。
function inset() {
  const bar = document.querySelector("[data-mobile-top-bar]");
  return (bar?.getBoundingClientRect().bottom ?? 0) + 16;
}

let selected: { node: HTMLElement; y: number } | undefined;

// 短節下一個標題可能也已越過判斷線，頁尾則可能捲不到判斷線。
export function selectedAnchor() {
  if (!selected || !selected.node.isConnected || Math.abs(scrollY - selected.y) > 1) {
    selected = undefined;
  }
  return selected?.node;
}

/** 跟讀判斷：最後一個捲過判斷線、而且沒被收合的節點（目錄反白與登入回跳共用） */
export function lastPassed<T extends HTMLElement>(nodes: Iterable<T>): T | null {
  let current: T | null = null;
  for (const node of nodes) {
    if (node.getBoundingClientRect().top > READ_LINE) break;
    if (node.offsetParent !== null) current = node;
  }
  return current;
}

/** 目錄追蹤的段落：讀本章、考題、考點總覽、知識頁，一頁只會有一種 */
export const SECTION_SELECTORS = {
  reading: "[data-cr-section]",
  quiz: "details[data-topic][id^='topic-']",
  map: "section[data-map-topic][id^='map-']",
  article: "[data-kb-heading]",
} as const;

/**
 * 目前看到的段落 id。null = 這一頁沒有段落；空字串 = 還在第一段之前。
 * 剛從目錄或網址定位時以定位的目標為準，和目錄反白一致。
 */
export function currentSectionId(): string | null {
  const nodes = Object.values(SECTION_SELECTORS)
    .map((selector) => document.querySelectorAll<HTMLElement>(selector))
    .find((list) => list.length > 0);
  if (!nodes) return null;
  const pinned = selectedAnchor();
  if (pinned?.id) return pinned.id;
  const current = lastPassed(nodes);
  if (!current) return "";
  // 網址指到段落裡更細的位置（例如某一題），而且還停在那裡，就保留原本的
  const target = document.getElementById(safeDecodeURIComponent(location.hash.slice(1)) ?? "");
  if (target && target !== current && target.offsetParent !== null &&
      current.compareDocumentPosition(target) & Node.DOCUMENT_POSITION_FOLLOWING) {
    const { top, bottom } = target.getBoundingClientRect();
    if (top <= READ_LINE && bottom > READ_LINE) return target.id;
  }
  return current.id;
}

// 定位完頁面還會長高（標題旁的筆記鈕要等登入狀態、圖片、分段載入），瀏覽器也可能晚一步
// 才還原捲動。使用者自己動之前把標題留在原位，最多 HOLD_MS。
const HOLD_MS = 4000;
/** 使用者自己動了的事件：自動定位與恢復位置都要立刻放手 */
export const USER_INPUT = ["wheel", "touchstart", "touchmove", "pointerdown", "keydown", "click", "popstate"];
let release = () => {};

function hold(node: HTMLElement, heading: HTMLElement) {
  release();
  const align = () => {
    if (!heading.isConnected) return release();
    const off = heading.getBoundingClientRect().top - inset();
    if (Math.abs(off) < 2) return;
    window.scrollBy({ top: off, behavior: "instant" });
    selected = { node, y: scrollY };
  };
  const observer = new ResizeObserver(align);
  observer.observe(document.body);
  window.addEventListener("scroll", align, { passive: true });
  // 用 capture：觸發這次定位的那個 click 已經過了 capture 階段，不會馬上取消自己
  for (const type of USER_INPUT) window.addEventListener(type, stop, { capture: true, passive: true });
  const timer = window.setTimeout(stop, HOLD_MS);
  function stop() {
    observer.disconnect();
    clearTimeout(timer);
    window.removeEventListener("scroll", align);
    for (const type of USER_INPUT) window.removeEventListener(type, stop, { capture: true });
    release = () => {};
  }
  release = stop;
}

export function locateReaderAnchor(node: HTMLElement) {
  // 同名且只有一個子節的章節共用上層標題，避免亮起整塊正文。
  const root = node.hasAttribute("data-shared-heading") ? node.parentElement ?? node : node;
  const heading = root.querySelector<HTMLElement>(":scope > summary, :scope > h2, :scope > div > :is(h2,h3), :scope > div > button[aria-expanded]") ?? node;
  if (!node.hasAttribute("tabindex")) node.tabIndex = -1;
  node.focus({ preventScroll: true });
  window.scrollBy({ top: heading.getBoundingClientRect().top - inset(), behavior: "instant" });
  selected = { node, y: scrollY };
  hold(node, heading);
  heading.setAttribute("data-reader-heading", "");
  heading.removeAttribute("data-flash");
  void heading.offsetWidth;
  heading.setAttribute("data-flash", "");
  window.dispatchEvent(new Event("reader:located"));
}
