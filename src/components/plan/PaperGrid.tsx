"use client";

import { useCallback, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { BookOpen, Check, ChevronDown, ChevronUp, FileText, Play } from "lucide-react";
import { PaperAttemptDialog } from "@/components/plan/PaperAttemptDialog";
import { HorizontalScrollHint } from "@/components/ui/HorizontalScrollHint";
import { portalRoot } from "@/components/ui/overlays";
import { Badge, Button, Chip, FOCUS } from "@/components/ui/primitives";
import { examPaperBrowseHref, paperKeyFromSittingGroup, paperUnansweredQuizHref } from "@/lib/plans";
import { questionCountText } from "@/lib/question-sets";
import { sittingLabel } from "@/lib/sitting-filter";
import { EXAM_GROUP_LABELS, EXAM_GROUP_ORDER, type ExamGroupId } from "@/lib/subject-groups";
import { cn } from "@/lib/utils";

export interface PaperGridCell {
  answered: number;
  total: number;
}

export type PaperCellState = "empty" | "partial" | "done";

export function getPaperCellState(cell: PaperGridCell | undefined): PaperCellState {
  if (!cell || cell.total <= 0 || cell.answered <= 0) return "empty";
  if (cell.answered >= cell.total) return "done";
  return "partial";
}

interface PaperGridProps {
  sittings: readonly string[];
  groups?: readonly ExamGroupId[];
  /** 每卷已完成／總題數，key 為 paperKeyFromSittingGroup(sitting, group) */
  cells: Readonly<Record<string, PaperGridCell>>;
  /** 範圍外梯次預設收起、可展開 */
  inScopeSittings: ReadonlySet<string> | readonly string[];
  inScopeGroups?: ReadonlySet<ExamGroupId> | readonly ExamGroupId[];
  isLoggedIn: boolean;
  /** 手機改用梯次卡；兩個版型共用考卷格與選單 */
  mobileLayout?: "cards";
  /** 標示「繼續」會開的那一格（user_paper_state.paper） */
  highlightedPaper?: string | null;
}

const CELL_STYLE: Record<PaperCellState, string> = {
  empty: "border-line bg-inset text-ink-muted hover:bg-hover hover:text-ink-strong",
  partial: "border-subj-accent bg-subj-light text-subj-ink hover:bg-subj-mid",
  done: "border-subj-deep bg-subj-deep text-on-deep hover:opacity-90",
};

const STATE_LABEL: Record<PaperCellState, string> = {
  empty: "尚未作答",
  partial: "部分完成",
  done: "已完成",
};

const MENU_ITEM = cn(
  "flex min-h-(--tap) w-full items-center gap-3 px-3.5 py-2 text-left text-ui text-ink-strong no-underline hover:bg-hover",
  FOCUS,
  "focus-visible:-outline-offset-2",
);

type PaperSelection = PaperGridCell & { sitting: string; group: ExamGroupId };

/** /plan 與 /exams 共用，從頁面取資料並在登入後顯示考卷操作選單。 */
export function PaperGrid({
  sittings,
  groups = EXAM_GROUP_ORDER,
  cells,
  inScopeSittings,
  inScopeGroups,
  isLoggedIn,
  mobileLayout,
  highlightedPaper,
}: PaperGridProps) {
  const [showOutOfScope, setShowOutOfScope] = useState(false);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [attempt, setAttempt] = useState<{ paper: PaperSelection; open: boolean } | null>(null);
  const closeAttempt = () => setAttempt((current) => current && { ...current, open: false });
  const openAttempt = (paper: PaperSelection) => setAttempt({ paper, open: true });

  const inScopeSittingSet = useMemo(() => new Set(inScopeSittings), [inScopeSittings]);
  const inScopeGroupSet = useMemo(
    () => inScopeGroups ? new Set(inScopeGroups) : null,
    [inScopeGroups],
  );
  const { primaryRows, collapsibleRows } = useMemo(() => {
    const inside = sittings.filter((sitting) => inScopeSittingSet.has(sitting));
    return inside.length
      ? {
          primaryRows: inside,
          collapsibleRows: sittings.filter((sitting) => !inScopeSittingSet.has(sitting)),
        }
      : { primaryRows: sittings, collapsibleRows: [] };
  }, [sittings, inScopeSittingSet]);

  const grid = useRef<HTMLDivElement>(null);
  const years = [...new Set(sittings.map(sitting => sitting.split("-")[0]))];

  function jumpToYear(year: string) {
    const matches = (sitting: string) => sitting.startsWith(year + "-");
    const inRange = primaryRows.find(matches);
    const target = inRange ?? collapsibleRows.find(matches);
    if (!target) return;
    if (!inRange) setShowOutOfScope(true);
    requestAnimationFrame(() => {
      const rows = grid.current?.querySelectorAll<HTMLElement>("[data-sitting]");
      const row = Array.from(rows ?? []).find(el => el.dataset.sitting === target && el.getClientRects().length);
      if (!row) return;
      // 手機頂欄含分區導覽與安全區，依實際高度避開遮擋。
      const top = document.querySelector("[data-mobile-top-bar]")?.getBoundingClientRect().bottom ?? 0;
      window.scrollBy({ top: row.getBoundingClientRect().top - top });
    });
  }

  const renderCell = (sitting: string, group: ExamGroupId, outOfScope: boolean, showGroupName = false) => {
    const paperKey = paperKeyFromSittingGroup(sitting, group);
    return (
      <PaperCell
        paperKey={paperKey}
        sitting={sitting}
        group={group}
        cell={cells[paperKey]}
        isLoggedIn={isLoggedIn}
        outOfScope={outOfScope || (inScopeGroupSet !== null && !inScopeGroupSet.has(group))}
        highlighted={highlightedPaper === paperKey}
        showGroupName={showGroupName}
        openMenuId={openMenuId}
        setOpenMenuId={setOpenMenuId}
        onOpenAttempt={openAttempt}
      />
    );
  };

  const renderCard = (sitting: string, outOfScope: boolean) => (
    <section
      key={sitting}
      data-sitting={sitting}
      aria-label={`${sittingLabel(sitting)} 各考科`}
      className="rounded-card border border-line bg-card p-3"
    >
      <h3 className={cn("mb-2 px-0.5 text-ui font-semibold tabular-nums", outOfScope ? "text-ink-muted" : "text-ink-strong")}>
        {sittingLabel(sitting)}
      </h3>
      <ul className="grid grid-cols-3 gap-1.5">
        {groups.map((group) => (
          <li key={group} className="min-w-0">{renderCell(sitting, group, outOfScope, true)}</li>
        ))}
      </ul>
    </section>
  );

  const renderRow = (sitting: string, outOfScope: boolean) => (
    <tr key={sitting} data-sitting={sitting}>
      <th
        scope="row"
        className={cn("px-2 py-1 text-left text-ui font-medium whitespace-nowrap tabular-nums", outOfScope ? "text-ink-muted" : "text-ink-strong")}
      >
        {sittingLabel(sitting)}
      </th>
      {groups.map((group) => (
        <td key={group} className="p-0 align-middle">{renderCell(sitting, group, outOfScope)}</td>
      ))}
    </tr>
  );

  const outOfScopeLabel = (
    <Badge tone="outline">範圍外梯次</Badge>
  );

  const hasOutOfScope =
    collapsibleRows.length > 0 || groups.some((group) => inScopeGroupSet && !inScopeGroupSet.has(group));

  return (
    <div ref={grid} className="space-y-4">
      {mobileLayout === "cards" && (
        <nav aria-label="跳到考試年份" className="flex gap-2 overflow-x-auto py-1.5 md:hidden">
          {years.map(year => (
            <Chip key={year} selected={false} onToggle={() => jumpToYear(year)}>{year} 年</Chip>
          ))}
        </nav>
      )}
      {(isLoggedIn || hasOutOfScope) && (
        <div className="flex flex-wrap items-center gap-3 text-meta text-ink-muted" aria-label="方格狀態圖例">
          {isLoggedIn && (
            <>
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden className="inline-block size-3.5 rounded-chip border border-line bg-inset" />
                未作答
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden className="inline-block size-3.5 rounded-chip border border-blue-accent bg-blue-light" />
                部分完成
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden className="inline-flex size-3.5 items-center justify-center rounded-chip border border-blue-deep bg-blue-deep text-on-deep">
                  <Check size={10} strokeWidth={3} />
                </span>
                已完成
              </span>
            </>
          )}
          {hasOutOfScope && (
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden className="inline-block size-3.5 rounded-chip border border-dashed border-ink-muted" />
              範圍外
            </span>
          )}
        </div>
      )}

      {mobileLayout === "cards" && (
        <div className="space-y-3 sm:hidden">
          {primaryRows.map((sitting) => renderCard(sitting, false))}
          {showOutOfScope && collapsibleRows.length > 0 && (
            <>
              <div className="pt-2">{outOfScopeLabel}</div>
              {collapsibleRows.map((sitting) => renderCard(sitting, true))}
            </>
          )}
        </div>
      )}

      <HorizontalScrollHint
        ariaLabel="歷年考題方格，可左右捲動"
        scrollClassName="pb-2"
        className={mobileLayout === "cards" ? "max-sm:hidden" : undefined}
      >
        <table className="w-full min-w-[640px] border-separate border-spacing-1.5">
          <thead>
            <tr>
              <th scope="col" className="w-28 px-2 py-2 text-left text-meta font-semibold text-ink-muted">
                考試梯次
              </th>
              {groups.map((group) => (
                <th key={group} scope="col" data-group={group} className="px-1.5 py-2 text-center text-meta font-semibold text-ink-strong">
                  <span className="inline-flex items-center justify-center gap-1.5">
                    <span aria-hidden className="inline-block size-2 shrink-0 rounded-full bg-subj-accent" />
                    <span>{EXAM_GROUP_LABELS[group]}</span>
                  </span>
                  {inScopeGroupSet !== null && !inScopeGroupSet.has(group) && (
                    <span className="mt-0.5 block text-meta font-normal text-ink-muted">未納入</span>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {primaryRows.map((sitting) => renderRow(sitting, false))}
            {showOutOfScope && collapsibleRows.length > 0 && (
              <>
                <tr>
                  <td colSpan={groups.length + 1} className="pt-4 pb-1">{outOfScopeLabel}</td>
                </tr>
                {collapsibleRows.map((sitting) => renderRow(sitting, true))}
              </>
            )}
          </tbody>
        </table>
      </HorizontalScrollHint>

      {collapsibleRows.length > 0 && (
        <div className="flex justify-center border-t border-line pt-3">
          <Button
            variant="gray"
            icon={showOutOfScope ? ChevronUp : ChevronDown}
            aria-expanded={showOutOfScope}
            onClick={() => {
              setOpenMenuId(null);
              setShowOutOfScope((value) => !value);
            }}
          >
            {showOutOfScope
              ? `收起範圍外的 ${collapsibleRows.length} 個梯次`
              : `展開範圍外的 ${collapsibleRows.length} 個梯次`}
          </Button>
        </div>
      )}

      {attempt && (
        <PaperAttemptDialog
          {...attempt.paper}
          isLoggedIn={isLoggedIn}
          open={attempt.open}
          onClose={closeAttempt}
        />
      )}
    </div>
  );
}

function PaperCell({
  paperKey,
  sitting,
  group,
  cell,
  isLoggedIn,
  outOfScope,
  highlighted,
  showGroupName,
  openMenuId,
  setOpenMenuId,
  onOpenAttempt,
}: {
  paperKey: string;
  sitting: string;
  group: ExamGroupId;
  cell: PaperGridCell | undefined;
  isLoggedIn: boolean;
  outOfScope: boolean;
  highlighted: boolean;
  showGroupName: boolean;
  openMenuId: string | null;
  setOpenMenuId: (id: string | null) => void;
  onOpenAttempt: (paper: PaperSelection) => void;
}) {
  const menuId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const isOpen = isLoggedIn && openMenuId === menuId;
  const closeMenu = useCallback((refocus: boolean) => {
    if (refocus) triggerRef.current?.focus({ preventScroll: true });
    setOpenMenuId(null);
  }, [setOpenMenuId]);

  useLayoutEffect(() => {
    if (!isOpen) return;
    const trigger = triggerRef.current;
    const menu = menuRef.current;
    if (!trigger || !menu) return;

    // 選單掛在主站外框，避免被手機橫滑表格裁掉。
    const placeMenu = () => {
      const rect = trigger.getBoundingClientRect();
      const viewportWidth = document.documentElement.clientWidth;
      const viewportHeight = window.innerHeight;
      if (!trigger.getClientRects().length || rect.bottom <= 0 || rect.top >= viewportHeight) {
        closeMenu(false);
        return;
      }

      const edge = 8;
      const gap = 6;
      const below = viewportHeight - rect.bottom - gap - edge;
      const above = rect.top - gap - edge;
      const openUp = menu.scrollHeight > below && above > below;
      menu.style.maxHeight = `${Math.max(0, openUp ? above : below)}px`;
      menu.style.top = `${openUp ? rect.top - menu.offsetHeight - gap : rect.bottom + gap}px`;
      menu.style.left = `${Math.max(edge, Math.min(rect.left, viewportWidth - menu.offsetWidth - edge))}px`;
    };

    const onOutsidePointer = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!trigger.contains(target) && !menu.contains(target)) closeMenu(false);
    };

    placeMenu();
    menu.querySelector<HTMLElement>('[role="menuitem"]')?.focus({ preventScroll: true });
    window.addEventListener("resize", placeMenu);
    window.addEventListener("scroll", placeMenu, true);
    document.addEventListener("pointerdown", onOutsidePointer);
    return () => {
      window.removeEventListener("resize", placeMenu);
      window.removeEventListener("scroll", placeMenu, true);
      document.removeEventListener("pointerdown", onOutsidePointer);
    };
  }, [isOpen, closeMenu]);

  const groupName = EXAM_GROUP_LABELS[group];
  const title = `${sittingLabel(sitting)} ${groupName}`;
  if (!cell || cell.total <= 0) {
    return (
      <div aria-label={`${title} 無題目資料`} className="flex min-h-(--tap) w-full flex-col items-center justify-center rounded-btn border border-dashed border-line text-meta text-ink-muted">
        {showGroupName && <span className="text-meta font-medium">{groupName}</span>}
        <span>—</span>
      </div>
    );
  }

  const state = getPaperCellState(cell);
  const browseHref = examPaperBrowseHref(sitting, group);
  const totalText = questionCountText("S9", cell.total);
  const progressText = `已完成 ${cell.answered}／${cell.total} 題`;
  const unanswered = cell.total - cell.answered;
  const cellProps = {
    "data-paper-cell": paperKey,
    "data-group": group,
    "data-paper-state": isLoggedIn ? state : "browse",
    className: cn(
      "flex min-h-(--tap) w-full flex-col items-center justify-center rounded-btn border px-2 py-1.5 text-meta font-semibold tabular-nums no-underline transition-colors duration-(--dur-fast)",
      FOCUS,
      outOfScope
        ? "border-dashed border-ink-muted bg-transparent text-ink-muted hover:bg-hover"
        : isLoggedIn ? CELL_STYLE[state] : "border-line bg-inset text-ink-strong hover:bg-hover",
      highlighted && "ring-2 ring-blue-deep ring-offset-1",
    ),
  };
  const contents = (
    <>
      {showGroupName && <span className="max-w-full truncate font-medium">{groupName}</span>}
      <span>{totalText}</span>
      {isLoggedIn && (
        <span className="inline-flex items-center gap-1 font-normal">
          {state === "done" && <Check size={12} aria-hidden className="shrink-0" />}
          {cell.answered}/{cell.total}
        </span>
      )}
    </>
  );

  if (!isLoggedIn) {
    return (
      <Link href={browseHref} prefetch={false} aria-label={`瀏覽 ${title}，共 ${totalText}`} {...cellProps}>
        {contents}
      </Link>
    );
  }

  const handleMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      closeMenu(true);
      return;
    }
    if (event.key === "Tab") {
      // 先回到觸發格，再由瀏覽器接著找下一個或上一個 Tab 停靠點。
      closeMenu(true);
      return;
    }
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;

    event.preventDefault();
    const items = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('[role="menuitem"]'));
    const current = items.indexOf(document.activeElement as HTMLElement);
    const next = event.key === "Home" ? 0 : event.key === "End" ? items.length - 1
      : (current + (event.key === "ArrowDown" ? 1 : items.length - 1)) % items.length;
    items[next]?.focus();
  };

  return (
    <>
      <button
        type="button"
        ref={triggerRef}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls={isOpen ? menuId : undefined}
        aria-label={outOfScope
          ? `${title}，共 ${totalText}（範圍外）`
          : `${title}，共 ${totalText}，${progressText}（${STATE_LABEL[state]}）`}
        onClick={() => setOpenMenuId(isOpen ? null : menuId)}
        {...cellProps}
      >
        {contents}
      </button>
      {isOpen && createPortal(
        <div
          id={menuId}
          ref={menuRef}
          role="menu"
          data-group={group}
          aria-label={`${title} 考卷選項`}
          onKeyDown={handleMenuKeyDown}
          className="ui-pop fixed z-50 w-60 max-w-[calc(100vw-2rem)] overflow-y-auto rounded-card border border-line bg-card py-1.5 text-left shadow-pop"
        >
          <div className="border-b border-line px-3.5 py-2">
            <p className="text-meta font-semibold text-ink-strong">{title}</p>
            <p className="text-meta text-ink-muted tabular-nums">{progressText}</p>
          </div>
          <Link href={browseHref} prefetch={false} role="menuitem" tabIndex={-1} onNavigate={() => closeMenu(false)} className={MENU_ITEM}>
            <BookOpen size={17} aria-hidden className="shrink-0 text-ink-muted" />
            瀏覽這卷
          </Link>
          <button
            type="button"
            role="menuitem"
            tabIndex={-1}
            aria-haspopup="dialog"
            className={MENU_ITEM}
            onClick={() => {
              closeMenu(true);
              onOpenAttempt({ sitting, group, ...cell });
            }}
          >
            <FileText size={17} aria-hidden className="shrink-0 text-ink-muted" />
            寫整卷…
          </button>
          {unanswered > 0 && (
            <Link
              href={paperUnansweredQuizHref(sitting, group)}
              prefetch={false}
              role="menuitem"
              tabIndex={-1}
              onNavigate={() => closeMenu(false)}
              className={MENU_ITEM}
            >
              <Play size={17} aria-hidden className="shrink-0 text-blue-deep" />
              <span>
                <span className="block font-medium">只做還沒做的題</span>
                <span className="block text-meta text-ink-muted tabular-nums">剩 {questionCountText("S9", unanswered)}未作答</span>
              </span>
            </Link>
          )}
        </div>,
        portalRoot(),
      )}
    </>
  );
}
