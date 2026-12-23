"use client";

import { Suspense, useEffect, useLayoutEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { pageKey, recordVisit } from "@/lib/nav-history";
import { noteShownPath, trackBackNavigation } from "@/lib/use-restore-on-back";

/**
 * 辨別「這次是返回」，只放在記憶體、不寫儲存區。
 * 要放在 PersonalBackground 外面：跨章返回時那一層會先卸載，記錄就跟著清掉、恢復不了位置(12-23)。
 */
export function BackNavigationTracker() {
  const pathname = usePathname();
  useLayoutEffect(trackBackNavigation, []);
  useEffect(() => noteShownPath(pathname), [pathname]);
  return null;
}

/** 記錄站內換頁(見 lib/nav-history.ts),返回鍵靠它判斷能不能回上一頁。不渲染任何東西 */
export function NavHistoryTracker() {
  // useSearchParams 在預先產生的頁面要包 Suspense
  return <Suspense fallback={null}><VisitRecorder /></Suspense>;
}

function VisitRecorder() {
  const page = pageKey({ pathname: usePathname(), search: useSearchParams().toString() });
  useEffect(() => {
    recordVisit(page);
  }, [page]);
  return null;
}
