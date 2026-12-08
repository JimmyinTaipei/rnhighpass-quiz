"use client";

import Link from "next/link";
import { questionCountText } from "@/lib/question-sets";
import { usePathname } from "next/navigation";
import { BookOpen, ChevronDown, Stethoscope } from "lucide-react";
import { entryHref, lastPosition, useReadingStore } from "@/lib/reading-position";
import { BackButton } from "@/components/shell/TitleBack";
import type { DiseaseTagSummary } from "@/lib/data";

interface DiseaseSidebarProps {
  tags: DiseaseTagSummary[];
}

/**
 * 疾病軸的側邊欄(demo)。
 *
 * 結構刻意與 ReadingSidebar 一致：放在 diseases/layout.tsx 這個沒有動態參數的
 * 共用段，所以切標籤時左側清單不重繪，只有右側題目換掉。
 *
 * 清單是「示範用的樣本」而非全部疾病，理由見 getDiseaseTagSample。
 */
export function DiseaseSidebar({ tags }: DiseaseSidebarProps) {
  const pathname = usePathname();
  const current = decodeURIComponent(pathname.replace(/^\/diseases\/?/, ""));
  // 回科目軸時回到「上次讀到的位置」，沒有紀錄就回科目頁
  const store = useReadingStore();
  const pos = lastPosition(store);
  const backHref = pos ? entryHref(store, pos.subjectId) : "/subjects";

  const body = (
    <>
      <div className="flex items-center gap-1.5 px-2 py-1.5 text-base font-semibold text-subj-deep">
        <Stethoscope size={16} className="shrink-0 text-subj-accent" />
        <span className="min-w-0 flex-1 truncate">依疾病瀏覽</span>
      </div>

      <a
        href={backHref}
        className="mb-2 flex items-center gap-2 rounded-chip px-2 py-1.5 text-ui text-ink transition-colors duration-(--dur-fast) hover:bg-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-subj-accent motion-reduce:transition-none"
      >
        <BookOpen size={14} className="shrink-0 text-muted" />
        <span className="min-w-0 flex-1 truncate">回科目瀏覽</span>
      </a>

      <p className="px-2 py-1 text-meta text-ink-muted">常見疾病</p>
      <ul>
        {tags.map((t) => {
          const isCurrent = t.tag === current;
          return (
            <li key={t.tag}>
              <Link
                href={`/diseases/${encodeURIComponent(t.tag)}`}
                className={`flex items-center gap-2 rounded-chip px-2 py-1.5 text-ui transition-colors duration-(--dur-fast) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-subj-accent motion-reduce:transition-none ${
                  isCurrent
                    ? "bg-subj-light font-medium text-subj-ink"
                    : "text-ink hover:bg-surface-hover"
                }`}
              >
                <span className="min-w-0 flex-1 truncate">{t.tag}</span>
                <span className="shrink-0 text-meta font-normal text-ink-muted" title={questionCountText("S5", t.questionCount)}>
                  {t.questionCount} 題
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );

  return (
    <>
      {/* 欄位與章節頁、知識頁同一套（ReadingFrame）：返回鍵在目錄最上面、跟目錄一起 sticky */}
      <aside className="hidden @3xl:block @6xl:w-[240px] @6xl:justify-self-end">
        <div className="sticky top-[calc(var(--desk-bar)+1rem)] flex max-h-[calc(100dvh-2rem-var(--desk-bar))] flex-col">
          <BackButton show="block" className="mb-2" />
          <nav aria-label="疾病標籤" className="min-h-0 flex-1 overflow-y-auto pb-10 pr-1">
            {body}
          </nav>
        </div>
      </aside>

      <details className="group rounded-card border border-line bg-card px-4 py-1.5 @3xl:hidden">
        <summary
          aria-label={`切換疾病，目前為 ${current || "疾病標籤"}`}
          className="flex min-h-(--tap) cursor-pointer list-none items-center justify-between gap-2 text-ui font-medium text-subj-deep [&::-webkit-details-marker]:hidden"
        >
          <span className="flex min-w-0 items-center gap-2">
            <span className="truncate">{current || "疾病標籤"}</span>
            <span className="shrink-0 text-meta font-normal text-ink-muted">切換疾病</span>
          </span>
          <ChevronDown
            size={18}
            aria-hidden
            className="shrink-0 text-subj-deep transition-transform duration-(--dur-fast) group-open:rotate-180 motion-reduce:transition-none"
          />
        </summary>
        <div className="border-t border-line pb-2 pt-2">{body}</div>
      </details>
    </>
  );
}
