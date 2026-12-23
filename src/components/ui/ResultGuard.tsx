"use client";

import { useEffect, useRef, type MouseEvent, type ReactNode } from "react";

/** 連點「交卷」時，第二下會落在剛出現的成績頁上；和對話框防連點（overlays.tsx）用同樣的 0.4 秒 */
const SETTLE_MS = 400;

/** 成績頁外框：剛出現的一小段時間不接受點擊，避免誤開題目或離開 */
export function ResultGuard({ className, children }: { className?: string; children: ReactNode }) {
  const shownAt = useRef<number | null>(null);
  useEffect(() => {
    shownAt.current = performance.now();
  }, []);

  const onClickCapture = (e: MouseEvent) => {
    if (shownAt.current !== null && performance.now() - shownAt.current >= SETTLE_MS) return;
    e.preventDefault();
    e.stopPropagation();
  };

  return <div className={className} onClickCapture={onClickCapture}>{children}</div>;
}
