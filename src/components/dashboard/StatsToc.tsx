"use client";

import { FOCUS } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

/**
 * 統計頁頁首的小目錄（批次 C 41-7）：一排膠囊，點了捲到對應卡片。
 * 手機一排可左右滑（隱藏捲軸），電腦放得下就換行。卡片端用 scroll-margin-top 讓開頂列。
 * 用 scrollIntoView 而不是 #錨點連結：不新增瀏覽紀錄，返回鍵行為不變。
 */
function jump(id: string) {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.getElementById(id)?.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
}

export function StatsToc({ items }: { items: { id: string; label: string }[] }) {
  return (
    <nav
      aria-label="本頁目錄"
      className="no-scrollbar -mx-4 mb-4 flex gap-2 overflow-x-auto overscroll-x-contain px-4 sm:-mx-6 sm:px-6 md:mx-0 md:flex-wrap md:overflow-visible md:px-0"
    >
      {items.map((item) => (
        <button
          type="button"
          key={item.id}
          onClick={() => jump(item.id)}
          className={cn(
            "relative inline-flex min-h-8 shrink-0 items-center rounded-full border border-line bg-card px-3 text-meta whitespace-nowrap text-ink no-underline transition-colors duration-(--dur-fast) hover:bg-hover",
            "after:absolute after:inset-x-0 after:-inset-y-1.5 after:content-['']",
            FOCUS,
          )}
        >
          {item.label}
        </button>
      ))}
    </nav>
  );
}
