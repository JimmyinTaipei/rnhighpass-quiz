"use client";

import { useEffect, useRef, useState, type MouseEvent, type RefObject } from "react";
import Link from "next/link";
import { usePagePathname } from "@/lib/use-page-pathname";
import { Inbox, LineChart, Palette, PanelLeftClose, PanelLeftOpen, UserRound } from "lucide-react";
import { lockScroll } from "@/components/ui/overlays";
import { IconButton, Spinner } from "@/components/ui/primitives";
import { useViewer } from "@/components/viewer/ViewerProvider";
import { markSearchDirectEntry } from "@/lib/nav-history";
import {
  activeItemHref,
  NAV_SECTIONS,
  sectionOf,
  type NavItem,
  type NavSection,
} from "@/lib/nav-items";

const DEV_ITEMS: Pick<NavItem, "href" | "label" | "icon">[] = [
  { href: "/admin/analytics", label: "使用統計", icon: LineChart },
  { href: "/admin/reports", label: "回報管理", icon: Inbox },
  { href: "/admin/ui", label: "UI 對照庫", icon: Palette },
];

/** 閱讀類頁面：側邊欄預設收成圖示列，把寬度讓給內容(iPad Notes 的做法) */
const isReadingPath = (p: string) => /^\/(chapters|learn\/(?!(?:system|type|peds)(?:\/|$))[^/]+)(\/|$)/.test(p) && !p.endsWith("/quiz");

const STORE_KEY = "sidebar-pinned";

// 側欄寬度（Tailwind 只掃完整 class 名，所以整串寫出來）
const WIDTH: Record<"lg" | "wide" | "never", string> = {
  lg: "w-[68px] lg:w-60",
  wide: "w-[68px] min-[1180px]:w-60",
  never: "w-[68px]",
};

function readPref(kind: "reading" | "normal"): boolean | null {
  const key = `${STORE_KEY}:${kind}`;
  try {
    const v = localStorage.getItem(key);
    if (v !== null) return v === "1";
  } catch {
    return null;
  }
  // 舊版存在 sessionStorage：讀到就搬進 localStorage
  try {
    const old = sessionStorage.getItem(key);
    if (old === null) return null;
    try {
      localStorage.setItem(key, old);
      sessionStorage.removeItem(key);
    } catch {
      // localStorage 存不了就只讀不搬
    }
    return old === "1";
  } catch {
    return null;
  }
}

function writePref(kind: "reading" | "normal", pinned: boolean) {
  try {
    localStorage.setItem(`${STORE_KEY}:${kind}`, pinned ? "1" : "0");
  } catch {
    // 無痕模式額度滿等情況存不了，只是下次回到預設
  }
}

interface AppSidebarProps {
  /** 展開時底部的帳號區(UserStatus，server component) */
  account: React.ReactNode;
}

/**
 * md 以上的全站側邊欄，對應 iPadOS 的 sidebar。
 *
 * 兩種狀態：
 * - pinned(釘住展開)：只在 lg 以上生效，側邊欄佔 240px、內容往右讓。
 *   閱讀頁預設不釘，其他頁預設寬度 ≥ 1180px 才釘（iPad 直向 1024–1179 先給圖示列）；
 *   使用者切換後依「閱讀頁 / 其他頁」分開記在 localStorage（跨次開啟都記住），之後照他的選擇（1024px 以上都算）。
 * - overlay(暫時展開)：md–lg(iPad 直向)或沒釘住時，點圖示列頂端的按鈕，
 *   以浮層蓋在內容上，選完或點外面就收起，不擠壓閱讀中的內容。
 */
