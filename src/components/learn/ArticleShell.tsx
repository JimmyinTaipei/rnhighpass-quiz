"use client";

import {
  Suspense,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useSearchParams } from "next/navigation";
import { BackButton } from "@/components/shell/TitleBack";
import { TocDrawer } from "@/components/shell/TocDrawer";
import { usePreferences } from "@/lib/preferences";
import { isFiltering, parseSittingFilter, type SittingFilter } from "@/lib/sitting-filter";
import { ArticleNotes } from "@/components/notes/TargetNotesDrawer";
import { locateReaderAnchor, selectedAnchor } from "@/lib/reader-anchor";
import { isSiteLinkClick } from "@/lib/use-restore-on-back";
import { TocHeader } from "@/components/shell/TocHeader";
import type { TocNode } from "./toc";

const EMPTY_FILTER: SittingFilter = { from: null, to: null };

interface ArticleContextValue {
  slug: string;
  activeId: string | null;
  isCollapsed: (id: string) => boolean;
  toggle: (id: string) => void;
  expandAll: () => void;
  collapseAll: () => void;
  /** 展開祖先、捲過去、閃一下,並把 #id 寫進網址 */
  reveal: (id: string, opts?: { push?: boolean; instant?: boolean }) => void;
  /** 知識頁考題區目前生效的梯次範圍（網址 from/to ＞ 全域範圍 ＞ 全部） */
  examFilter: SittingFilter;
  /** 使用者是否設定了全域範圍 */
  hasGlobalScope: boolean;
  /** 本頁考題暫時顯示全部歷年 */
  showAllExams: () => void;
  /** 恢復套用全域範圍 */
  restoreExamScope: () => void;
}

const ArticleContext = createContext<ArticleContextValue | null>(null);

export function useArticle() {
  return useContext(ArticleContext);
}

function flatten(nodes: TocNode[], parent: string | null, out: Map<string, string | null>) {
  for (const n of nodes) {
    out.set(n.id, parent);
    flatten(n.children, n.id, out);
  }
  return out;
}

interface ArticleShellProps {
  slug: string;
  toc: TocNode[];
  /** page 模式的左側目錄；panel 模式不顯示 */
  tocTitle?: string;
  tocPanel?: React.ReactNode;
  children: React.ReactNode;
  /**
   * page:知識頁本身，接管視窗捲動(scroll-spy)與網址 #id。
   * panel:在章節頁等處打開的知識面板。面板有自己的捲動區，底下那一頁的
   * 網址 hash 屬於那一頁(如章節頁的 #topic-123)，所以不讀也不寫 hash。
   */
  variant?: "page" | "panel";
  /** panel 模式打開時要定位的段落 id */
  initialId?: string;
}

/**
 * 知識頁的兩欄外框:左目錄 / 右文章。
 * (原本的右欄「相關知識點」已拿掉:內文已有連結,引用關係改放在頁尾「參見」。)
 *
 * 摺疊狀態放這裡而不是各段落自己記:「全部收合」與「跳到某段要先展開祖先」
 * 都需要一個看得到整棵樹的地方。
 */
function UrlSittingSync({ onChange }: { onChange: (filter: SittingFilter) => void }) {
  const sp = useSearchParams();
  const rawFrom = sp.get("from") ?? undefined;
  const rawTo = sp.get("to") ?? undefined;
  useEffect(() => {
    onChange(parseSittingFilter({ from: rawFrom, to: rawTo }));
  }, [rawFrom, rawTo, onChange]);
  return null;
}

