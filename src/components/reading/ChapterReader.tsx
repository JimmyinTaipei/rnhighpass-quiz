"use client";

import { useContext, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, ListChecks } from "lucide-react";
import { buttonClass } from "@/components/ui/primitives";
import { useViewer } from "@/components/viewer/ViewerProvider";
import { subscribeAuthSync } from "@/lib/auth-sync";
import { sameEdition, type Manuscript, type Passage, type ReadingChunk, type ReadingSection } from "@/lib/chapter-reading/types";
import { questionCountText } from "@/lib/question-sets";
import { savedSectionForItem } from "@/lib/reading-position";
import { topicNumber } from "@/lib/topic-number";
import { ChapterPassage } from "./ChapterPassage";
import { ChapterPractice, sectionUrl } from "./ChapterPractice";
import { ChapterFavoriteButton, ChapterPassageActions, ChapterToolsProvider } from "./ChapterTools";
import { ChapterHash } from "./ReadingControls";
import { ReadingPositionTracker } from "./RestoreOnBack";
import { TopicNavContext } from "./TopicTree";

export function ReadingContents({ sections }: { sections: ReadingSection[] }) {
  const nav = useContext(TopicNavContext);
  const groups = sections.filter(s => !s.parent);
  return <ol className="space-y-1 text-ui">
    <li><a href="#cr-intro" onClick={nav.onNavigate} className="block rounded-btn px-2 py-2 font-semibold text-subj-deep hover:bg-hover">本章重點</a></li>
    {sections.map(s => {
      const active = nav.activeSectionKey !== null ? nav.activeSectionKey === s.key : nav.activeId === s.topicId;
      return <li key={s.key}>
        <a href={"#" + s.id} onClick={nav.onNavigate} aria-current={active ? "location" : undefined}
          className={`block rounded-btn py-1.5 pr-2 hover:bg-hover ${active ? "bg-subj-light text-subj-ink" : s.parent ? "text-ink-muted" : "text-strong"} ${s.parent ? "pl-5 text-meta" : "mt-2 pl-2 font-semibold"}`}>
          {!s.parent && topicNumber(0, groups.indexOf(s))}{s.title}
        </a>
      </li>;
    })}
  </ol>;
}

function QuizLinks({ section: s, m, query, preview }: { preview: boolean; section: ReadingSection; m: Manuscript; query: string }) {
  if (!s.main.length && !s.cross.length) return null;
  const cross = s.parent ? "#topic-" + s.topicId + "-cross" : "#topic-" + s.topicId;
  const base = `/chapters/${m.chapterId}?view=quiz&readFrom=${s.topicId}${query ? "&" + query : ""}`;
  const id = s.id + "-questions";
  const Anchor = preview ? "a" : Link;
  const crossBase = new URLSearchParams(query).has("xchap") ? base : base + "&xchap=1";
  // 只保留公開的定位錨點，不把作答、範圍外內容或捲動紀錄存到裝置。
  function markReturn() {
    history.replaceState(history.state, "", "#" + id);
  }
  return <div id={id} tabIndex={-1} className="mt-2 flex scroll-mt-24 flex-wrap items-center justify-end gap-x-4 text-ui text-subj-deep">
    {s.main.length > 0 && <Anchor {...(preview ? {} : { prefetch: false })} className="inline-flex items-center gap-1 py-2 font-semibold hover:underline" onClick={markReturn}
      href={base + "#topic-" + s.topicId}>本節 {questionCountText("S9", s.main.length)}<ArrowRight size={15} aria-hidden /></Anchor>}
    {s.cross.length > 0 && <Anchor {...(preview ? {} : { prefetch: false })} className="inline-flex items-center gap-1 py-2 hover:underline" onClick={markReturn}
      href={crossBase + cross}>{s.main.length ? "另有跨章" : "看跨章"} {questionCountText("S9", s.cross.length)}<ArrowRight size={15} aria-hidden /></Anchor>}
  </div>;
}

function inlineBlockOf(s: ReadingSection, blocks: Passage[]): Passage | null {
  if (blocks.length !== 1) return null;
  const b = blocks[0];
  if (b.back || !b.content || (!b.content.children.length && !b.parts?.length)) return null;
  return s.title === b.title || s.title.includes(b.title) ? b : null;
}