export function AppSidebar({ account }: AppSidebarProps) {
  const pathname = usePagePathname();
  const { devMode } = useViewer();
  const reading = isReadingPath(pathname);
  const kind = reading ? "reading" : "normal";
  const [prefs, setPrefs] = useState<Record<string, boolean | null>>({ reading: null, normal: null });
  const [overlay, setOverlay] = useState(false);
  const overlayCloseRef = useRef<HTMLButtonElement>(null);
  const overlayTriggerRef = useRef<HTMLElement | null>(null);
  const restoreFocusRef = useRef(false);

  // localStorage 在 SSR 讀不到，hydration 後再套用使用者的選擇
  useEffect(() => {
    const frame = requestAnimationFrame(() =>
      setPrefs({ reading: readPref("reading"), normal: readPref("normal") }),
    );
    return () => cancelAnimationFrame(frame);
  }, []);

  // 換頁就收起浮層並清除樂觀高亮
  const [lastPath, setLastPath] = useState(pathname);
  const [pendingHref, setPendingHref] = useState<string | null>(null);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOverlay(false);
    setPendingHref(null);
  }

  // 若導覽被離開確認攔截或中斷，5 秒後自動還原樂觀狀態
  useEffect(() => {
    if (!pendingHref) return;
    const t = setTimeout(() => setPendingHref(null), 5000);
    return () => clearTimeout(t);
  }, [pendingHref]);

  // iPad 浮層模式：Esc 關閉、鎖背景捲動、焦點移入並在關閉後還原（F-2）
  useEffect(() => {
    if (!overlay) return;
    const openedPath = window.location.pathname;
    const unlock = lockScroll();
    overlayCloseRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        restoreFocusRef.current = true;
        setOverlay(false);
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      unlock();
      if (restoreFocusRef.current && window.location.pathname === openedPath) {
        restoreFocusRef.current = false;
        const trigger = overlayTriggerRef.current;
        if (trigger && trigger.isConnected) {
          trigger.focus({ preventScroll: true });
        }
      }
    };
  }, [overlay]);

  // 使用者選過就照他的；沒選過：閱讀頁預設圖示列，其他頁預設 1180px 以上才展開（寬度只在 CSS 判斷，不會閃一下）
  const userPref = prefs[kind];
  const mode: "lg" | "wide" | "never" = userPref == null ? (reading ? "never" : "wide") : userPref ? "lg" : "never";
  const effectivePath = pendingHref ?? pathname;
  const section = sectionOf(effectivePath);
  const activeHref = activeItemHref(effectivePath);

  const handleSelectHref = (href: string, e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    if (href === pathname) return;
    setPendingHref(href);
  };

  const closeOverlay = () => {
    restoreFocusRef.current = true;
    setOverlay(false);
  };

  const toggle = () => {
    // lg 以上切換「釘住」；更窄時只開關浮層
    if (window.matchMedia("(min-width: 1024px)").matches) {
      // 目前畫面上實際是不是展開的：沒選過時看 1180px，選過就是他的選擇
      const pinnedNow = userPref ?? (!reading && window.matchMedia("(min-width: 1180px)").matches);
      const next = !pinnedNow;
      writePref(kind, next);
      setPrefs((p) => ({ ...p, [kind]: next }));
      restoreFocusRef.current = false;
      setOverlay(false);
    } else {
      setOverlay((o) => {
        if (!o) {
          overlayTriggerRef.current =
            document.activeElement instanceof HTMLElement ? document.activeElement : null;
          restoreFocusRef.current = true;
        } else {
          restoreFocusRef.current = true;
        }
        return !o;
      });
    }
  };

  return (
    <>
      <aside
        className={`sticky top-0 hidden h-dvh shrink-0 border-r border-line bg-sidebar transition-[width] duration-200 ease-out motion-reduce:transition-none md:block ${
          WIDTH[mode]
        }`}
      >
        <SidebarBody
          expanded={mode}
          section={section}
          activeHref={activeHref}
          pathname={effectivePath}
          pendingHref={pendingHref}
          onSelectHref={handleSelectHref}
          devMode={devMode}
          account={account}
          onToggle={toggle}
        />
      </aside>

      {overlay && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="主選單"
          className="fixed inset-0 z-40 hidden md:block"
        >
          <button
            type="button"
            aria-label="關閉側邊欄"
            className="absolute inset-0 bg-(--scrim)"
            onClick={closeOverlay}
          />
          <div className="absolute inset-y-0 left-0 w-64 border-r border-line bg-sidebar shadow-pop">
            <SidebarBody
              expanded="always"
              section={section}
              activeHref={activeHref}
              pathname={effectivePath}
              pendingHref={pendingHref}
              onSelectHref={handleSelectHref}
              devMode={devMode}
              account={account}
              onToggle={closeOverlay}
              toggleRef={overlayCloseRef}
            />
          </div>
        </div>
      )}
    </>
  );
}

