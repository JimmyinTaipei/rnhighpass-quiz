"use client";

import { useState } from "react";
import { ExternalLink, Heart } from "lucide-react";
import { Button, Chip, LinkButton } from "@/components/ui/primitives";
import { SUPPORT_AMOUNTS, SUPPORT_DEFAULT_AMOUNT, SUPPORT_URL } from "@/lib/support";

/**
 * 贊助金額選項與按鈕。金額只是讓使用者先想好，實際金額在綠界頁面輸入（和原本贊助頁同一做法）。
 * SUPPORT_URL 為 null 時按鈕停用，寫「贊助連結申請中」。
 */
export function SupportAmountPicker() {
  const [amount, setAmount] = useState<number | null>(SUPPORT_DEFAULT_AMOUNT);
  return (
    <div className="space-y-3">
      <div role="group" aria-label="贊助金額" className="flex flex-wrap gap-2">
        {SUPPORT_AMOUNTS.map((a) => (
          <Chip key={a ?? "custom"} selected={amount === a} onToggle={() => setAmount(a)}>
            {a == null ? "自訂" : `NT$${a.toLocaleString("zh-TW")}`}
          </Chip>
        ))}
      </div>
      <p className="text-meta text-ink-muted">將前往綠界頁面，請於該頁自行輸入金額。</p>
      {SUPPORT_URL ? (
        <LinkButton href={SUPPORT_URL} target="_blank" rel="noopener noreferrer" variant="primary" size="lg" icon={Heart} iconEnd={ExternalLink}>
          前往贊助{amount != null && `（NT$${amount.toLocaleString("zh-TW")}）`}
        </LinkButton>
      ) : (
        <div className="space-y-1.5">
          <Button variant="primary" size="lg" icon={Heart} disabled>
            贊助連結申請中
          </Button>
          <p className="text-meta text-ink-muted">贊助連結申請中，開放後會在此啟用。</p>
        </div>
      )}
    </div>
  );
}
