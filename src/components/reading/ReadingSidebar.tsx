"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { ChevronsDownUp, ChevronsUpDown, Search } from "lucide-react";
import { ChapterPicker } from "./ChapterPicker";
import { setAllTopics } from "./ReadingControls";
import { TopicNavContext } from "./TopicTree";
import { writePosition } from "@/lib/reading-position";
import { buildChapterGroups, buildSidebarChapters } from "@/lib/reading-nav";
import { subjectGroup } from "@/lib/subject-groups";
import type { Chapter, Subject } from "@/lib/types";
import { BackButton } from "@/components/shell/TitleBack";
import { TocDrawer } from "@/components/shell/TocDrawer";

interface ReadingSidebarProps {
  subjects: Subject[];
  /** 全站章節。目前在哪一章是從網址推的，所以這裡不能只給一科。 */
  chapters: Chapter[];
  /** chapter id -> 主章題數(serialize 過的 Map)，給章名下拉選單 */
  questionCounts: [number, number][];
  /** 當前章節的節點樹，來自 chapters/@tree 這個平行路由 slot */
  children: React.ReactNode;
}

/**
 * 章節頁左側目錄(2026-12-04 改成跟知識頁目錄一致)：
 * 返回 ▸ 章名下拉(換章)＋🔍(搜尋本科)＋⌃⌄(全部展開／收合) ▸ 本章全部展開的節點樹(讀到哪一節就反白)。
 * 沒有白卡底；窄螢幕改成右下角「目錄」鈕＋底部抽屜(TocDrawer，與知識頁共用)。
 *
 * 掛在 chapters/layout.tsx。那一層不含動態參數，換章時 Next 不會重繪它，只有 @tree slot
 * 換掉；layout 拿不到 chapterId，所以「現在在哪一章」由 usePathname 推。
 */
export function ReadingSidebar({ subjects, chapters, questionCounts, children }: ReadingSidebarProps) {
  const pathname = usePathname();
  // 知識側邊面板(@panel 攔截 /k/<slug>)打開時網址不是 /chapters/<id>，但章節頁還在底下：
  // 沿用上一個章節，目錄才不會消失(2026-12-04 使用者回報內容被擠成一條)
  const pathChapterId = chapterIdFromPath(pathname);
  const [lastChapterId, setLastChapterId] = useState(pathChapterId);
  if (pathChapterId != null && pathChapterId !== lastChapterId) setLastChapterId(pathChapterId);
  const currentChapterId = pathChapterId ?? lastChapterId;
  const chapter = chapters.find((c) => c.id === currentChapterId);
  const subject = subjects.find((s) => s.id === chapter?.subject_id);
  const currentChapterLabel = chapter ? `${chapter.chapter_no} ${chapter.title}` : "";
  const [drawer, setDrawer] = useState(false);
  const activeId = useTopicScrollSpy(pathname);

  useEffect(() => {
    if (!chapter || !subject) return;
    writePosition({
      subjectId: subject.id,
      chapterId: chapter.id,
      label: `${subject.name} ${currentChapterLabel}`,
    });
  }, [subject, chapter, currentChapterLabel]);

  const subjectChapters = useMemo(() => {
    if (!subject) return [];
    return buildSidebarChapters(
      buildChapterGroups(chapters.filter((c) => c.subject_id === subject.id)),
      new Map(questionCounts),
    ).flatMap((g) => g.chapters);
  }, [chapters, questionCounts, subject]);

  const navValue = useMemo(() => ({ activeId, onNavigate: () => setDrawer(false) }), [activeId]);

  if (!chapter || !subject) return null;

  const body = (
    <TopicNavContext.Provider value={navValue}>
      <div className="mb-2 flex items-start gap-1">
        <ChapterPicker subjectId={subject.id} subjectName={subject.name} chapters={subjectChapters} currentId={chapter.id} />
        <div className="flex shrink-0 gap-1 pt-0.5">
          {/* 2026-12-04：章節頁最上方的「搜尋本科」大框拿掉，改成這顆；到搜尋頁、範圍預設本科 */}
          <Link
            href={`/search?subject=${encodeURIComponent(subject.id)}`}
            title={`搜尋${subject.name}`}
            aria-label={`搜尋${subject.name}`}
            className="rounded-chip p-1 text-muted hover:bg-surface-hover hover:text-subj-deep"
          >
            <Search size={16} />
          </Link>
          <button
            type="button"
            onClick={() => setAllTopics(true)}
            title="全部展開"
            aria-label="全部展開"
            className="rounded-chip p-1 text-muted hover:bg-surface-hover hover:text-subj-deep"
          >
            <ChevronsUpDown size={16} />
          </button>
          <button
            type="button"
            onClick={() => setAllTopics(false)}
            title="全部收合"
            aria-label="全部收合"
            className="rounded-chip p-1 text-muted hover:bg-surface-hover hover:text-subj-deep"
          >
            <ChevronsDownUp size={16} />
          </button>
        </div>
      </div>
      {children}
    </TopicNavContext.Provider>
  );

  return (
    <div data-group={subjectGroup(subject)} className="contents">
      <aside className="hidden @3xl:block @6xl:w-[240px] @6xl:justify-self-end">
        {/* 返回鍵在目錄最上面、跟目錄一起 sticky；目錄很長時只有下面那塊捲動，返回鍵不會捲走 */}
        <div className="sticky top-[calc(var(--desk-bar)+1rem)] flex max-h-[calc(100dvh-2rem-var(--desk-bar))] flex-col">
          <BackButton show="block" className="mb-2" />
          <nav aria-label="章節目錄" className="min-h-0 flex-1 overflow-y-auto pb-10 pr-1">
            {body}
          </nav>
        </div>
      </aside>

      <TocDrawer open={drawer} onOpen={() => setDrawer(true)} onClose={() => setDrawer(false)} hideAt="container" title="章節目錄">
        <div data-group={subjectGroup(subject)}>{body}</div>
      </TocDrawer>
    </div>
  );
}

/**
 * 讀到哪一節：最後一個捲過視窗上緣(140px)、而且看得到的小節(同知識頁的規則)。
 * 小節是 <details data-topic id="topic-N">，收合的父節底下的子節 offsetParent 是 null，不算。
 */
function useTopicScrollSpy(pathname: string): number | null {
  const [activeId, setActiveId] = useState<number | null>(null);
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const nodes = document.querySelectorAll<HTMLElement>("details[data-topic][id^='topic-']");
      let current: string | null = null;
      for (const el of nodes) {
        if (el.getBoundingClientRect().top > 140) break;
        if (el.offsetParent !== null) current = el.id;
      }
      // 還沒捲過任何一節時反白第一節(同知識頁)
      current ??= nodes[0]?.id ?? null;
      setActiveId(current ? Number(current.slice("topic-".length)) : null);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    // 側欄在 layout，比右側內容(stream 進來)先掛好：內容出現或換章後再算一次
    const observer = new MutationObserver(onScroll);
    observer.observe(document.body, { childList: true, subtree: true });
    // 展開／收合會改變版面，toggle 事件不會冒泡，用 capture 接
    document.addEventListener("toggle", onScroll, true);
    return () => {
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("toggle", onScroll, true);
      observer.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, [pathname]);
  return activeId;
}

/** /chapters/123 或 /chapters/123/quiz -> 123 */
function chapterIdFromPath(pathname: string): number | null {
  const m = /^\/chapters\/(\d+)/.exec(pathname);
  return m ? Number(m[1]) : null;
}
