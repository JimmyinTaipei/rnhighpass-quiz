"use client";

import { Button, EmptyState } from "@/components/ui/primitives";

/** 登入服務暫時失敗：不是沒登入，所以給「再試一次」，不請使用者登入 */
export function AuthUnavailable() {
  return (
    <EmptyState
      tone="error"
      title="暫時無法確認登入"
      action={<Button variant="primary" onClick={() => window.location.reload()}>再試一次</Button>}
    >
      請稍後再試，你的紀錄不會遺失
    </EmptyState>
  );
}
