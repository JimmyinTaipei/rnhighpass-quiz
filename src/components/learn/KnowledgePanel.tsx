"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { ArrowUpRight, Maximize2, X } from "lucide-react";
import { lockScroll } from "@/components/ui/overlays";
import { IconButton, LinkButton, Spinner } from "@/components/ui/primitives";
import { EASE_DRAWER, EASE_OUT } from "@/lib/motion";

interface KnowledgePanelProps {
  title: string;
  slug: string;
  children: React.ReactNode;
}

// iOS sheet 的手感：有一點彈性但不晃
const SPRING = { type: "spring", stiffness: 420, damping: 40, mass: 0.9 } as const;
// 退場比進場快，走同一條路回去
const EXIT = { duration: 0.2, ease: EASE_DRAWER } as const;
// 手機底部面板一開始升到畫面的一半（36-7）
const HALF_RATIO = 0.5;
// 放開時依速度往前推估落點（秒），再吸到最近的停點（全開／一半／關閉）
const PROJECT_SECONDS = 0.2;

/** 面板「完整頁面」連到的知識頁；?s=<段落> 時帶錨點 */
function useFullHref(slug: string) {
  const section = useSearchParams().get("s");
  return `/learn/${slug}${section ? `#${encodeURIComponent(section)}` : ""}`;
}

/** 開著時：Esc 關閉、鎖住底下頁面捲動、焦點移進面板 */
function usePanelBasics(panelRef: React.RefObject<HTMLDivElement | null>, onEscape: () => void) {
  const escRef = useRef(onEscape);
  useEffect(() => {
    escRef.current = onEscape;
  });
  useEffect(() => {
    const prevFocus = document.activeElement;
    const panel = panelRef.current;
    const background = document.querySelectorAll<HTMLElement>("[data-panel-background]");
    const changed = [...background].filter(el => !el.inert && !el.contains(panel));
    for (const el of changed) el.inert = true;
    panel?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (!panel || e.defaultPrevented || document.querySelector("dialog[open]")) return;
      if (e.key === "Tab") {
        const controls = [...panel.querySelectorAll<HTMLElement>("a[href],button,input,select,textarea,[tabindex],[contenteditable=true]")]
          .filter(el => el.tabIndex >= 0 && !el.matches(":disabled") && el.getClientRects().length && !el.closest("[inert]"));
        const first = controls[0] ?? panel;
        const last = controls.at(-1) ?? panel;
        const current = document.activeElement;
        if (!panel.contains(current) || current === panel || current === (e.shiftKey ? first : last)) {
          e.preventDefault();
          (e.shiftKey ? last : first).focus();
        }
      }
      if (e.key === "Escape") {
        e.preventDefault();
        escRef.current();
      }
    };
    window.addEventListener("keydown", onKey);
    const unlock = lockScroll();
    return () => {
      window.removeEventListener("keydown", onKey);
      unlock();
      for (const el of changed) el.inert = false;
      if (
        prevFocus instanceof HTMLElement &&
        prevFocus.isConnected &&
        prevFocus !== document.body &&
        prevFocus !== document.documentElement
      ) {
        prevFocus.focus({ preventScroll: true });
      }
    };
  }, [panelRef]);
}

/** 內容等開場動畫播完才掛上（36-9：先開彈窗再載入內容，不跟動畫搶） */
function PanelBody({ ready, children }: { ready: boolean; children: React.ReactNode }) {
  return ready ? children : <KnowledgePanelLoading />;
}

const WIDE_QUERY = "(min-width: 768px)";

