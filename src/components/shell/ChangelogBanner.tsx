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
 * 讀取 src/data/changelog.ts 最新一筆更新紀錄；
 * - 首次造訪（localStorage 尚未有紀錄）時不顯示，並於 effect 寫入最新版本鍵避免打擾新訪客；
 * - 回訪者（已有舊版本鍵且不等於最新版本鍵）時顯示；
 * - 在 /changelog、點擊連結或點擊右側關閉按鈕皆會將版本鍵寫入 localStorage 標記已讀。
 */
export function ChangelogBanner() {
  const pathname = usePathname();
  const latest = latestChangelogEntry();
  const latestKey = latest ? changelogEntryKey(latest) : null;

  // SSR 回傳 latestKey（視為已讀不顯示），避免 hydration mismatch；
  // client 首次造訪讀到 null 時也不渲染（避免首幀閃出），再由下方 effect 寫入 latestKey
  const dismissedKey = useSyncExternalStore(
    subscribe,
    readDismissedKey,
    () => latestKey,
  );

  // 首次造訪（key 不存在）或在 /changelog 頁面上時自動寫入最新版本鍵
  useEffect(() => {
    if (!latestKey) return;
    if (dismissedKey === null || (pathname === "/changelog" && dismissedKey !== latestKey)) {
      markChangelogDismissed(latestKey);
    }
  }, [latestKey, pathname, dismissedKey]);

  if (!latest || !latestKey) return null;
  if (pathname === "/changelog") return null;
  if (dismissedKey === null || dismissedKey === latestKey) return null;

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
