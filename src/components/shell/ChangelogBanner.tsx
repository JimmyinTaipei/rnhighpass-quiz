"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Megaphone, Sparkles, X } from "lucide-react";
import { Button, FOCUS, IconButton } from "@/components/ui/primitives";
import {
  SITE_ANNOUNCEMENT,
  changelogEntryKey,
  latestChangelogEntry,
} from "@/data/changelog";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "rnhighpass:changelog-dismissed";
const CHANGE_EVENT = "rnhighpass:changelog-dismissed-change";
const ANNOUNCEMENT_KEY = "rnhighpass:announcement-dismissed";
const ANNOUNCEMENT_EVENT = "rnhighpass:announcement-dismissed-change";

function readStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string, eventName: string): void {
  try {
    window.localStorage.setItem(key, value);
    window.dispatchEvent(new Event(eventName));
  } catch {
    // 無痕模式等情況無法寫入 localStorage，仍不中斷操作
  }
}

export function markChangelogDismissed(key: string): void {
  writeStorage(STORAGE_KEY, key, CHANGE_EVENT);
}

export function markAnnouncementDismissed(id: string): void {
  writeStorage(ANNOUNCEMENT_KEY, id, ANNOUNCEMENT_EVENT);
}

function subscribeChangelog(callback: () => void): () => void {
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

function subscribeAnnouncement(callback: () => void): () => void {
  const onStorage = (e: StorageEvent) => {
    if (e.key === ANNOUNCEMENT_KEY || e.key === null) callback();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(ANNOUNCEMENT_EVENT, callback);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(ANNOUNCEMENT_EVENT, callback);
  };
}

/**
 * 主站頂端更新／全站通知橫幅（12-13 定案）：
 * 1. 重要全站公告（SITE_ANNOUNCEMENT，帶獨立 ID）：
 *    - 跨頁顯示，按「知道了」標記該公告 ID 已讀，有新公告 ID 才會再出現；
 *    - 若同時有未讀公告與一般版本更新，優先顯示重要全站公告。
 * 2. 一般版本更新（src/data/changelog.ts 最新一筆）：
 *    - 首次造訪（localStorage 尚未有紀錄）時不顯示並自動寫入最新版本鍵；
 *    - 回訪者只在首頁（/）顯示；從首頁切到站內任何其他頁時不顯示並自動標記已看過
 *      （再切回首頁即自動消失，不強迫每次按 ×）；
 *    - 仍保留右側 × 可手動立刻關閉，點進 /changelog 也會標記已讀。
 */
export function ChangelogBanner() {
  const pathname = usePathname();
  const latest = latestChangelogEntry();
  const latestKey = latest ? changelogEntryKey(latest) : null;
  const announcement = SITE_ANNOUNCEMENT;

  // SSR 回傳已讀值避免 hydration mismatch
  const dismissedKey = useSyncExternalStore(
    subscribeChangelog,
    () => readStorage(STORAGE_KEY),
    () => latestKey,
  );
  const dismissedAnnouncementId = useSyncExternalStore(
    subscribeAnnouncement,
    () => readStorage(ANNOUNCEMENT_KEY),
    () => announcement?.id ?? null,
  );

  // 記錄這版更新是否已經在首頁呈現過，離站內他頁時自動標記已讀
  const sawOnHomeRef = useRef(false);

  const showAnnouncement = Boolean(announcement && dismissedAnnouncementId !== announcement.id);
  const hasUnreadChangelog = Boolean(latest && latestKey && dismissedKey !== null && dismissedKey !== latestKey);
  const showChangelog = !showAnnouncement && hasUnreadChangelog && pathname === "/";

  useEffect(() => {
    if (showChangelog) {
      sawOnHomeRef.current = true;
    }
  }, [showChangelog]);

  useEffect(() => {
    if (!latestKey) return;
    if (dismissedKey === null) {
      markChangelogDismissed(latestKey);
      return;
    }
    if (dismissedKey === latestKey) return;
    if (pathname === "/changelog") {
      markChangelogDismissed(latestKey);
      return;
    }
    if (pathname !== "/" && sawOnHomeRef.current) {
      sawOnHomeRef.current = false;
      markChangelogDismissed(latestKey);
    }
  }, [latestKey, pathname, dismissedKey]);

  if (showAnnouncement && announcement) {
    const handleAck = () => markAnnouncementDismissed(announcement.id);
    return (
      <aside
        aria-label="重要全站公告"
        className="border-b border-line bg-warning-bg text-warning-ink"
      >
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-2 px-4 py-1">
          <div className="flex min-h-(--tap) min-w-0 flex-1 items-center gap-2 text-meta font-medium">
            <Megaphone size={15} aria-hidden className="shrink-0" />
            <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{announcement.text}</span>
            {announcement.href && (
              <Link
                href={announcement.href}
                className={cn(
                  "shrink-0 rounded-chip underline underline-offset-2 transition-opacity duration-(--dur-fast) hover:opacity-80",
                  FOCUS,
                )}
              >
                {announcement.hrefLabel ?? "查看詳情"}
              </Link>
            )}
          </div>
          <Button
            variant="plain"
            onClick={handleAck}
            className="shrink-0 text-warning-ink hover:bg-hover"
          >
            知道了
          </Button>
        </div>
      </aside>
    );
  }

  if (!showChangelog || !latest || !latestKey) return null;

  const summary = latest.items[0]?.text ?? "查看最新功能與使用改善";
  const handleMarkRead = () => {
    sawOnHomeRef.current = false;
    markChangelogDismissed(latestKey);
  };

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
