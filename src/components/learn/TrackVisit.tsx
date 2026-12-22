"use client";

import { useEffect } from "react";
import { useViewer } from "@/components/viewer/ViewerProvider";
import { recordLastVisit } from "@/lib/last-visit-actions";

/** 不渲染任何東西：開啟知識頁時記一筆「上次開啟」（僅已登入才送出請求） */
export function TrackVisit({ slug }: { slug: string }) {
  const viewer = useViewer();
  const loggedIn = !viewer.loading && viewer.loggedIn;

  useEffect(() => {
    if (!loggedIn) return;
    // 只是記錄，失敗不影響閱讀
    recordLastVisit(slug).catch(() => {});
  }, [loggedIn, slug]);

  return null;
}
