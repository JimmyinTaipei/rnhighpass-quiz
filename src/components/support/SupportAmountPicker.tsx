"use client";

import { useState } from "react";
import { ExternalLink, Heart } from "lucide-react";
import { Chip, LinkButton } from "@/components/ui/primitives";
import { SUPPORT_AMOUNTS, SUPPORT_DEFAULT_AMOUNT, SUPPORT_URLS, type SupportAmount } from "@/lib/support";

export function SupportAmountPicker() {
  const [amount, setAmount] = useState<SupportAmount>(SUPPORT_DEFAULT_AMOUNT);
  return (
    <div className="space-y-3">
      <div role="group" aria-label="贊助金額" className="flex flex-wrap gap-2">
        {SUPPORT_AMOUNTS.map((a) => (
          <Chip key={a} selected={amount === a} onToggle={() => setAmount(a)}>
            {a === "custom" ? "自訂" : `NT$${a.toLocaleString("zh-TW")}`}
          </Chip>
        ))}
      </div>
      {amount === "custom" && (
        <p className="text-meta text-ink-muted">將前往綠界頁面，請於該頁自行輸入金額</p>
      )}
      <LinkButton
        href={SUPPORT_URLS[amount]}
        target="_blank"
        rel="noopener"
        variant="primary"
        size="lg"
        icon={Heart}
        iconEnd={ExternalLink}
      >
        前往贊助{amount !== "custom" && `（NT$${amount.toLocaleString("zh-TW")}）`}
      </LinkButton>
    </div>
  );
}
