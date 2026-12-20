"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { Search } from "lucide-react";
import { ChapterPicker } from "./ChapterPicker";
import { TopicNavContext } from "./TopicTree";
import { FOCUS } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";
import { useChapterPaused } from "./ChapterBoundary";
import { buildChapterGroups, buildSidebarChapters } from "@/lib/reading-nav";
import { subjectGroup } from "@/lib/subject-groups";
import type { Chapter, Subject } from "@/lib/types";
import { BackButton } from "@/components/shell/TitleBack";
import { useRegisterBackOverride } from "@/components/shell/BackOverride";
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
  const [drawer, setDrawer] = useState(false);
  // 換章後收起手機目錄抽屜（12-10：選了章節、背景跳過去了，抽屜卻還開著）
  if (pathChapterId != null && pathChapterId !== lastChapterId) {
    setLastChapterId(pathChapterId);
    setDrawer(false);
  }
  const currentChapterId = pathChapterId ?? lastChapterId;
  const chapter = chapters.find((c) => c.id === currentChapterId);
  const subject = subjects.find((s) => s.id === chapter?.subject_id);
  const { activeId, activeSectionKey, activeItemId } = useTopicScrollSpy(pathname);

  // 返回鍵：有站內上一頁就回上一頁（例：從詳解的「也出現在其他章節」點進來，回那一題）；沒有才去該科的科目頁（12-10 使用者選定）。換章用取代，不累積紀錄
  useRegisterBackOverride(
    subject ? { href: `/subjects/${encodeURIComponent(subject.id)}`, label: `${subject.name}全部章節` } : null,
  );

  const paused = useChapterPaused();

  const subjectChapters = useMemo(() => {
    if (!subject) return [];
    return buildSidebarChapters(
      buildChapterGroups(chapters.filter((c) => c.subject_id === subject.id)),
      new Map(questionCounts),
    ).flatMap((g) => g.chapters);
  }, [chapters, questionCounts, subject]);

  const closeDrawer = useCallback(() => setDrawer(false), []);
  const navValue = useMemo(
    () => ({ activeId, activeSectionKey, activeItemId, onNavigate: closeDrawer }),
    [activeId, activeSectionKey, activeItemId, closeDrawer],
  );

  if (!chapter || !subject) return null;

  // 放大鏡＋章名選單：放在捲動區外面（電腦版在 nav 上面、手機在抽屜標題下面），
  // 選單展開時只有它自己一條捲軸，不會撐大目錄的捲動範圍（批次 33a-1）。
  // R7 第 10 項：讀本章（含 DEV 預覽）比照考題頁提供搜尋與切章下拉；預覽時不預取、不寫入本機提示或歷史狀態（DATA-2）。
  const searchHref = `/search?subject=${encodeURIComponent(subject.id)}`;
  const searchBtnClass = cn(
    "flex size-9 shrink-0 items-center justify-center rounded-btn border border-line bg-card text-ink-muted transition-colors duration-(--dur-fast) hover:bg-hover hover:text-subj-deep",
    FOCUS,
  );
  const picker = (
    <div className="flex items-start gap-1.5">
      {/* 21b #9：放大鏡在章名下拉鈕左邊；展開／收合兩顆鈕移回內容區 */}
      {paused ? (
        <a
          href={searchHref}
          title={`搜尋${subject.name}`}
          aria-label={`搜尋${subject.name}`}
          className={searchBtnClass}
        >
          <Search size={16} aria-hidden />
        </a>
      ) : (
        <Link
          href={searchHref}
          title={`搜尋${subject.name}`}
          aria-label={`搜尋${subject.name}`}
          className={searchBtnClass}
        >
          <Search size={16} aria-hidden />
        </Link>
      )}
      <ChapterPicker
        subjectId={subject.id}
        subjectName={subject.name}
        chapters={subjectChapters}
        currentId={chapter.id}
        preview={paused}
      />
    </div>
  );

  const body = <TopicNavContext.Provider value={navValue}>{children}</TopicNavContext.Provider>;

  return (
    <div data-group={subjectGroup(subject)} className="contents">
      <aside className="hidden lg:@3xl:block lg:@6xl:w-[240px] lg:@6xl:justify-self-end">
        {/* 返回鍵、章名選單在目錄最上面、跟目錄一起 sticky；目錄很長時只有下面那塊捲動，返回鍵與選單不會捲走 */}
        <div className="sticky top-[calc(var(--desk-bar)+1rem)] flex max-h-[calc(100dvh-2rem-var(--desk-bar))] flex-col">
          <BackButton show="block" className="mb-2" />
          <div className="mb-2 shrink-0">{picker}</div>
          <nav aria-label="章節目錄" className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-10 pr-1">
            {body}
          </nav>
        </div>
      </aside>

      <TocDrawer
        open={drawer}
        onOpen={() => setDrawer(true)}
        onClose={() => setDrawer(false)}
        hideAt="container"
        title="章節目錄"
        header={
          <div data-group={subjectGroup(subject)} className="px-4 pt-3 pb-1">
            {picker}
          </div>
        }
      >
        <div data-group={subjectGroup(subject)}>{body}</div>
      </TocDrawer>
    </div>
  );
}

