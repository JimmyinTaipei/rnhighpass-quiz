"use client";

import { useSearchParams } from "next/navigation";

// 只更新目前頁籤的網址，不重新載入收藏資料。
function replaceSystem(key: string) {
  const url = new URL(window.location.href);
  if (key) url.searchParams.set("sys", key);
  else url.searchParams.delete("sys");
  window.history.replaceState(null, "", url);
}

export function useFavoriteSystem(sections: readonly { key: string }[]) {
  const requested = useSearchParams().get("sys") ?? "";
  // 跨分頁新增的分類可能還不在本分頁快取。僅回退顯示，不清除網址，等清單同步後重新比對。
  const value = sections.some((s) => s.key === requested) ? requested : "";
  return [value, replaceSystem] as const;
}
