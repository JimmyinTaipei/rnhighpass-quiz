// 140px 是跟讀判斷線。點選時量實際遮擋高度，包含頂欄既有的安全區。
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

export function locateReaderAnchor(node: HTMLElement) {
  // 同名且只有一個子節的章節共用上層標題，避免亮起整塊正文。
  const root = node.hasAttribute("data-shared-heading") ? node.parentElement ?? node : node;
  const heading = root.querySelector<HTMLElement>(":scope > summary, :scope > h2, :scope > div > :is(h2,h3), :scope > div > button[aria-expanded]") ?? node;
  if (!node.hasAttribute("tabindex")) node.tabIndex = -1;
  node.focus({ preventScroll: true });
  window.scrollBy({ top: heading.getBoundingClientRect().top - inset(), behavior: "instant" });
  selected = { node, y: scrollY };
  heading.setAttribute("data-reader-heading", "");
  heading.removeAttribute("data-flash");
  void heading.offsetWidth;
  heading.setAttribute("data-flash", "");
  window.dispatchEvent(new Event("reader:located"));
}