export function ArticleShell({
  slug,
  toc,
  tocPanel,
  tocTitle,
  children,
  variant = "page",
  initialId,
}: ArticleShellProps) {
  const isPanel = variant === "panel";
  const prefs = usePreferences();
  const [urlFilter, setUrlFilter] = useState<SittingFilter>(EMPTY_FILTER);
  const [showAllOverride, setShowAllOverride] = useState(false);
  const parentOf = useMemo(() => flatten(toc, null, new Map()), [toc]);

  const handleUrlFilter = useCallback((next: SittingFilter) => {
    setUrlFilter((prev) => (prev.from === next.from && prev.to === next.to ? prev : next));
    setShowAllOverride(false);
  }, []);

  const hasUrlFilter = !isPanel && isFiltering(urlFilter);
  const hasGlobalScope = Boolean(prefs.scope && isFiltering(prefs.scope));
  const examFilter: SittingFilter = showAllOverride
    ? EMPTY_FILTER
    : hasUrlFilter
      ? urlFilter
      : hasGlobalScope
        ? prefs.scope!
        : EMPTY_FILTER;

  const showAllExams = useCallback(() => {
    setShowAllOverride(true);
    if (!isPanel && typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.has("from") || params.has("to")) {
        params.delete("from");
        params.delete("to");
        const qs = params.toString();
        window.history.replaceState(
          null,
          "",
          `${window.location.pathname}${qs ? `?${qs}` : ""}${window.location.hash}`,
        );
        setUrlFilter(EMPTY_FILTER);
      }
    }
  }, [isPanel]);

  const restoreExamScope = useCallback(() => {
    setShowAllOverride(false);
  }, []);
  // 重點摘要預設收合(帶 #summary 進頁時 reveal 會展開)
  const [collapsed, setCollapsed] = useState<Set<string>>(
    () => new Set(toc.some((n) => n.id === "summary") ? ["summary"] : []),
  );
  const [activeId, setActiveId] = useState<string | null>(null);
  const [drawer, setDrawer] = useState(false);

  const ancestorsOf = useCallback(
    (id: string) => {
      const out: string[] = [];
      let p = parentOf.get(id) ?? null;
      while (p) {
        out.push(p);
        p = parentOf.get(p) ?? null;
      }
      return out;
    },
    [parentOf],
  );

  const reveal = useCallback(
    (id: string, opts?: { push?: boolean; instant?: boolean }) => {
      // 「重點摘要 > 國考常考點」併入 #summary，沒有獨立 DOM id，自動導到 #summary
      const targetId =
        !parentOf.has(id) && id === "exam-points" && parentOf.has("summary") ? "summary" : id;
      if (!parentOf.has(targetId)) return;
      setCollapsed((prev) => {
        const next = new Set(prev);
        next.delete(targetId);
        for (const a of ancestorsOf(targetId)) next.delete(a);
        return next;
      });
      setDrawer(false);
      if (opts?.push && !isPanel) history.pushState(null, "", `#${targetId}`);
      // 等兩幀讓展開後的版面算好再捲；panel 模式直接捲面板內捲動容器，不影響底下章節頁位置
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
          const behavior: ScrollBehavior = opts?.instant || reduced ? "auto" : "smooth";
          if (isPanel) {
            const scroller = document.querySelector<HTMLElement>("[data-panel-scroll]");
            const el =
              scroller?.querySelector<HTMLElement>(`#${CSS.escape(targetId)}`) ??
              document.getElementById(targetId);
            if (!el) return;
            if (scroller) {
              const top = Math.max(
                0,
                el.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop - 16,
              );
              scroller.scrollTo({ top, behavior });
            } else {
              el.scrollIntoView({ behavior, block: "start" });
            }
            el.removeAttribute("data-flash");
            void el.offsetWidth;
            el.setAttribute("data-flash", "");
            return;
          }
          const el = document.getElementById(targetId);
          if (!el) return;
          locateReaderAnchor(el);
        });
      });
    },
    [ancestorsOf, parentOf, isPanel],
  );

  // 進頁時若帶 ?s= 或 #id(從別頁的連結過來),展開並定位
  useEffect(() => {
    if (isPanel) {
      const fromPanelHash = () => {
        if (!window.location.pathname.startsWith("/k/")) return;
        const hashId = decodeURIComponent(window.location.hash.slice(1));
        if (hashId) reveal(hashId);
      };
      const target =
        initialId ||
        (window.location.pathname.startsWith("/k/")
          ? decodeURIComponent(window.location.hash.slice(1))
          : "");
      let frame = 0;
      if (target) {
        frame = requestAnimationFrame(() => reveal(target, { instant: true }));
      }
      window.addEventListener("hashchange", fromPanelHash);
      return () => {
        if (frame) cancelAnimationFrame(frame);
        window.removeEventListener("hashchange", fromPanelHash);
      };
    }
    const fromHash = () => {
      const id = decodeURIComponent(location.hash.slice(1));
      if (id) reveal(id);
    };
    // 網址留著先前點目錄的 # 時，瀏覽器返回會跳到那個標題，不是離開時讀到的地方。
    // 離開前拿掉，返回就由瀏覽器還原捲動位置
    const dropHash = (event: MouseEvent) => {
      if (!location.hash || !isSiteLinkClick(event)) return;
      const link = (event.target as Element).closest<HTMLAnchorElement>("a[href]");
      if (link?.pathname !== location.pathname)
        history.replaceState(history.state, "", location.pathname + location.search);
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    document.addEventListener("click", dropHash, true);
    return () => {
      window.removeEventListener("hashchange", fromHash);
      document.removeEventListener("click", dropHash, true);
    };
  }, [reveal, isPanel, initialId]);

  // scroll-spy:最後一個捲過視窗上緣的標題就是「目前段落」
  useEffect(() => {
    // 面板沒有目錄，不需要追蹤目前段落
    if (isPanel) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const headings = document.querySelectorAll<HTMLElement>("[data-kb-heading]");
      let current: string | null = null;
      for (const h of headings) {
        if (h.getBoundingClientRect().top > 140) break;
        if (h.offsetParent !== null) current = h.id;
      }
      setActiveId(selectedAnchor()?.id ?? current ?? headings[0]?.id ?? null);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("reader:located", onScroll);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("reader:located", onScroll);
      window.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [collapsed, isPanel]);

  const value = useMemo<ArticleContextValue>(
    () => ({
      slug,
      activeId,
      isCollapsed: (id) => collapsed.has(id),
      toggle: (id) =>
        setCollapsed((prev) => {
          const next = new Set(prev);
          if (next.has(id)) next.delete(id);
          else next.add(id);
          return next;
        }),
      expandAll: () => setCollapsed(new Set()),
      // 收合全部 = 只留下最上層標題(子段落跟著父段落一起藏起來)
      collapseAll: () => setCollapsed(new Set(toc.map((n) => n.id))),
      reveal,
      examFilter,
      hasGlobalScope,
      showAllExams,
      restoreExamScope,
    }),
    [slug, activeId, collapsed, reveal, toc, examFilter, hasGlobalScope, showAllExams, restoreExamScope],
  );

  const controls = (
    <TocHeader href="/search?scope=knowledge" label="搜尋知識庫"
      onExpand={toc.length ? (open) => open ? value.expandAll() : value.collapseAll() : undefined}>
      <p title={tocTitle} className="flex min-h-(--tap) items-center text-ui font-semibold text-blue-deep">
        <span className="reader-toc-name">{tocTitle}</span>
      </p>
    </TocHeader>
  );
  const content = <ArticleNotes slug={slug} toc={toc}>{children}</ArticleNotes>;
  if (isPanel) {
    return <ArticleContext.Provider value={value}>{content}</ArticleContext.Provider>;
  }

  return (
    <ArticleContext.Provider value={value}>
      <Suspense fallback={null}>
        <UrlSittingSync onChange={handleUrlFilter} />
      </Suspense>
      {/* lg：目錄＋內文兩欄。xl 以上內文欄固定寬度、放在畫面正中央，目錄靠在內文左邊(第三欄留白與第一欄對稱)；<lg 用 MobileTopBar 的返回鍵 */}
      <div className="mx-auto grid w-full max-w-6xl flex-1 gap-6 bg-card px-4 py-6 md:bg-transparent lg:grid-cols-[240px_minmax(0,1fr)] xl:max-w-none xl:grid-cols-[minmax(240px,1fr)_minmax(0,54rem)_minmax(0,1fr)]">
        <aside className="reader-toc hidden lg:block xl:w-[240px] xl:justify-self-end">
          {/* 返回鍵在目錄最上面、跟目錄一起 sticky；目錄很長時只有下面那塊捲動，返回鍵不會捲走 */}
          <div className="sticky top-[calc(var(--desk-bar)+1rem)] flex max-h-[calc(100dvh-2rem-var(--desk-bar))] flex-col">
            <BackButton show="block" className="mb-2" />
            {controls}
            <div className="min-h-0 flex-1 overflow-y-auto pb-10 pr-1">{tocPanel}</div>
          </div>
        </aside>

        <main className="min-w-0">{content}</main>
      </div>

      {/* 窄螢幕:目錄改成底部抽屜(章節頁共用 TocDrawer) */}
      {tocPanel && <TocDrawer reader header={<div className="px-4 pt-2">{controls}</div>} open={drawer} onOpen={() => setDrawer(true)} onClose={() => setDrawer(false)}>
        {tocPanel}
      </TocDrawer>}
    </ArticleContext.Provider>
  );
}
