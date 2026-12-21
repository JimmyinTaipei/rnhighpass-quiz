"use client";

import { useRouter } from "next/navigation";
import { exitQuizGuard } from "@/lib/quiz-history";
import { useBackOverride, useChapterSource } from "@/components/shell/BackOverride";
import { backToPreviousPage, canGoBackInSite, markNextVisitReplace } from "@/lib/nav-history";
import { parentOf } from "@/lib/nav-items";
import { searchReturnHref } from "@/lib/search";
import { usePagePathname } from "@/lib/use-page-pathname";

/**
 * 返回鍵(手機頂欄、電腦版目錄上方的返回共用)：回到**上一頁**(點進來之前的那一頁)，不是上一層。
 * 站內有上一頁就用瀏覽器上一頁(保留上一頁的捲動位置，跟 iOS 一樣)；
 * 從外部連結直接進來、沒有站內上一頁時，才去上一層；網址帶 returnTo(比較表從搜尋結果點進來的)
 * 則改去 returnTo 指的搜尋結果。分區首頁沒有返回鍵(parent 是 null)。
 *
 * 12-10 規則：返回**只會往回走或取代目前這頁，永遠不新增瀏覽紀錄**。
 * 以前章節頁固定「推進」科目頁，到了科目頁按返回又回章節頁，兩頁互跳。
 * 上一層的去處：一般用 parentOf；頁面登記了去處(BackOverride，章節頁登記該科科目頁)時用登記的。
 */
export function useBackLink() {
  const pathname = usePagePathname();
  const router = useRouter();
  const override = useBackOverride();
  const source = useChapterSource();
  const parent = source ?? override ?? parentOf(pathname);

  const onClick = (e: React.MouseEvent) => {
    e.preventDefault();
    if (exitQuizGuard()) return;
    // 點擊當下才讀網址，不用 useSearchParams，免得每個放返回鍵的頁面都要包 Suspense
    const returnTo = new URLSearchParams(window.location.search).get("returnTo");
    // 僅接受筆記分頁產生的站內路徑，其餘沿用搜尋頁的白名單。
    const notes = returnTo && /^\/favorites\?tab=notes(?:&(?:noteSource|subject|g)=[\w%.-]+)*$/.test(returnTo);
    const fallback = notes ? returnTo : returnTo ? searchReturnHref(returnTo) : parent?.href;
    const goUp = () => {
      if (!fallback) return;
      markNextVisitReplace();
      router.replace(fallback);
    };
    if (source) {
      markNextVisitReplace();
      router.replace(source.href, { scroll: false });
    } else if (canGoBackInSite()) backToPreviousPage(goUp);
    else goUp();
  };

  return { pathname, parent, onClick };
}