/**
 * 讀到哪一節（LOC-6 分模式）：
 * - 章節閱讀正文：以 [data-cr-section] 與 [data-cr-item] 追蹤字串鍵（支援零題節與無獨立 topicId 節）
 * - 舊版考點／題目：保留數字 topicId，收合父節底下的子節 offsetParent 是 null，不算
 */
function useTopicScrollSpy(pathname: string): {
  activeId: number | null;
  activeSectionKey: string | null;
  activeItemId: string | null;
} {
  const [state, setState] = useState<{
    activeId: number | null;
    activeSectionKey: string | null;
    activeItemId: string | null;
  }>({ activeId: null, activeSectionKey: null, activeItemId: null });

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const crSections = document.querySelectorAll<HTMLElement>("[data-cr-section]");
      if (crSections.length > 0) {
        let currentSection: HTMLElement | null = null;
        for (const el of crSections) {
          if (el.getBoundingClientRect().top > 140) break;
          if (el.offsetParent !== null) currentSection = el;
        }
        let currentItem: HTMLElement | null = null;
        for (const el of document.querySelectorAll<HTMLElement>("[data-cr-item]")) {
          if (el.getBoundingClientRect().top > 140) break;
          if (el.offsetParent !== null) currentItem = el;
        }
        const activeSectionKey = currentSection?.dataset.crSection ?? null;
        const activeItemId = currentItem?.dataset.crItem ?? null;
        const rawTopic = currentSection?.dataset.readingTopic;
        const activeId = rawTopic && /^\d+$/.test(rawTopic) ? Number(rawTopic) : null;
        setState((prev) =>
          prev.activeId === activeId &&
          prev.activeSectionKey === activeSectionKey &&
          prev.activeItemId === activeItemId
            ? prev
            : { activeId, activeSectionKey, activeItemId },
        );
        return;
      }

      const topicNodes = document.querySelectorAll<HTMLElement>("details[data-topic][id^='topic-']");
      const mapNodes = topicNodes.length
        ? null
        : document.querySelectorAll<HTMLElement>("section[data-map-topic][id^='map-']");
      const nodes = mapNodes ?? topicNodes;
      const prefix = mapNodes ? "map-" : "topic-";
      let current: string | null = null;
      for (const el of nodes) {
        if (el.getBoundingClientRect().top > 140) break;
        if (el.offsetParent !== null) current = el.id;
      }
      // 還沒捲過任何一節時反白第一節(同知識頁)
      current ??= nodes[0]?.id ?? null;
      const activeId = current ? Number(current.slice(prefix.length)) : null;
      setState((prev) =>
        prev.activeId === activeId && prev.activeSectionKey === null && prev.activeItemId === null
          ? prev
          : { activeId, activeSectionKey: null, activeItemId: null },
      );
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
  return state;
}

/** /chapters/123 或 /chapters/123/quiz -> 123 */
function chapterIdFromPath(pathname: string): number | null {
  const m = /^\/chapters\/(\d+)/.exec(pathname);
  return m ? Number(m[1]) : null;
}
