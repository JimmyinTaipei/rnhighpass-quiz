"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { consumeAnswersDirty } from "@/lib/answer-refresh";

/**
 * 作答送出成功後會在 sessionStorage 設旗標；首頁與 /plan 載入時若看到旗標，
 * 呼叫 router.refresh() 一次讓 Router Cache 中的完成數即時更新並清掉旗標。
 */
export function AnswersRefreshOnMount() {
  const router = useRouter();
  useEffect(() => {
    if (consumeAnswersDirty()) {
      router.refresh();
    }
  }, [router]);
  return null;
}