function subscribeWide(onChange: () => void) {
  const mq = window.matchMedia(WIDE_QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

const getWide = () => window.matchMedia(WIDE_QUERY).matches;
const getWideOnServer = () => false;

export function KnowledgePanelLoading() {
  return (
    <div className="flex items-center gap-2 px-5 py-6 text-ui text-ink-muted">
      <Spinner label="載入中" /> 載入中…
    </div>
  );
}

/**
 * 知識面板的外框（內容由 ArticleView 提供，與知識頁相同）。
 *
 * - md 以上（電腦、iPad）：置中彈窗，外觀與寬度跟比較表彈窗（TableModalLink）一樣（36-9）
 * - 手機：底部面板，一開始升到一半；往上拉（或在內容上往上滑）全開，往下滑關閉；關閉鈕在右上（36-7）
 *
 * 關閉 = router.back()：面板有自己的網址（/k/<slug>），返回鍵也會關掉它。
 * 點關閉或背景時先播退場再 router.back()；Esc 直接關、不播動畫。
 *
 * 外層依目前路徑決定要不要顯示面板：當使用者從面板點連結離開 `/k/...` 時立即卸載，
 * 保留正確的 HTTP 404 與平滑的導航收合（取代舊的根層 catch-all，避免 Soft-404）。
 */
export function KnowledgePanel(props: KnowledgePanelProps) {
  const pathname = usePathname();
  // 面板只在站內換頁時於瀏覽器端渲染（直接開 /k 會轉到知識頁）；開著時旋轉 iPad、拉視窗越過 768px 也會換成彈窗／底部面板
  const wide = useSyncExternalStore(subscribeWide, getWide, getWideOnServer);
  if (!pathname.startsWith("/k/")) return null;
  return wide ? <CenterPanel key={pathname} {...props} /> : <BottomPanel key={pathname} {...props} />;
}

// ---------- 電腦／iPad：置中彈窗 ----------

function CenterPanel({ title, slug, children }: KnowledgePanelProps) {
  const router = useRouter();
  const reduce = useReducedMotion();
  const fullHref = useFullHref(slug);
  const panelRef = useRef<HTMLDivElement>(null);
  const [closing, setClosing] = useState(false);
  const [ready, setReady] = useState(Boolean(reduce));
  usePanelBasics(panelRef, () => router.back());

  const hidden = reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96 };
  const close = async () => {
    if (closing || !panelRef.current) return;
    setClosing(true);
    await animate(panelRef.current, hidden, { duration: 0.15, ease: EASE_OUT });
    router.back();
  };

  return (
    <>
      <motion.button
        type="button"
        tabIndex={-1}
        aria-label="關閉知識面板"
        onClick={close}
        className="fixed inset-0 z-40 cursor-default bg-(--scrim)"
        initial={{ opacity: 0 }}
        animate={{ opacity: closing ? 0 : 1 }}
        transition={{ duration: 0.2 }}
      />
      <div className="pointer-events-none fixed inset-x-0 top-(--chrome-top) bottom-0 z-50 flex items-center justify-center p-4">
        <motion.div
          ref={panelRef}
          tabIndex={-1}
          role="dialog"
          aria-modal
          aria-label={title}
          className="on-white pointer-events-auto flex h-full max-h-[calc(100dvh-var(--chrome-top)-2rem)] w-full max-w-5xl flex-col overflow-hidden rounded-card border border-line bg-card text-ink shadow-pop outline-none"
          initial={hidden}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.18, ease: EASE_OUT }}
          onAnimationComplete={() => setReady(true)}
        >
          <div className="flex shrink-0 items-start justify-between gap-3 border-b border-line p-4">
            <h2 className="min-w-0 flex-1 text-title font-bold text-deep">{title}</h2>
            <IconButton label="關閉" onClick={close}>
              <X size={20} aria-hidden />
            </IconButton>
          </div>
          <div data-panel-scroll="" className="min-h-0 flex-1 overflow-y-auto overscroll-contain pt-4">
            <PanelBody ready={ready}>{children}</PanelBody>
          </div>
          <div className="flex shrink-0 justify-end border-t border-line p-4">
            <LinkButton href={fullHref} variant="plain" iconEnd={ArrowUpRight}>
              看完整頁面
            </LinkButton>
          </div>
        </motion.div>
      </div>
    </>
  );
}