/**
 * always：浮層，永遠展開
 * lg：使用者自己釘住，1024px 以上展開
 * wide：使用者還沒選過，預設只在 1180px 以上展開（iPad 直向 1024–1179 先給圖示列）
 * never：圖示列
 */
type Expanded = "always" | "lg" | "wide" | "never";

// 展開時才顯示的元素(文字、群組標題)用的 class。
// 要完整寫出每個字串：Tailwind 只掃描原始碼裡的完整 class 名，組出來的 `lg:${x}` 不會產生。
const SHOW: Record<"inline" | "block", Record<Expanded, string>> = {
  inline: { always: "inline", lg: "hidden lg:inline", wide: "hidden min-[1180px]:inline", never: "hidden" },
  block: { always: "block", lg: "hidden lg:block", wide: "hidden min-[1180px]:block", never: "hidden" },
};
// 收合時才顯示的分隔線、「我的」圖示、置中的列
const COLLAPSED_RULE: Record<Expanded, string> = { always: "hidden", lg: "block lg:hidden", wide: "block min-[1180px]:hidden", never: "block" };
const COLLAPSED_FLEX: Record<Expanded, string> = { always: "hidden", lg: "flex lg:hidden", wide: "flex min-[1180px]:hidden", never: "flex" };
const ROW_ALIGN: Record<Expanded, string> = {
  always: "justify-start",
  lg: "justify-center lg:justify-start",
  wide: "justify-center min-[1180px]:justify-start",
  never: "justify-center",
};
const showWhen = (e: Expanded, display: "inline" | "block" = "inline") => SHOW[display][e];

