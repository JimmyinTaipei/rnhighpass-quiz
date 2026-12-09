"use client";

import { useRouter } from "next/navigation";
import { useBackOverride } from "@/components/shell/BackOverride";
import { backToPreviousPage, canGoBackInSite } from "@/lib/nav-history";
import { parentOf } from "@/lib/nav-items";
import { searchReturnHref } from "@/lib/search";
import { usePagePathname } from "@/lib/use-page-pathname";

/**
 * 返回鍵(手機頂欄、電腦版目錄上方的返回共用)：回到**上一頁**(點進來之前的那一頁)，不是上一層。
 * 站內有上一頁就用瀏覽器上一頁(保留上一頁的捲動位置，跟 iOS 一樣)；
 * 從外部連結直接進來、沒有站內上一頁時，才改走 parentOf 的上一層；網址帶 returnTo(比較表從搜尋結果點進來的)
 * 則改回 returnTo 指的搜尋結果。分區首頁沒有返回鍵(parent 是 null)。
 *
 * 例外（批次 27d）：頁面登記了固定去處（BackOverride，目前只有章節閱讀頁）時，一律回那一頁，
 * 不看瀏覽紀錄，`fixed` 為 true，按鈕改寫成去處的名稱。
 */
export function useBackLink() {
  const pathname = usePagePathname();
  const router = useRouter();
  const override = useBackOverride();
  const parent = override ?? parentOf(pathname);
  const fixed = override !== null;

  const onClick = (e: React.MouseEvent) => {
    // 固定去處：讓連結自己導過去，不攔截成瀏覽器上一頁
    if (fixed) return;
    // returnTo 只在沒有站內上一頁時才用(有的話 history.back() 本來就回到搜尋結果)；點擊當下才讀網址，
    // 不用 useSearchParams，免得每個放返回鍵的頁面都要包 Suspense
    const returnTo = new URLSearchParams(window.location.search).get("returnTo");
    const fallback = returnTo ? searchReturnHref(returnTo) : parent?.href;
    if (canGoBackInSite()) {
      e.preventDefault();
      backToPreviousPage(() => fallback && router.push(fallback));
    } else if (returnTo) {
      e.preventDefault();
      router.push(fallback!);
    }
  };

  return { pathname, parent, onClick, fixed };
}
