"use client";

import { useContext, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { BookOpen, ListChecks } from "lucide-react";
import { TocTreeList, type TocTreeItem } from "@/components/learn/ArticleToc";
import { buttonClass } from "@/components/ui/primitives";
import { useViewer } from "@/components/viewer/ViewerProvider";
import { subscribeAuthSync } from "@/lib/auth-sync";
import {
  showChapterOverview,
  groupPracticeIds,
  sameEdition,
  type Manuscript,
  type Passage,
  type ReadingChunk,
  type ReadingSection,
} from "@/lib/chapter-reading/types";
import { savedSectionForItem } from "@/lib/reading-position";
import { topicNumber } from "@/lib/topic-number";
import { useTocNavigation } from "@/components/shell/TocDrawer";
import { locateReaderAnchor } from "@/lib/reader-anchor";
import { ChapterPassage, PassageExpansion } from "./ChapterPassage";
import { ChapterPractice, sectionUrl } from "./ChapterPractice";
import {
  ChapterHeaderToolbar,
  ChapterPassageActions,
  ChapterToolsProvider,
  type ChapterPassageRef,
} from "./ChapterTools";
import { ChapterHash } from "./ReadingControls";
import { ReadingPositionTracker } from "./RestoreOnBack";
import { TopicNavContext } from "./TopicTree";

export function ReadingContents({ sections }: { sections: ReadingSection[] }) {
  const navigate = useTocNavigation();
  const nav = useContext(TopicNavContext);
  const items = useMemo<TocTreeItem[]>(() => {
    const groups = sections.filter((s) => !s.parent);
    const childrenByParent = new Map<string, ReadingSection[]>();
    for (const s of sections) {
      if (!s.parent) continue;
      const list = childrenByParent.get(s.parent) ?? [];
      list.push(s);
      childrenByParent.set(s.parent, list);
    }
    return [
      { id: "cr-intro", href: "#cr-intro", title: "本章重點", children: [] },
      ...groups.map((g, gi) => ({
        id: g.id,
        href: "#" + g.id,
        number: topicNumber(0, gi),
        title: g.title,
        children: (childrenByParent.get(g.key) ?? []).map((c, ci) => ({
          id: c.id,
          href: "#" + c.id,
          number: topicNumber(1, ci),
          title: c.title,
          children: [],
        })),
      })),
    ];
  }, [sections]);

  const activeTocId = useMemo(() => {
    if (nav.activeSectionKey === "intro") return "cr-intro";
    if (nav.activeSectionKey !== null) {
      return sections.find((s) => s.key === nav.activeSectionKey)?.id ?? "cr-intro";
    }
    if (nav.activeId !== null) {
      return sections.find((s) => s.topicId === nav.activeId)?.id ?? "cr-intro";
    }
    return "cr-intro";
  }, [nav.activeSectionKey, nav.activeId, sections]);

  return (
    <TocTreeList
      nodes={items}
      activeId={activeTocId}
      tone="subject"
      onSelect={(node, event) => {
        event.preventDefault();
        navigate(() => {
          history.pushState(null, "", node.href ?? `#${node.id}`);
          window.dispatchEvent(new Event("hashchange"));
          nav.onNavigate?.();
        });
      }}
    />
  );
}

/** 段落標題右側題數跳轉膠囊（外觀比照知識頁 CollapsibleSection），同頁捲動到大節底部題目區 */
function SectionCountPill({
  mainCount,
  crossCount,
  targetId,
}: {
  mainCount: number;
  crossCount: number;
  targetId: string;
}) {
  if (mainCount <= 0 && crossCount <= 0) return null;
  const label = mainCount > 0 ? `${mainCount} 題 ↓` : `跨章 ${crossCount} 題 ↓`;
  const title =
    mainCount > 0
      ? `跳到本節考題區${crossCount > 0 ? `（另有 ${crossCount} 題出自其他章）` : ""}`
      : `跳到本節考題區（另有 ${crossCount} 題出自其他章）`;

  return (
    <button
      type="button"
      title={title}
      onClick={() => {
        const el = document.getElementById(targetId);
        if (!el) return;
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        el.focus({ preventScroll: true });
        el.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
      }}
      className="relative shrink-0 self-center rounded-full bg-fill px-2 py-0.5 text-meta font-medium whitespace-nowrap text-ink tabular-nums transition-colors after:absolute after:-inset-2 after:content-[''] hover:bg-fill-strong"
    >
      {label}
    </button>
  );
}

/**
 * 每個大節底部唯一的題目區：
 * 外觀對齊知識頁「相關考題」框（ExamPresence），含標題「本節考題 N 題」、右側「刷本節考題」按鈕、
 * 同框內「另有 M 題出自其他章」小字連結，以及預設收合的 0～3 題精選練習。
 */
function GroupQuestionBox({
  top,
  practiceIds,
  m,
  query,
  preview,
}: {
  top: ReadingSection;
  practiceIds: string[];
  m: Manuscript;
  query: string;
  preview: boolean;
}) {
  if (!top.main.length && !top.cross.length) return null;
  const Anchor = preview ? "a" : Link;
  const id = top.id + "-questions";
  const quizParams = new URLSearchParams(query);
  quizParams.set("topic", String(top.topicId));
  if (!top.main.length && top.cross.length) quizParams.set("xchap", "1");
  const practiceQuizHref = `/chapters/${m.chapterId}/quiz?${quizParams.toString()}`;

  const crossParams = new URLSearchParams(query);
  crossParams.set("view", "quiz");
  crossParams.set("readFrom", String(top.topicId));
  crossParams.set("xchap", "1");
  const crossHref = `/chapters/${m.chapterId}?${crossParams.toString()}#topic-${top.topicId}`;

  function markReturn() {
    if (preview) return;
    history.replaceState(history.state, "", "#" + id);
  }

  return (
    <section
      id={id}
      tabIndex={-1}
      aria-label={`${top.title}考題`}
      data-group-questions={top.key}
      className="mt-6 scroll-mt-24 rounded-card border border-line bg-card p-4 md:border-0 md:bg-page"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <p className="flex items-baseline gap-1.5">
          <span className="text-ui text-ink">本節考題</span>
          <span className="text-display font-bold tabular-nums text-subj-deep">
            {top.main.length.toLocaleString("zh-TW")}
          </span>
          <span className="text-ui text-ink">題</span>
        </p>
        <Anchor
          {...(preview ? {} : { prefetch: false })}
          href={practiceQuizHref}
          onClick={markReturn}
          className={buttonClass({ variant: "subject", size: "md" })}
        >
          <ListChecks size={15} aria-hidden />
          刷本節考題
        </Anchor>
      </div>

      {top.cross.length > 0 && (
        <p className="mt-1.5 text-meta text-ink-muted">
          另有{" "}
          <Anchor
            {...(preview ? {} : { prefetch: false })}
            href={crossHref}
            onClick={markReturn}
            className="font-medium text-subj-deep hover:underline"
          >
            {top.cross.length.toLocaleString("zh-TW")} 題出自其他章
          </Anchor>
        </p>
      )}

      {practiceIds.length > 0 && (
        <ChapterPractice
          preview={preview}
          stamp={m}
          groupKey={top.key}
          groupId={top.id}
          practiceIds={practiceIds}
          className="mt-3 mb-0"
        />
      )}
    </section>
  );
}

function inlineBlockOf(s: ReadingSection, blocks: Passage[]): Passage | null {
  if (blocks.length !== 1) return null;
  const b = blocks[0];
  if (b.back || !b.content || (!b.content.children.length && !b.parts?.length)) return null;
  return s.title === b.title || s.title.includes(b.title) ? b : null;
}

function Group({
  chunk,
  m,
  query,
  order,
  preview,
}: {
  preview: boolean;
  chunk: ReadingChunk;
  m: Manuscript;
  query: string;
  order: number;
}) {
  const sections = m.sections.filter((s) => s.group === chunk.key);
  const top = sections[0];
  const topInline = chunk.rows[0] ? inlineBlockOf(top, chunk.rows[0].blocks) : null;
  const questionsId = top.id + "-questions";
  const practiceIds = useMemo(() => groupPracticeIds(sections, top.key, 3), [sections, top.key]);

  return (
    <section
      id={top.id}
      data-cr-section={top.key}
      data-reading-topic={top.topicId}
      tabIndex={-1}
      className="mt-10 scroll-mt-24"
    >
      <div className="group/heading mb-4 flex items-start justify-between gap-2 border-b border-line pb-3">
        <h2 className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2 gap-y-1 text-title font-bold text-subj-deep">
          <span>
            <span className="tabular-nums">{topicNumber(0, order)}</span>
            {top.title}
          </span>
          <SectionCountPill
            mainCount={top.main.length}
            crossCount={top.cross.length}
            targetId={questionsId}
          />
        </h2>
        {topInline && (
          <ChapterPassageActions
            source={topInline.source}
            title={topInline.title}
            articleTitle={topInline.articleTitle}
          />
        )}
      </div>

      {chunk.rows.map((row, i) => {
        const s = sections[i];
        const single = sections.length === 2 && top.title === s.title;
        const inlineBlock = i === 0 ? topInline : !single ? inlineBlockOf(s, row.blocks) : null;
        return (
          <div
            key={row.key}
            id={i ? s.id : undefined}
            data-shared-heading={i && single ? "" : undefined}
            data-cr-section={i ? s.key : undefined}
            data-reading-topic={i ? s.topicId : undefined}
            tabIndex={i ? -1 : undefined}
            className={i ? "mt-6 scroll-mt-24" : ""}
          >
            {!!i && !single && (
              <div className="group/heading mb-2 flex items-start justify-between gap-2">
                <h3 className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2 gap-y-1 text-body font-bold text-subj-deep">
                  <span>
                    <span className="mr-1 tabular-nums">{topicNumber(1, i - 1)}</span>
                    {s.title}
                  </span>
                  <SectionCountPill
                    mainCount={s.main.length}
                    crossCount={s.cross.length}
                    targetId={questionsId}
                  />
                </h3>
                {inlineBlock && (
                  <ChapterPassageActions
                    source={inlineBlock.source}
                    title={inlineBlock.title}
                    articleTitle={inlineBlock.articleTitle}
                  />
                )}
              </div>
            )}
            {row.transition.map((line, j) => (
              <p key={j}>{line.text}</p>
            ))}
            {row.blocks.map((b) => (
              <ChapterPassage
                key={b.wrapper ?? b.id ?? b.source}
                block={b}
                anchors={m.anchors}
                preview={preview}
                inline={inlineBlock === b}
              />
            ))}
            {row.extensions.map((e) => (
              <a
                key={e.source}
                className="block text-ui text-subj-deep hover:underline"
                href={"/learn/" + e.source}
              >
                延伸閱讀 · {e.title}
              </a>
            ))}
          </div>
        );
      })}

      <GroupQuestionBox
        top={top}
        practiceIds={practiceIds}
        m={m}
        query={query}
        preview={preview}
      />
    </section>
  );
}

function collectPassages(chunks: ReadingChunk[]): ChapterPassageRef[] {
  const seen = new Set<string>();
  const out: ChapterPassageRef[] = [];
  const walk = (block: Passage) => {
    if (!block.back && block.content && (block.content.children.length > 0 || block.parts?.length)) {
      if (!seen.has(block.source)) {
        seen.add(block.source);
        out.push({ source: block.source, title: block.title, articleTitle: block.articleTitle });
      }
    }
    block.parts?.forEach(walk);
  };
  for (const chunk of chunks) {
    for (const row of chunk.rows) {
      row.blocks.forEach(walk);
    }
  }
  return out;
}

function focusHash(m: Manuscript) {
  let hash: string;
  try {
    hash = decodeURIComponent(location.hash.slice(1));
  } catch {
    return true;
  }
  if (!hash) return true;
  const map = /^map-(\d+)$/.exec(hash);
  if (map) hash = m.sections.find((s) => String(s.topicId) === map[1])?.id ?? "";
  if (hash !== "cr-intro" && !hash.startsWith("cr-" + m.chapterId + "-")) return true;
  const node = document.getElementById(hash);
  if (!node) return false;
  for (let el: HTMLElement | null = node; el; el = el.parentElement) {
    if (el instanceof HTMLDetailsElement) el.open = true;
    if (el.hasAttribute("data-cr-collapsed")) el.dispatchEvent(new Event("cr:expand"));
  }
  requestAnimationFrame(() => {
    if (!node.isConnected) return;
    if (hash.endsWith("-questions")) {
      node.focus({ preventScroll: true });
      node.scrollIntoView({ block: "center" });
    } else locateReaderAnchor(node);
  });
  return true;
}

export function ChapterReader({
  manifest: m,
  first,
  title,
  query,
  mainCount,
  crossCount,
  examActions,
  children,
  preview,
  subjectId,
  subjectName,
}: {
  preview: boolean;
  subjectId: string;
  subjectName: string;
  manifest: Manuscript;
  first: ReadingChunk;
  title: string;
  query: string;
  mainCount: number;
  crossCount: number;
  examActions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const viewer = useViewer();
  const root = useRef<HTMLDivElement>(null);
  const [expansion, setExpansion] = useState({ open: true });
  useEffect(() => {
    const el = root.current;
    const toggle = (event: Event) => setExpansion({ open: (event as CustomEvent<boolean>).detail });
    el?.addEventListener("cr:toggle-all", toggle);
    return () => el?.removeEventListener("cr:toggle-all", toggle);
  }, []);
  const [notice, setNotice] = useState("");
  const [chunks, setChunks] = useState([first]);
  const [failed, setFailed] = useState(false);
  const sentinel = useRef<HTMLDivElement>(null);
  const next = m.sections.filter((s) => !s.parent)[chunks.length]?.key;
  const targeting = useRef(true);
  const passages = useMemo(() => collectPassages(chunks), [chunks]);

  useEffect(() => {
    function rememberSource(event: MouseEvent) {
      if (!(event.target instanceof Element) || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const link = event.target.closest<HTMLAnchorElement>("[data-source-slug] a");
      if (!link || link.getAttribute("href")?.startsWith("#")) return;
      const block = link.closest<HTMLElement>("[data-source-slug]")?.querySelector<HTMLElement>("[id]");
      if (block?.id) history.replaceState(history.state, "", "#" + block.id);
    }
    document.addEventListener("click", rememberSource);
    if (!preview) return () => document.removeEventListener("click", rememberSource);
    const hide = () => {
      document.querySelector<HTMLElement>("[data-chapter-reading-preview]")?.setAttribute("hidden", "");
    };
    const reload = () => {
      hide();
      location.reload();
    };
    const show = (e: PageTransitionEvent) => {
      if (e.persisted) reload();
    };
    const unsubscribe = subscribeAuthSync(reload);
    const revalidate = async () => {
      if (document.visibilityState !== "visible") return;
      const response = await fetch(sectionUrl(m, first.key) + "&check=1", { cache: "no-store" }).catch(() => null);
      if (response?.status === 404) reload();
    };
    document.addEventListener("visibilitychange", revalidate);
    window.addEventListener("pagehide", hide);
    window.addEventListener("pageshow", show);
    return () => {
      window.removeEventListener("pagehide", hide);
      window.removeEventListener("pageshow", show);
      document.removeEventListener("visibilitychange", revalidate);
      document.removeEventListener("click", rememberSource);
      unsubscribe();
    };
  }, [m, first.key, preview]);

  useEffect(() => {
    const controller = new AbortController();
    let loading = false;
    async function load() {
      if (!next || failed || loading) return;
      loading = true;
      try {
        const response = await fetch(sectionUrl(m, next, preview), { cache: "no-store", signal: controller.signal });
        if (!response.ok) throw new Error();
        const chunk: ReadingChunk = await response.json();
        if (!sameEdition(m, chunk) || chunk.key !== next) throw new Error();
        if (!controller.signal.aborted) setChunks((prev) => [...prev, chunk]);
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      }
    }
    function navigate() {
      targeting.current = !focusHash(m);
      if (!targeting.current) return;
      if (next) {
        void load();
        return;
      }
      if (preview || viewer.loading) return;
      const key = savedSectionForItem(viewer.userId ?? "guest", m.chapterId, decodeURIComponent(location.hash.slice(1)));
      const section = m.sections.find((s) => s.key === key);
      const id = section?.id ?? "cr-intro";
      history.replaceState(history.state, "", "#" + id);
      targeting.current = false;
      setNotice(section ? "原段落已調整，已回到該節開頭。" : "找不到原閱讀位置，已回到章首。");
      focusHash(m);
    }
    const frame = requestAnimationFrame(() => {
      if (targeting.current) navigate();
    });
    window.addEventListener("hashchange", navigate);
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) void load();
      },
      { rootMargin: "600px" },
    );
    if (sentinel.current) observer.observe(sentinel.current);
    return () => {
      controller.abort();
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", navigate);
    };
  }, [m, next, failed, preview, viewer.loading, viewer.userId]);

  const Anchor = preview ? "a" : Link;

  return (
    <ChapterToolsProvider preview={preview} passages={passages}>
      <div
        ref={root}
        data-chapter-reading=""
        data-chapter-reading-preview={preview ? "ready" : undefined}
        className="min-w-0"
      >
        {!preview && (
          <>
            <ChapterHash view="reading" />
            {notice && (
              <p role="status" className="text-ui text-ink-muted">
                {notice}
              </p>
            )}
            <ReadingPositionTracker
              manifest={m}
              subjectId={subjectId}
              label={subjectName + " " + title}
              query={query}
              targeting={targeting}
            />
          </>
        )}
        <header>
          {/* 12-20 使用者：章名與旗子、筆記、星星同一行（與知識頁不同），「考點總覽」放星星下方；章節頁內容公開後拿掉考點總覽連結 */}
          <div className="mb-4 flex items-start justify-between gap-3">
            <h1 className="flex min-w-0 flex-1 items-center gap-2 text-hero font-bold text-subj-deep">
              <BookOpen aria-hidden className="shrink-0 text-subj-accent" />
              <span className="min-w-0">{title}</span>
            </h1>
            <div className="flex shrink-0 flex-col items-end gap-1">
              <ChapterHeaderToolbar chapterId={m.chapterId} title={title} className="" />
              {showChapterOverview(m.status, preview) && (
                <a
                  href={"?view=map&legacy=1" + (query && "&" + query)}
                  className={buttonClass({ variant: "plain", size: "md", className: "mr-4 text-subj-deep" })}
                >
                  考點總覽
                </a>
              )}
            </div>
          </div>
          {preview && (
            <p className="mb-4 flex flex-wrap items-baseline gap-x-3 rounded-btn bg-warning-bg px-3 py-2 text-meta text-warning-ink">
              <span>
                DEV 預覽 · {{ draft: "草稿", review: "待審", approved: "已審" }[m.status]} v{m.version}
              </span>
              <span>預覽不寫入帳號與本機紀錄</span>
            </p>
          )}
          {children}
          <section
            aria-label="本章考題"
            data-chapter-exam-box=""
            className="mb-4 rounded-card border border-line bg-card p-4 md:border-0 md:bg-page"
          >
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
              <p className="flex items-baseline gap-1.5">
                <span className="text-ui text-ink">本章考題</span>
                <span className="text-display font-bold tabular-nums text-subj-deep">
                  {mainCount.toLocaleString("zh-TW")}
                </span>
                <span className="text-ui text-ink">題</span>
              </p>
              <div className="flex flex-wrap items-center gap-2">
                {examActions}
                <Anchor
                  {...(preview ? {} : { prefetch: false })}
                  href={"?view=quiz" + (query && "&" + query)}
                  className={buttonClass({ variant: "soft", size: "md" })}
                >
                  <ListChecks size={15} aria-hidden />
                  看考題
                </Anchor>
              </div>
            </div>
            {crossCount > 0 && (
              <p className="mt-1 text-meta text-ink-muted">
                另有 {crossCount.toLocaleString("zh-TW")} 題跨章收錄
              </p>
            )}
          </section>
        </header>
        <section
          id="cr-intro"
          data-cr-section="intro"
          tabIndex={-1}
          className="scroll-mt-24 rounded-card bg-subj-light/60 px-4 py-4 sm:px-5"
        >
          <h2 className="mb-2 font-bold text-subj-ink">本章重點</h2>
          <ul className="list-disc space-y-2 pl-5 text-ui leading-relaxed marker:text-subj-deep">
            {m.intro.map((line, i) => (
              <li key={i}>{line.text}</li>
            ))}
          </ul>
        </section>
        <PassageExpansion.Provider value={expansion}>
          {chunks.map((chunk, i) => (
            <Group preview={preview} key={chunk.key} chunk={chunk} order={i} m={m} query={query} />
          ))}
        </PassageExpansion.Provider>
        {next && (
          <div ref={sentinel} className="my-6 text-ui text-ink-muted">
            {failed ? (
              <p role="alert">
                下一節載入失敗。
                <button
                  type="button"
                  className="p-2 text-subj-deep underline"
                  onClick={() => {
                    targeting.current = true;
                    setFailed(false);
                  }}
                >
                  重試
                </button>
                <a href="?view=map&legacy=1" className="underline">
                  回考點總覽
                </a>{" "}
                ·{" "}
                <a href="?view=quiz" className="underline">
                  看考題
                </a>
              </p>
            ) : (
              "正在載入下一節…"
            )}
          </div>
        )}
      </div>
    </ChapterToolsProvider>
  );
}