function SidebarBody({
  expanded,
  section,
  activeHref,
  pathname,
  pendingHref,
  onSelectHref,
  devMode,
  account,
  onToggle,
  toggleRef,
}: {
  expanded: Expanded;
  section: string;
  activeHref: string | null;
  pathname: string;
  pendingHref: string | null;
  onSelectHref: (href: string, e: MouseEvent<HTMLAnchorElement>) => void;
  devMode: boolean;
  account: React.ReactNode;
  onToggle: () => void;
  toggleRef?: RefObject<HTMLButtonElement | null>;
}) {
  // 釘住(lg)時：lg 以上是展開的，按了會收合；更窄時看到的是圖示列，按了會展開浮層
  const toggleLabel = expanded === "always" ? "收合側邊欄" : expanded === "never" ? "展開側邊欄" : "切換側邊欄";
  const row = ROW_ALIGN[expanded];
  const activeDevHref = devMode
    ? (DEV_ITEMS.find((item) => pathname === item.href || pathname.startsWith(`${item.href}/`))?.href ?? null)
    : null;
  const effectiveActiveHref = activeDevHref ? null : activeHref;

  return (
    <nav aria-label="主選單" className="flex h-full flex-col gap-1 px-2.5 pt-[calc(0.75rem+var(--chrome-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      {/* 2026-12-04：切換鈕放在最左邊(Logo 前面)，收合與展開時都在同一個位置，滑鼠不用移動就能再按一次 */}
      <div className={`mb-2 flex shrink-0 items-center gap-1 px-1 ${row}`}>
        <IconButton ref={toggleRef} label={toggleLabel} onClick={onToggle} className="text-ink-muted hover:text-blue-deep">
          {expanded === "lg" ? (
            <>
              <PanelLeftOpen size={20} className="lg:hidden" />
              <PanelLeftClose size={20} className="hidden lg:block" />
            </>
          ) : expanded === "wide" ? (
            <>
              <PanelLeftOpen size={20} className="min-[1180px]:hidden" />
              <PanelLeftClose size={20} className="hidden min-[1180px]:block" />
            </>
          ) : expanded === "never" ? (
            <PanelLeftOpen size={20} />
          ) : (
            <PanelLeftClose size={20} />
          )}
        </IconButton>
        <Link href="/" className={`${showWhen(expanded)} min-w-0 flex-1 truncate text-title font-bold tracking-wide text-blue-deep`}>
          多保命
        </Link>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto pb-2">
        {NAV_SECTIONS.map((s) =>
          s.items.length === 0 ? (
            <SidebarLink
              key={s.key}
              item={s}
              active={effectiveActiveHref === null && activeDevHref === null && section === s.key}
              loading={pendingHref === s.href}
              onSelect={onSelectHref}
              expanded={expanded}
            />
          ) : (
            <SidebarGroup
              key={s.key}
              section={s}
              activeHref={effectiveActiveHref}
              pendingHref={pendingHref}
              onSelectHref={onSelectHref}
              expanded={expanded}
            />
          ),
        )}

        {devMode && (
          <div className="mt-3">
            <div className={`${showWhen(expanded, "block")} mb-1 px-3`}>
              <p
                title="編輯後要把修改拉回題庫並部署才會生效"
                className="text-meta font-semibold tracking-wide text-warning-ink"
              >
                Dev mode
              </p>
              <p className="text-meta text-ink-muted">修改要部署後才生效</p>
            </div>
            {/* 收合時用一條細線分隔群組，取代群組標題 */}
            <div
              className={`${COLLAPSED_RULE[expanded]} mx-3 mb-2 border-t border-line`}
            />
            <div className="flex flex-col gap-0.5">
              {DEV_ITEMS.map((item) => (
                <SidebarLink
                  key={item.href}
                  item={item}
                  active={activeDevHref === item.href}
                  loading={pendingHref === item.href}
                  onSelect={onSelectHref}
                  expanded={expanded}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="shrink-0 border-t border-line pt-3">
        <div className={showWhen(expanded, "block")}>{account}</div>
        {/* 收合時帳號區放不下，改成連到「我的」 */}
        <Link
          href="/me"
          title="我的"
          aria-label="我的"
          className={`${COLLAPSED_FLEX[expanded]} justify-center rounded-btn p-2 text-ink-muted hover:bg-hover hover:text-blue-deep`}
        >
          <UserRound size={20} />
        </Link>
      </div>
    </nav>
  );
}

function SidebarGroup({
  section,
  activeHref,
  pendingHref,
  onSelectHref,
  expanded,
}: {
  section: NavSection;
  activeHref: string | null;
  pendingHref: string | null;
  onSelectHref: (href: string, e: MouseEvent<HTMLAnchorElement>) => void;
  expanded: Expanded;
}) {
  return (
    <div className="mt-3">
      <p className={`${showWhen(expanded, "block")} mb-1 px-3 text-meta font-semibold tracking-wide text-ink-muted`}>
        {section.label}
      </p>
      {/* 收合時用一條細線分隔群組，取代群組標題 */}
      <div
        className={`${COLLAPSED_RULE[expanded]} mx-3 mb-2 border-t border-line`}
      />
      <div className="flex flex-col gap-0.5">
        {section.items.map((item) => (
          <SidebarLink
            key={item.href}
            item={item}
            active={activeHref === item.href}
            loading={pendingHref === item.href}
            onSelect={onSelectHref}
            expanded={expanded}
          />
        ))}
      </div>
    </div>
  );
}

function SidebarLink({
  item,
  active,
  loading = false,
  onSelect,
  expanded,
}: {
  item: Pick<NavItem, "href" | "label" | "icon">;
  active: boolean;
  loading?: boolean;
  onSelect: (href: string, e: MouseEvent<HTMLAnchorElement>) => void;
  expanded: Expanded;
}) {
  const Icon = item.icon;
  const row = ROW_ALIGN[expanded];
  const showLoading = loading && item.href === "/mock-exam";
  return (
    <Link
      href={item.href}
      onClick={(e) => {
        if (item.href === "/search") markSearchDirectEntry();
        onSelect(item.href, e);
      }}
      title={item.label}
      aria-current={active ? "page" : undefined}
      aria-busy={showLoading || undefined}
      className={`flex items-center gap-3 rounded-btn px-3 py-2 text-ui transition-colors active:scale-[0.98] motion-reduce:transition-none ${row} ${
        active ? "bg-blue-light font-semibold text-blue-ink" : "text-ink hover:bg-hover hover:text-blue-deep"
      }`}
    >
      {showLoading ? (
        <span className="inline-flex shrink-0 items-center">
          <Spinner size={18} label={`正在前往${item.label}`} />
        </span>
      ) : (
        <Icon size={19} strokeWidth={active ? 2.3 : 1.9} className="shrink-0" />
      )}
      <span className={`${showWhen(expanded)} truncate`}>
        {showLoading ? `${item.label}（載入中…）` : item.label}
      </span>
    </Link>
  );
}
