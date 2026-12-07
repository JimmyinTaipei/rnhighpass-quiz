"use client";

import { useEffect, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Sparkles, X } from "lucide-react";
import { FOCUS, IconButton } from "@/components/ui/primitives";
import { changelogEntryKey, latestChangelogEntry } from "@/data/changelog";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "rnhighpass:changelog-dismissed";
const CHANGE_EVENT = "rnhighpass:changelog-dismissed-change";

function readDismissedKey(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

export function markChangelogDismissed(key: string): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, key);
    window.dispatchEvent(new Event(CHANGE_EVENT));
  } catch {
    // 無痕模式等情況無法寫入 localStorage，仍不中斷操作
  }
}

function subscribe(callback: () => void): () => void {
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY || e.key === null) callback();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(CHANGE_EVENT, callback);
  };
}

/**
 * 主站頂端版本更新通知橫條：
 * 讀取 src/data/changelog.ts 最新一筆更新紀錄，未讀時顯示；
 * 點擊連結跳轉 /changelog 或點擊右側關閉按鈕皆會將版本鍵寫入 localStorage 標記已讀。
 */
export function ChangelogBanner() {
  const pathname = usePathname();
  const latest = latestChangelogEntry();
  const latestKey = latest ? changelogEntryKey(latest) : null;

  // SSR 回傳 latestKey（視為已讀不顯示），避免 hydration mismatch
  const dismissedKey = useSyncExternalStore(
    subscribe,
    readDismissedKey,
    () => latestKey,
  );

  // 已在 /changelog 頁面上時自動標記最新一筆已讀
  useEffect(() => {
    if (latestKey && pathname === "/changelog" && dismissedKey !== latestKey) {
      markChangelogDismissed(latestKey);
    }
  }, [latestKey, pathname, dismissedKey]);

  if (!latest || !latestKey) return null;
  if (pathname === "/changelog") return null;
  if (dismissedKey === latestKey) return null;

  const summary = latest.items[0]?.text ?? "查看最新功能與使用改善";
  const handleMarkRead = () => markChangelogDismissed(latestKey);

  return (
    <aside
      aria-label="版本更新通知"
      className="border-b border-line bg-blue-light text-blue-ink"
    >
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-2 px-4 py-0.5">
        <Link
          href="/changelog"
          onClick={handleMarkRead}
          className={cn(
            "flex min-h-(--tap) min-w-0 flex-1 items-center gap-2 rounded-chip text-meta font-medium text-blue-ink transition-opacity duration-(--dur-fast) hover:opacity-80",
            FOCUS,
          )}
        >
          <Sparkles size={15} aria-hidden className="shrink-0" />
          <span className="truncate">
            網站更新（{latest.date}）：{summary}
          </span>
          <span className="shrink-0 underline underline-offset-2">查看更新</span>
        </Link>
        <IconButton
          label="關閉版本更新通知"
          onClick={handleMarkRead}
          className="text-blue-ink hover:bg-hover"
        >
          <X size={16} aria-hidden />
        </IconButton>
      </div>
    </aside>
  );
}