function Group({ chunk, m, query, order, preview }: { preview: boolean; chunk: ReadingChunk; m: Manuscript; query: string; order: number }) {
  const sections = m.sections.filter(s => s.group === chunk.key);
  const top = sections[0];
  const topInline = chunk.rows[0] ? inlineBlockOf(top, chunk.rows[0].blocks) : null;
  // 子節涵蓋大節的所有題時，頁尾只留一組入口。
  const separateTotal = !sections.slice(1).some(s => s.main.length === top.main.length && s.cross.length === top.cross.length);
  return <section id={top.id} data-cr-section={top.key} data-reading-topic={top.topicId} tabIndex={-1} className="mt-10 scroll-mt-24">
    <div className="mb-4 flex items-center justify-between gap-2 border-b border-line pb-3">
      <h2 className="min-w-0 flex-1 text-title font-bold text-subj-deep">
        {topicNumber(0, order)}{top.title}
      </h2>
      {topInline && (
        <ChapterPassageActions
          source={topInline.source}
          title={topInline.title}
          articleTitle={topInline.articleTitle}
          preview={preview}
        />
      )}
    </div>
    {chunk.rows.map((row, i) => {
      const s = sections[i];
      const single = sections.length === 2 && top.title === s.title;
      const inlineBlock = i === 0 ? topInline : !single ? inlineBlockOf(s, row.blocks) : null;
      return <div key={row.key} id={i ? s.id : undefined} data-cr-section={i ? s.key : undefined} data-reading-topic={i ? s.topicId : undefined}
        tabIndex={i ? -1 : undefined} className={i ? "mt-6 scroll-mt-24" : ""}>
        {!!i && !single && (
          <div className="mb-2 flex items-center justify-between gap-2">
            <h3 className="min-w-0 flex-1 text-body font-bold text-strong">{s.title}</h3>
            {inlineBlock && (
              <ChapterPassageActions
                source={inlineBlock.source}
                title={inlineBlock.title}
                articleTitle={inlineBlock.articleTitle}
                preview={preview}
              />
            )}
          </div>
        )}
        {row.transition.map((line, j) => <p key={j}>{line.text}</p>)}
        {row.blocks.map(b => <ChapterPassage key={b.wrapper ?? b.id ?? b.source} block={b} anchors={m.anchors}
          preview={preview} inline={inlineBlock === b} />)}
        {row.extensions.map(e => <a key={e.source} className="block text-ui text-subj-deep hover:underline" href={"/learn/" + e.source}>延伸閱讀 · {e.title}</a>)}
        {!!s.practiceIds.length && <ChapterPractice preview={preview} section={s} stamp={m} />}
        {!!i && <QuizLinks preview={preview} section={s} m={m} query={query} />}
      </div>;
    })}
    {separateTotal && <QuizLinks preview={preview} section={top} m={m} query={query} />}
  </section>;
}

function focusHash(m: Manuscript) {
  let hash: string;
  try { hash = decodeURIComponent(location.hash.slice(1)); } catch { return true; }
  if (!hash) return true;
  const map = /^map-(\d+)$/.exec(hash);
  if (map) hash = m.sections.find(s => String(s.topicId) === map[1])?.id ?? "";
  if (hash !== "cr-intro" && !hash.startsWith("cr-" + m.chapterId + "-")) return true;
  const node = document.getElementById(hash);
  if (!node) return false;
  for (let el: HTMLElement | null = node; el; el = el.parentElement) {
    if (el instanceof HTMLDetailsElement) el.open = true;
    if (el.hasAttribute("data-cr-collapsed")) el.dispatchEvent(new Event("cr:expand"));
  }
  if (!node.hasAttribute("tabindex")) node.tabIndex = -1;
  node.focus({ preventScroll: true });
  node.scrollIntoView({ block: hash.endsWith("-questions") ? "center" : "start" });
  return true;
}

