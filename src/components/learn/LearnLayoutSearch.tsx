"use client";

import { usePathname } from "next/navigation";
import { SearchBox } from "@/components/search/SearchBox";

/**
 * 知識庫瀏覽頁外框頂端的搜尋框。
 * 知識庫首頁 /learn 例外：標題要在搜尋框上方，所以首頁自己在標題下面放搜尋框，這裡不重複畫。
 */
export function LearnLayoutSearch() {
  const pathname = usePathname();
  if (pathname === "/learn") return null;
  return <SearchBox scope="knowledge" className="mb-5 w-full" />;
}