// ---------- 手機：底部面板（一半／全開兩個停點） ----------

type Detent = "half" | "full";

function BottomPanel({ title, slug, children }: KnowledgePanelProps) {
  const router = useRouter();
  const reduce = useReducedMotion();
  const fullHref = useFullHref(slug);
  const panelRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [detent, setDetent] = useState<Detent>("half");
  const detentRef = useRef<Detent>("half");
  const closingRef = useRef(false);
  const [closing, setClosing] = useState(false);
  const [ready, setReady] = useState(false);
  // y = 面板往下位移的 px；0 = 全開，height = 完全藏到畫面外
  const y = useMotionValue(typeof window !== "undefined" ? window.innerHeight : 1000);

  const height = () => panelRef.current?.offsetHeight ?? window.innerHeight * 0.88;
  const halfY = () => Math.max(0, height() - window.innerHeight * HALF_RATIO);
  // 暗幕：一半到全開都是全暗，從一半往下拉時跟著變淡
  const scrimOpacity = useTransform(y, (v) => {
    const h = panelRef.current?.offsetHeight ?? 1;
    const half = Math.max(0, h - (typeof window !== "undefined" ? window.innerHeight * HALF_RATIO : 0));
    if (v <= half) return 1;
    return Math.max(0, 1 - (v - half) / Math.max(1, h - half));
  });

  const setDetentBoth = (d: Detent) => {
    detentRef.current = d;
    setDetent(d);
  };

  const close = async () => {
    if (closingRef.current) return;
    closingRef.current = true;
    setClosing(true);
    await animate(y, height(), reduce ? { duration: 0 } : EXIT);
    router.back();
  };
  const closeRef = useRef(close);
  useEffect(() => {
    closeRef.current = close;
  });

  const snapTo = (d: Detent, velocity = 0) => {
    setDetentBoth(d);
    animate(y, d === "full" ? 0 : halfY(), reduce ? { duration: 0 } : { ...SPRING, velocity });
  };
  const snapRef = useRef(snapTo);
  useEffect(() => {
    snapRef.current = snapTo;
  });

  usePanelBasics(panelRef, () => router.back());

  // 進場：從畫面外升到一半，播完才掛內容
  useEffect(() => {
    const target = Math.max(0, (panelRef.current?.offsetHeight ?? 0) - window.innerHeight * HALF_RATIO);
    const controls = animate(y, target, {
      ...(reduce ? { duration: 0 } : SPRING),
      onComplete: () => setReady(true),
    });
    return () => controls.stop();
  }, [y, reduce]);

  // 拖曳：標題列隨時可拖；內容區在「一半」時上下滑都是拖面板（內容不捲），
  // 「全開」時內容捲到頂再往下滑才拖面板。左右滑（寬表格）一律交給瀏覽器
  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    let start: { x: number; y: number; offset: number; inHeader: boolean } | null = null;
    let mode: "sheet" | "native" | null = null;
    let samples: { t: number; y: number }[] = [];

    const onStart = (e: TouchEvent) => {
      if (closingRef.current || e.touches.length !== 1) return;
      const t = e.touches[0];
      start = {
        x: t.clientX,
        y: t.clientY,
        offset: y.get(),
        inHeader: Boolean(headerRef.current?.contains(e.target as Node)),
      };
      mode = null;
      samples = [{ t: e.timeStamp, y: t.clientY }];
    };
    const onMove = (e: TouchEvent) => {
      if (!start || mode === "native") return;
      const t = e.touches[0];
      const dx = t.clientX - start.x;
      const dy = t.clientY - start.y;
      if (mode === null) {
        if (dx === 0 && dy === 0) return;
        if (Math.abs(dx) > Math.abs(dy)) mode = "native";
        else if (start.inHeader || detentRef.current === "half") mode = "sheet";
        else if ((scrollerRef.current?.scrollTop ?? 0) <= 0 && dy > 0) mode = "sheet";
        else mode = "native";
        if (mode === "native") return;
      }
      if (!e.cancelable) {
        mode = "native";
        return;
      }
      e.preventDefault();
      y.set(Math.max(0, start.offset + dy));
      samples.push({ t: e.timeStamp, y: t.clientY });
      if (samples.length > 6) samples.shift();
    };
    const onEnd = () => {
      if (!start || mode !== "sheet") {
        start = null;
        return;
      }
      start = null;
      const first = samples[0];
      const last = samples[samples.length - 1];
      const dt = Math.max(1, last.t - first.t);
      const velocity = ((last.y - first.y) / dt) * 1000; // px/s，往下為正
      const projected = y.get() + velocity * PROJECT_SECONDS;
      const h = panel.offsetHeight;
      const half = Math.max(0, h - window.innerHeight * HALF_RATIO);
      const stops: [number, Detent | "close"][] = [
        [0, "full"],
        [half, "half"],
        [h, "close"],
      ];
      const [, nearest] = stops.reduce((best, s) =>
        Math.abs(s[0] - projected) < Math.abs(best[0] - projected) ? s : best,
      );
      if (nearest === "close") void closeRef.current();
      else snapRef.current(nearest, velocity);
    };

    // 窄視窗的電腦（沒有觸控）：在一半時滾滾輪往下讀 = 拉到全開
    const onWheel = (e: WheelEvent) => {
      if (detentRef.current === "half" && e.deltaY > 0 && !closingRef.current) snapRef.current("full");
    };

    panel.addEventListener("wheel", onWheel, { passive: true });
    panel.addEventListener("touchstart", onStart, { passive: true });
    panel.addEventListener("touchmove", onMove, { passive: false });
    panel.addEventListener("touchend", onEnd);
    panel.addEventListener("touchcancel", onEnd);
    return () => {
      panel.removeEventListener("wheel", onWheel);
      panel.removeEventListener("touchstart", onStart);
      panel.removeEventListener("touchmove", onMove);
      panel.removeEventListener("touchend", onEnd);
      panel.removeEventListener("touchcancel", onEnd);
    };
  }, [y]);

  return (
    <>
      <motion.button
        type="button"
        tabIndex={-1}
        aria-label="關閉知識面板"
        onClick={close}
        className="fixed inset-0 z-40 bg-(--scrim)"
        style={{ opacity: closing ? undefined : scrimOpacity }}
        animate={closing ? { opacity: 0 } : undefined}
        transition={{ duration: 0.2 }}
      />
      <motion.div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal
        aria-label={title}
        className="on-white fixed inset-x-0 bottom-0 z-50 flex h-[88dvh] max-h-[calc(100dvh-var(--chrome-top))] flex-col overflow-hidden rounded-t-card bg-card shadow-pop outline-none will-change-transform"
        style={{ y }}
      >
        <header ref={headerRef} className="flex shrink-0 touch-none items-center gap-1 border-b border-card-border py-2 pr-2 pl-4">
          <p className="min-w-0 flex-1 truncate text-ui font-semibold text-deep">{title}</p>
          <Link
            href={fullHref}
            className="flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-meta font-medium text-blue-deep transition-colors hover:bg-surface-hover hover:text-blue-ink"
          >
            <Maximize2 size={13} aria-hidden /> 完整頁面
          </Link>
          <IconButton label="關閉" onClick={close}>
            <X size={20} aria-hidden />
          </IconButton>
        </header>
        <div
          ref={scrollerRef}
          data-panel-scroll=""
          // 一半時內容不捲（上滑是把面板拉開）；全開才捲
          className={`min-h-0 flex-1 overscroll-contain pt-4 ${detent === "full" ? "overflow-y-auto" : "overflow-y-hidden"}`}
        >
          <PanelBody ready={ready}>{children}</PanelBody>
        </div>
      </motion.div>
    </>
  );
}
