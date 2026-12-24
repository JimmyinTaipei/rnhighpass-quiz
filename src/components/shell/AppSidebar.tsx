"use client";

import { useChapterPaused } from "@/components/reading/ChapterBoundary";
import { useEffect, useState, type MouseEvent } from "react";
import Link from "next/link";
import { usePagePathname } from "@/lib/use-page-pathname";
import { MessageSquare, Inbox, LineChart, Palette, PanelLeftClose, PanelLeftOpen, UserRound } from "lucide-react";
import { useReviewCounts } from "@/components/admin/review-counts";
import { Badge, IconButton, Spinner } from "@/components/ui/primitives";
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
  { href: "/admin/comments", label: "留言管理", icon: MessageSquare },
  { href: "/admin/ui", label: "UI 對照庫", icon: Palette },
];

/** 閱讀類頁面：側邊欄預設收成圖示列，把寬度讓給內容(iPad Notes 的做法) */
const isReadingPath = (p: string) => /^\/(chapters|learn\/(?!(?:system|type|peds)(?:\/|$))[^/]+)(\/|$)/.test(p) && !p.endsWith("/quiz");

const STORE_KEY = "sidebar-pinned";

// 側欄寬度（Tailwind 只掃完整 class 名，所以整串寫出來）
const WIDTH: Record<"lg" | "never", string> = {
  lg: "w-[68px] lg:w-60",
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

/** lg 以上可切換圖示列和展開側欄，閱讀與一般頁分開記憶。 */
export function AppSidebar({ account }: AppSidebarProps) {
  const pathname = usePagePathname();
  const paused = useChapterPaused();
  const { admin, devMode, userId } = useViewer();
  const counts = useReviewCounts(admin && devMode ? userId : null, pathname);
  const reading = isReadingPath(pathname);
  const kind = reading ? "reading" : "normal";
  const [prefs, setPrefs] = useState<Record<string, boolean | null>>({ reading: null, normal: null });
  // localStorage 在 SSR 讀不到，hydration 後再套用使用者的選擇
  useEffect(() => {
    if (paused) return;
    const frame = requestAnimationFrame(() =>
      setPrefs({ reading: readPref("reading"), normal: readPref("normal") }),
    );
    return () => cancelAnimationFrame(frame);
  }, [paused]);

  // 換頁就清除樂觀高亮
  const [lastPath, setLastPath] = useState(pathname);
  const [pendingHref, setPendingHref] = useState<string | null>(null);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setPendingHref(null);
  }

  // 若導覽被離開確認攔截或中斷，5 秒後自動還原樂觀狀態
  useEffect(() => {
    if (!pendingHref) return;
    const t = setTimeout(() => setPendingHref(null), 5000);
    return () => clearTimeout(t);
  }, [pendingHref]);

  // 使用者選過就照他的；沒選過：閱讀頁預設圖示列，其他頁 ≥ 1024px 預設展開（寬度只在 CSS 判斷，不會閃一下）
  const userPref = prefs[kind];
  const mode: "lg" | "never" = userPref == null ? (reading ? "never" : "lg") : userPref ? "lg" : "never";
  const effectivePath = pendingHref ?? pathname;
  const section = sectionOf(effectivePath);
  const activeHref = activeItemHref(effectivePath);

  const handleSelectHref = (href: string, e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    if (href === pathname) return;
    setPendingHref(href);
  };

  const toggle = () => {
    const next = !(userPref ?? !reading);
    if (!paused) writePref(kind, next);
    setPrefs(p => ({ ...p, [kind]: next }));
  };

  return (
    <>
      <aside
        data-sidebar={mode === "lg" ? "wide" : "narrow"}
        className={`sticky top-0 hidden h-dvh shrink-0 border-r border-line bg-sidebar transition-[width] duration-200 ease-out motion-reduce:transition-none lg:block ${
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
          counts={counts}
          devMode={devMode}
          account={account}
          onToggle={toggle}
        />
      </aside>

    </>
  );
}

/**
 * lg：使用者自己釘住，1024px 以上展開
 * never：圖示列
 */
type Expanded = "lg" | "never";

// 展開時才顯示的元素(文字、群組標題)用的 class。
// 要完整寫出每個字串：Tailwind 只掃描原始碼裡的完整 class 名，組出來的 `lg:${x}` 不會產生。
const SHOW: Record<"inline" | "block", Record<Expanded, string>> = {
  inline: { lg: "hidden lg:inline", never: "hidden" },
  block: { lg: "hidden lg:block", never: "hidden" },
};
// 收合時才顯示的分隔線、「我的」圖示、置中的列
const COLLAPSED_RULE: Record<Expanded, string> = { lg: "block lg:hidden", never: "block" };
const COLLAPSED_FLEX: Record<Expanded, string> = { lg: "flex lg:hidden", never: "flex" };
const ROW_ALIGN: Record<Expanded, string> = {
  lg: "justify-center lg:justify-start",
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
  counts,
  account,
  onToggle,
}: {
  expanded: Expanded;
  section: string;
  activeHref: string | null;
  pathname: string;
  pendingHref: string | null;
  onSelectHref: (href: string, e: MouseEvent<HTMLAnchorElement>) => void;
  devMode: boolean;
  counts: Record<string, number | null> | null;
  account: React.ReactNode;
  onToggle: () => void;
}) {
  // 釘住(lg)時：lg 以上是展開的，按了會收合；更窄時看到的是圖示列，按了會展開浮層
  const toggleLabel = expanded === "never" ? "展開側邊欄" : "切換側邊欄";
  const row = ROW_ALIGN[expanded];
  const activeDevHref = devMode
    ? (DEV_ITEMS.find((item) => pathname === item.href || pathname.startsWith(`${item.href}/`))?.href ?? null)
    : null;
  const effectiveActiveHref = activeDevHref ? null : activeHref;

  return (
    <nav aria-label="主選單" className="flex h-full flex-col gap-0 min-[1180px]:gap-0.5 px-2.5 pt-[calc(0.5rem+var(--chrome-top))] pb-[max(0.5rem,env(safe-area-inset-bottom))]">
      {/* 2026-12-04：切換鈕放在最左邊(Logo 前面)，收合與展開時都在同一個位置，滑鼠不用移動就能再按一次 */}
      <div className={`mb-1 flex shrink-0 items-center gap-1 px-1 ${row}`}>
        <IconButton label={toggleLabel} onClick={onToggle} className="text-ink-muted hover:text-blue-deep">
          {expanded === "lg" ? <PanelLeftClose size={20} /> : <PanelLeftOpen size={20} />}
        </IconButton>
        <Link href="/" className={`${showWhen(expanded)} min-w-0 flex-1 truncate text-title font-bold tracking-wide text-blue-deep`}>
          多保命
        </Link>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-0 min-[1180px]:gap-0.5 overflow-y-auto pb-3">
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
          <div className="mt-2 shrink-0">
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
            <div className="flex flex-col gap-0 min-[1180px]:gap-0.5">
              {DEV_ITEMS.map((item) => (
                <SidebarLink
                  key={item.href}
                  count={counts?.[item.href]}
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

      <div className="shrink-0 border-t border-line pt-2">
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
    <div className="mt-2">
      <p className={`${showWhen(expanded, "block")} mb-0.5 px-3 text-meta font-semibold tracking-wide text-ink-muted`}>
        {section.label}
      </p>
      {/* 收合時用一條細線分隔群組，取代群組標題 */}
      <div
        className={`${COLLAPSED_RULE[expanded]} mx-3 mb-1.5 border-t border-line`}
      />
      <div className="flex flex-col gap-0 min-[1180px]:gap-0.5">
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
  count,
  loading = false,
  onSelect,
  expanded,
}: {
  item: Pick<NavItem, "href" | "label" | "icon">;
  active: boolean;
  count?: number | null;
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
      title={count ? `${item.label}（${count}）` : item.label}
      aria-current={active ? "page" : undefined}
      aria-busy={showLoading || undefined}
      className={`relative flex items-center gap-3 rounded-btn px-3 py-1 min-[1180px]:py-1.5 text-ui transition-colors active:scale-[0.98] motion-reduce:transition-none ${row} ${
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
      {!!count && <span className={expanded === "lg" ? "ml-auto" : "absolute top-0 right-0"}>
        <Badge tone="blue">{count}</Badge>
      </span>}
    </Link>
  );
}
