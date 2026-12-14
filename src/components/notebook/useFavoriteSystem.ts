"use client";

import { useSearchParams } from "next/navigation";
import { useEffect } from "react";

// 只更新目前頁籤的網址，不重新載入收藏資料。
function replaceSystem(key: string) {
  const url = new URL(window.location.href);
  if (key) url.searchParams.set("sys", key);
  else url.searchParams.delete("sys");
  window.history.replaceState(null, "", url);
}

export function useFavoriteSystem(sections: readonly { key: string }[]) {
  const requested = useSearchParams().get("sys") ?? "";
  const value = sections.some((s) => s.key === requested) ? requested : "";
  useEffect(() => {
    if (requested && !value) replaceSystem("");
  }, [requested, value]);
  return [value, replaceSystem] as const;
}
