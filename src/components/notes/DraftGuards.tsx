"use client";

import { useCallback, useEffect, useState } from "react";
import { Copy, ExternalLink, RefreshCw } from "lucide-react";
import { Dialog, useToast } from "@/components/ui/overlays";
import { Button, LinkButton, Notice } from "@/components/ui/primitives";
import { ACCOUNT_CHANGED_NOTE_COPY, ACCOUNT_UNKNOWN_NOTE_COPY } from "@/lib/account-guard";

export function useCopyDraft() {
  const toast = useToast();
  return useCallback(
    async (text: string, label = "草稿") => {
      try {
        await navigator.clipboard.writeText(text);
        toast(`已複製${label}`);
        return true;
      } catch {
        toast(`無法自動複製，請手動選取${label}複製`, { tone: "error" });
        return false;
      }
    },
    [toast],
  );
}

/**
 * 統一的防丟稿確認視窗（B03）：
 * 取消編輯、切換範圍、收藏本外層分頁、看原文連結與衝突重載共用。
 * 安全動作「繼續編輯」在左且預設聚焦，破壞性動作「捨棄草稿」在右並用紅色。
 */
export function DiscardDraftDialog({
  open,
  description,
  onKeep,
  onDiscard,
  restoreTarget,
}: {
  restoreTarget?: () => HTMLElement | null;
  open: boolean;
  description: string;
  onKeep: () => void;
  onDiscard: () => void;
}) {
  return (
    <Dialog
      open={open}
      onClose={onKeep}
      restoreTarget={restoreTarget}
      title="尚未儲存筆記"
      actions={
        <>
          <Button variant="plain" autoFocus onClick={onKeep}>
            繼續編輯
          </Button>
          <Button variant="danger" onClick={onDiscard}>
            捨棄草稿
          </Button>
        </>
      }
    >
      {description}
    </Dialog>
  );
}

/**
 * 儲存超額保護提示（B04）：
 * 不以同頁導覽直接覆蓋編輯區，提供「複製草稿」與「另開收藏本清理（新分頁）」，
 * 並明說清理完成後可回到此頁重試儲存。
 */
export function QuotaExceededAlert({
  getDraft,
  inBook = false,
  draftLabel = "草稿",
}: {
  getDraft: () => string;
  inBook?: boolean;
  draftLabel?: string;
}) {
  const copyDraft = useCopyDraft();
  return (
    <Notice tone="incorrect">
      <div className="space-y-2">
        <p>
          {inBook
            ? "筆記空間不足，無法儲存這則內容。請先複製草稿，可縮短內容，或另開收藏本匯出並刪除舊筆記；清理完成後回到這頁再按「儲存」重試"
            : "筆記空間不足，無法儲存這則內容。請先複製草稿，再另開收藏本匯出或刪除舊筆記；清理完成後回到這頁再按「儲存」重試"}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="gray" icon={Copy} onClick={() => void copyDraft(getDraft(), draftLabel)}>
            複製{draftLabel}
          </Button>
          <LinkButton
            href="/favorites?tab=notes"
            target="_blank"
            rel="noopener noreferrer"
            variant="plain"
            iconEnd={ExternalLink}
          >
            另開收藏本清理
          </LinkButton>
        </div>
      </div>
    </Notice>
  );
}

export type DraftAlertKind = "conflict" | "account_changed" | "account_unknown";

/**
 * 版本衝突（A02）與換帳號／身分未明（A01）的草稿保護提示：
 * 保留草稿在畫面上，提供一鍵複製草稿，衝突時另提供重新載入最新內容。
 */
export function DraftRescueAlert({
  kind,
  getDraft,
  onReload,
  busy = false,
}: {
  kind: DraftAlertKind;
  getDraft: () => string;
  onReload?: () => void;
  busy?: boolean;
}) {
  const copyDraft = useCopyDraft();
  const message =
    kind === "conflict"
      ? "這則筆記已在其他分頁、裝置或 AI 追加更新，為避免覆蓋已暫停儲存。請先複製草稿，再重新載入最新內容"
      : kind === "account_changed"
        ? ACCOUNT_CHANGED_NOTE_COPY
        : ACCOUNT_UNKNOWN_NOTE_COPY;
  return (
    <Notice tone={kind === "account_unknown" ? "warning" : "incorrect"}>
      <div className="space-y-2">
        <p>{message}</p>
        {kind !== "account_unknown" && (
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="gray" icon={Copy} disabled={busy} onClick={() => void copyDraft(getDraft())}>
              複製草稿
            </Button>
            {kind === "conflict" && onReload && (
              <Button variant="plain" icon={RefreshCw} disabled={busy} onClick={onReload}>
                重新載入最新內容
              </Button>
            )}
          </div>
        )}
      </div>
    </Notice>
  );
}

// 保留 Link 原本的返回、分頁與捲動行為。多個編輯器同時有草稿也只確認一次。
let replaying: HTMLAnchorElement | null = null;

export function DraftNavigationGuard({ busy }: { busy: boolean }) {
  const [link, setLink] = useState<HTMLAnchorElement | null>(null);
  useEffect(() => {
    function intercept(event: MouseEvent) {
      if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!(anchor instanceof HTMLAnchorElement) || replaying === anchor ||
          (anchor.target && anchor.target !== "_self") || anchor.hasAttribute("download") ||
          anchor.origin !== location.origin || anchor.hasAttribute("data-draft-guarded")) return;
      if (anchor.pathname === location.pathname && anchor.search === location.search && anchor.hash) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (!busy) setLink(anchor);
    }
    document.addEventListener("click", intercept, true);
    return () => document.removeEventListener("click", intercept, true);
  }, [busy]);
  return (
    <DiscardDraftDialog
      open={!!link}
      description="離開目前頁面後，所有尚未儲存的筆記內容將會遺失"
      onKeep={() => setLink(null)}
      onDiscard={() => {
        setLink(null);
        if (!link?.isConnected || busy) return;
        replaying = link;
        try { link.click(); } finally { replaying = null; }
      }}
    />
  );
}