export function ChapterReader({ manifest: m, first, title, query, children, preview, subjectId, subjectName }: {
  preview: boolean; subjectId: string; subjectName: string;
  manifest: Manuscript; first: ReadingChunk; title: string; query: string; children: React.ReactNode;
}) {
  const viewer = useViewer();
  const [notice, setNotice] = useState("");
  const [chunks, setChunks] = useState([first]);
  const [failed, setFailed] = useState(false);
  const sentinel = useRef<HTMLDivElement>(null);
  const next = m.sections.filter(s => !s.parent)[chunks.length]?.key;
  const targeting = useRef(true);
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
    const hide = () => { document.querySelector<HTMLElement>("[data-chapter-reading-preview]")?.setAttribute("hidden", ""); };
    const reload = () => { hide(); location.reload(); };
    const show = (e: PageTransitionEvent) => { if (e.persisted) reload(); };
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
        if (!controller.signal.aborted) setChunks(prev => [...prev, chunk]);
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      }
    }
    function navigate() {
      targeting.current = !focusHash(m);
      if (!targeting.current) return;
      if (next) { void load(); return; }
      if (preview || viewer.loading) return;
      const key = savedSectionForItem(viewer.userId ?? "guest", m.chapterId, decodeURIComponent(location.hash.slice(1)));
      const section = m.sections.find(s => s.key === key);
      const id = section?.id ?? "cr-intro";
      history.replaceState(history.state, "", "#" + id);
      targeting.current = false;
      setNotice(section ? "原段落已調整，已回到該節開頭。" : "找不到原閱讀位置，已回到章首。");
      focusHash(m);
    }
    const frame = requestAnimationFrame(() => { if (targeting.current) navigate(); });
    window.addEventListener("hashchange", navigate);
    const observer = new IntersectionObserver(entries => {
      if (entries.some(e => e.isIntersecting)) void load();
    }, { rootMargin: "600px" });
    if (sentinel.current) observer.observe(sentinel.current);
    return () => {
      controller.abort();
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", navigate);
    };
  }, [m, next, failed, preview, viewer.loading, viewer.userId]);

  const Anchor = preview ? "a" : Link;
  return <ChapterToolsProvider preview={preview}>
    <div data-chapter-reading-preview={preview ? "ready" : undefined} className="min-w-0">
      {!preview && <>
        <ChapterHash view="reading" />
        {notice && <p role="status" className="text-ui text-ink-muted">{notice}</p>}
        <ReadingPositionTracker manifest={m} subjectId={subjectId} label={subjectName + " " + title} query={query} targeting={targeting} />
      </>}
      <header>
        <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <h1 className="flex min-w-0 flex-1 items-center gap-2 text-hero font-bold text-subj-deep">
            <BookOpen aria-hidden className="shrink-0 text-subj-accent" />
            <span className="min-w-0">{title}</span>
          </h1>
          <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 self-end sm:self-auto">
            <ChapterFavoriteButton chapterId={m.chapterId} preview={preview} />
            <Anchor
              {...(preview ? {} : { prefetch: false })}
              href={"?view=map&legacy=1" + (query && "&" + query)}
              className={buttonClass({ variant: "plain", size: "md" })}
            >
              舊考點
            </Anchor>
            <Anchor
              {...(preview ? {} : { prefetch: false })}
              href={"?view=quiz" + (query && "&" + query)}
              className={buttonClass({ variant: "subject", size: "md" })}
            >
              <ListChecks size={15} aria-hidden />
              看考題
            </Anchor>
          </div>
        </div>
        {preview && <p className="mb-4 flex flex-wrap items-baseline gap-x-3 rounded-btn bg-warning-bg px-3 py-2 text-meta text-warning-ink">
          <span>DEV 預覽 · {{ draft: "草稿", review: "待審", approved: "已審" }[m.status]} v{m.version}</span><span>預覽不寫入帳號與本機紀錄</span>
        </p>}
        {children}
      </header>
      <section id="cr-intro" tabIndex={-1} className="scroll-mt-24 rounded-card bg-subj-light/60 px-4 py-4 sm:px-5">
        <h2 className="mb-2 font-bold text-subj-ink">本章重點</h2>
        <ul className="list-disc space-y-2 pl-5 text-ui leading-relaxed marker:text-subj-deep">
          {m.intro.map((line, i) => <li key={i}>{line.text}</li>)}
        </ul>
      </section>
      {chunks.map((chunk, i) => <Group preview={preview} key={chunk.key} chunk={chunk} order={i} m={m} query={query} />)}
      {next && <div ref={sentinel} className="my-6 text-ui text-ink-muted">
        {failed ? <p role="alert">下一節載入失敗。
          <button type="button" className="p-2 text-subj-deep underline" onClick={() => { targeting.current = true; setFailed(false); }}>重試</button>
          <a href="?view=map&legacy=1" className="underline">回舊考點</a> · <a href="?view=quiz" className="underline">看考題</a>
        </p> : "正在載入下一節…"}
      </div>}
    </div>
  </ChapterToolsProvider>;
}
