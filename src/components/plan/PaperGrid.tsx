"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Check, ChevronDown, ChevronUp, Clock, Play } from "lucide-react";
import { HorizontalScrollHint } from "@/components/ui/HorizontalScrollHint";
import { Badge, Button, FOCUS } from "@/components/ui/primitives";
import { paperKeyFromSittingGroup } from "@/lib/plans";
import { questionCountText } from "@/lib/question-sets";
import { sittingLabel } from "@/lib/sitting-filter";
import { EXAM_GROUP_LABELS, EXAM_GROUP_ORDER, type ExamGroupId } from "@/lib/subject-groups";
import { cn } from "@/lib/utils";

export interface PaperGridCell {
  answered: number;
  total: number;
}

export interface PaperGridCellLinks {
  /** 「整卷模擬」連結（例如 /mock-exam/115-3/BM） */
  mockExamHref: string;
  /** 「只做還沒做的題」連結（例如 /quiz/paper/115-3/BM） */
  unansweredHref: string;
}

export type PaperCellState = "empty" | "partial" | "done";

/** 單卷完成狀態：空白／部分／完成（供方格樣式與單元測試共用） */
export function getPaperCellState(cell: PaperGridCell | undefined): PaperCellState {
  if (!cell || cell.total <= 0 || cell.answered <= 0) return "empty";
  if (cell.answered >= cell.total) return "done";
  return "partial";
}

export type PaperGridMode = "plan" | "browse";

export interface PaperGridProps {
  /** 梯次清單（新到舊，使用 sittingKey 如 '115-3'、'106-2m'） */
  sittings: readonly string[];
  /** 考科欄（預設固定五考科順序） */
  groups?: readonly ExamGroupId[];
  /** 每卷已完成／總題數，key 為 paperKeyFromSittingGroup(sitting, group) */
  cells: Readonly<Record<string, PaperGridCell>>;
  /** 落在範圍內的梯次（sittingKey 集合）；範圍外梯次預設收起、可展開 */
  inScopeSittings: ReadonlySet<string> | readonly string[];
  /** 落在範圍內的考科（省略＝全部皆在範圍內，方便 /exams 直接共用） */
  inScopeGroups?: ReadonlySet<ExamGroupId> | readonly ExamGroupId[];
  /**
   * 互動模式：
   * - "plan"（預設，/plan）：點格子開浮層選單（「整卷模擬」「只做還沒做的題」）
   * - "browse"（/exams）：點格子直接連結進該卷瀏覽頁，不開選單
   */
  mode?: PaperGridMode;
  /** mode="plan" 時點格子選單的連結產生方式 */
  getCellLinks?: (
    sitting: string,
    group: ExamGroupId,
    cell: PaperGridCell,
  ) => PaperGridCellLinks;
  /** mode="browse" 時點格子直接跳轉的連結產生方式（例如 /exams/115-3/PC） */
  getBrowseHref?: (
    sitting: string,
    group: ExamGroupId,
    cell: PaperGridCell,
  ) => string;
  /**
   * mode="browse" 是否在格內疊加個人完成比例與狀態底色（登入後 true、未登入 false）；
   * mode="plan" 固定顯示完成比例。
   */
  showProgress?: boolean;
  /** 選填：標示下一卷「繼續」會開的那一格（user_paper_state.paper） */
  highlightedPaper?: string | null;
}

const CELL_STYLE: Record<PaperCellState, string> = {
  empty: "border-line bg-inset text-ink-muted hover:bg-hover hover:text-ink-strong",
  // 20b：依考科色（格子或其外層掛 data-group）：部分完成＝該科淺色、已完成＝該科深色
  partial: "border-subj-accent bg-subj-light text-subj-ink hover:bg-subj-mid",
  done: "border-subj-deep bg-subj-deep text-on-deep hover:opacity-90",
};

const STATE_LABEL: Record<PaperCellState, string> = {
  empty: "尚未作答",
  partial: "部分完成",
  done: "已完成",
};

/**
 * 考卷方格元件（D-3 /plan 與 B-1 /exams 共用）：
 * - 只吃資料、不自己抓資料
 * - 列＝梯次（新到舊）、欄＝5 考科，一格一卷
 * - 底色分空白／部分／完成三種，全部使用 UI system token
 * - 範圍外梯次預設收起、可展開
 * - mode="plan"：點格子開浮層選單（「整卷模擬」「只做還沒做的題」），完整支援鍵盤與焦點歸位
 * - mode="browse"：點格子直接連結進該卷瀏覽頁；格內顯示題數，登入後加上完成比例
 */
export function PaperGrid({
  sittings,
  groups = EXAM_GROUP_ORDER,
  cells,
  inScopeSittings,
  inScopeGroups,
  mode = "plan",
  getCellLinks,
  getBrowseHref,
  showProgress,
  highlightedPaper,
}: PaperGridProps) {
  const [showOutOfScope, setShowOutOfScope] = useState(false);
  const [openKey, setOpenKey] = useState<string | null>(null);
  const isBrowse = mode === "browse";
  const displayProgress = isBrowse ? Boolean(showProgress) : true;

  const inScopeSittingSet = useMemo(
    () => (inScopeSittings instanceof Set ? inScopeSittings : new Set(inScopeSittings)),
    [inScopeSittings],
  );
  const inScopeGroupSet = useMemo(
    () =>
      inScopeGroups
        ? inScopeGroups instanceof Set
          ? inScopeGroups
          : new Set(inScopeGroups)
        : null,
    [inScopeGroups],
  );

  const { inScopeRows, outOfScopeRows } = useMemo(() => {
    const inside: string[] = [];
    const outside: string[] = [];
    for (const s of sittings) {
      if (inScopeSittingSet.has(s)) inside.push(s);
      else outside.push(s);
    }
    return { inScopeRows: inside, outOfScopeRows: outside };
  }, [sittings, inScopeSittingSet]);

  const primaryRows = inScopeRows.length > 0 ? inScopeRows : sittings;
  const collapsibleRows = inScopeRows.length > 0 ? outOfScopeRows : [];

  const handleClose = useCallback(() => {
    setOpenKey(null);
  }, []);

  return (
    <div className="space-y-4">
      {/* 圖例列：plan 模式顯示完整進度圖例；browse 模式依登入狀態顯示 */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-meta text-ink-muted">
        {/* 色塊用基礎醫學的考科色當示範（方格實際上依各考科自己的顏色），所以掛 data-group="BM" */}
        <div data-group="BM" className="flex flex-wrap items-center gap-3" aria-label="方格狀態圖例">
          {displayProgress ? (
            <>
              <span className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden
                  className="inline-block size-3.5 rounded-chip border border-line bg-inset"
                />
                空白（未作答）
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden
                  className="inline-block size-3.5 rounded-chip border border-subj-accent bg-subj-light"
                />
                部分完成
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden
                  className="inline-block size-3.5 rounded-chip border border-subj-deep bg-subj-deep"
                />
                已完成
              </span>
              {!isBrowse ? (
                <span className="inline-flex items-center gap-1.5">
                  <span
                    aria-hidden
                    className="inline-block size-3.5 rounded-chip border border-dashed border-ink-muted"
                  />
                  不計入目標
                </span>
              ) : (
                collapsibleRows.length > 0 && (
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      aria-hidden
                      className="inline-block size-3.5 rounded-chip border border-dashed border-ink-muted"
                    />
                    範圍外梯次
                  </span>
                )
              )}
            </>
          ) : (
            <>
              {collapsibleRows.length > 0 && (
                <span className="inline-flex items-center gap-1.5">
                  <span
                    aria-hidden
                    className="inline-block size-3.5 rounded-chip border border-dashed border-ink-muted"
                  />
                  範圍外梯次
                </span>
              )}
              <span>登入後會在格內顯示各卷完成比例</span>
            </>
          )}
        </div>
        {/* /exams（browse）不放操作說明；/plan 才需要提示點格子的選單 */}
        {!isBrowse && <span>點任一考卷可選「整卷模擬」或「只做還沒做的題」</span>}
      </div>

      {/* 手機（< 640px，只有 /exams）：每個梯次一張卡，考科排成 3×2 小格，不用橫滑（批次 30）；表格在手機隱藏 */}
      {isBrowse && (
        <div className="space-y-3 sm:hidden">
          {primaryRows.map((sitting) => (
            <SittingCard
              key={sitting}
              sitting={sitting}
              groups={groups}
              cells={cells}
              inScopeGroupSet={inScopeGroupSet}
              isOutOfScopeRow={false}
              displayProgress={displayProgress}
              getBrowseHref={getBrowseHref}
            />
          ))}
          {showOutOfScope && collapsibleRows.length > 0 && (
            <>
              <div className="flex items-center gap-2 pt-2 text-meta font-medium text-ink-muted">
                <Badge tone="outline">範圍外梯次</Badge>
                <span>目前全域題目範圍之外，仍可點擊瀏覽</span>
              </div>
              {collapsibleRows.map((sitting) => (
                <SittingCard
                  key={sitting}
                  sitting={sitting}
                  groups={groups}
                  cells={cells}
                  inScopeGroupSet={inScopeGroupSet}
                  isOutOfScopeRow
                  displayProgress={displayProgress}
                  getBrowseHref={getBrowseHref}
                />
              ))}
            </>
          )}
        </div>
      )}

      {/* 方格表格：電腦版不截斷浮層選單；窄螢幕可橫向捲動（/exams 的手機改用上面的梯次卡） */}
      <HorizontalScrollHint
        ariaLabel="歷年考題方格，可左右捲動"
        scrollClassName="pb-2 md:overflow-visible"
        className={isBrowse ? "max-sm:hidden" : undefined}
      >
        <table className="w-full min-w-[640px] border-separate border-spacing-1.5">
          <thead>
            <tr>
              <th
                scope="col"
                className="w-28 px-2 py-2 text-left text-meta font-semibold text-ink-muted"
              >
                考試梯次
              </th>
              {groups.map((group) => {
                const groupExcluded = inScopeGroupSet !== null && !inScopeGroupSet.has(group);
                return (
                  <th
                    key={group}
                    scope="col"
                    data-group={group}
                    className="px-1.5 py-2 text-center text-meta font-semibold text-ink-strong"
                  >
                    <span className="inline-flex items-center justify-center gap-1.5">
                      <span
                        aria-hidden
                        className="inline-block size-2 shrink-0 rounded-full bg-subj-accent"
                      />
                      <span>{EXAM_GROUP_LABELS[group]}</span>
                    </span>
                    {groupExcluded && (
                      <span className="mt-0.5 block text-meta font-normal text-ink-muted">
                        未納入
                      </span>
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody>
            {primaryRows.map((sitting, rowIdx) => (
              <PaperGridRow
                key={sitting}
                sitting={sitting}
                groups={groups}
                cells={cells}
                inScopeGroupSet={inScopeGroupSet}
                isOutOfScopeRow={false}
                isNearBottom={
                  !showOutOfScope &&
                  primaryRows.length >= 4 &&
                  rowIdx >= primaryRows.length - 2
                }
                mode={mode}
                displayProgress={displayProgress}
                openKey={openKey}
                onToggleOpen={setOpenKey}
                onClose={handleClose}
                getCellLinks={getCellLinks}
                getBrowseHref={getBrowseHref}
                highlightedPaper={highlightedPaper}
              />
            ))}

            {showOutOfScope && collapsibleRows.length > 0 && (
              <>
                <tr>
                  <td
                    colSpan={groups.length + 1}
                    className="pt-4 pb-1 text-meta font-medium text-ink-muted"
                  >
                    <div className="flex items-center gap-2">
                      <Badge tone="outline">範圍外梯次</Badge>
                      <span>
                        {isBrowse
                          ? "目前全域題目範圍之外，仍可點擊瀏覽"
                          : "不計入目標進度，仍可點擊作答"}
                      </span>
                    </div>
                  </td>
                </tr>
                {collapsibleRows.map((sitting, rowIdx) => (
                  <PaperGridRow
                    key={sitting}
                    sitting={sitting}
                    groups={groups}
                    cells={cells}
                    inScopeGroupSet={inScopeGroupSet}
                    isOutOfScopeRow
                    isNearBottom={
                      collapsibleRows.length >= 3 && rowIdx >= collapsibleRows.length - 2
                    }
                    mode={mode}
                    displayProgress={displayProgress}
                    openKey={openKey}
                    onToggleOpen={setOpenKey}
                    onClose={handleClose}
                    getCellLinks={getCellLinks}
                    getBrowseHref={getBrowseHref}
                    highlightedPaper={highlightedPaper}
                  />
                ))}
              </>
            )}
          </tbody>
        </table>
      </HorizontalScrollHint>

      {/* 範圍外梯次預設收起，可展開 */}
      {collapsibleRows.length > 0 && (
        <div className="flex justify-center border-t border-line pt-3">
          <Button
            variant="gray"
            icon={showOutOfScope ? ChevronUp : ChevronDown}
            aria-expanded={showOutOfScope}
            onClick={() => {
              setOpenKey(null);
              setShowOutOfScope((v) => !v);
            }}
          >
            {showOutOfScope
              ? `收起範圍外的 ${collapsibleRows.length} 個梯次`
              : `展開範圍外的 ${collapsibleRows.length} 個梯次`}
          </Button>
        </div>
      )}
    </div>
  );
}

/** 手機梯次卡：卡頭梯次，下面考科 3×2 小格（科名＋題數或完成比例，顏色沿用考科色）；點小格進該卷 */
function SittingCard({
  sitting,
  groups,
  cells,
  inScopeGroupSet,
  isOutOfScopeRow,
  displayProgress,
  getBrowseHref,
}: {
  sitting: string;
  groups: readonly ExamGroupId[];
  cells: Readonly<Record<string, PaperGridCell>>;
  inScopeGroupSet: ReadonlySet<ExamGroupId> | null;
  isOutOfScopeRow: boolean;
  displayProgress: boolean;
  getBrowseHref?: PaperGridProps["getBrowseHref"];
}) {
  return (
    <section
      aria-label={`${sittingLabel(sitting)} 各考科`}
      className="rounded-card border border-line bg-card p-3"
    >
      <h3
        className={cn(
          "mb-2 px-0.5 text-ui font-semibold tabular-nums",
          isOutOfScopeRow ? "text-ink-muted" : "text-ink-strong",
        )}
      >
        {sittingLabel(sitting)}
      </h3>
      <ul className="grid grid-cols-3 gap-1.5">
        {groups.map((group) => {
          const paperKey = paperKeyFromSittingGroup(sitting, group);
          const cell = cells[paperKey];
          const muted = isOutOfScopeRow || (inScopeGroupSet !== null && !inScopeGroupSet.has(group));
          return (
            <li key={paperKey} className="min-w-0">
              <PaperCellLink
                paperKey={paperKey}
                sitting={sitting}
                group={group}
                cell={cell}
                muted={muted}
                displayProgress={displayProgress}
                getBrowseHref={getBrowseHref}
                showGroupName
              />
            </li>
          );
        })}
      </ul>
    </section>
  );
}

interface PaperGridRowProps {
  sitting: string;
  groups: readonly ExamGroupId[];
  cells: Readonly<Record<string, PaperGridCell>>;
  inScopeGroupSet: ReadonlySet<ExamGroupId> | null;
  isOutOfScopeRow: boolean;
  isNearBottom: boolean;
  mode: PaperGridMode;
  displayProgress: boolean;
  openKey: string | null;
  onToggleOpen: (key: string | null) => void;
  onClose: () => void;
  getCellLinks?: PaperGridProps["getCellLinks"];
  getBrowseHref?: PaperGridProps["getBrowseHref"];
  highlightedPaper?: string | null;
}

function PaperGridRow({
  sitting,
  groups,
  cells,
  inScopeGroupSet,
  isOutOfScopeRow,
  isNearBottom,
  mode,
  displayProgress,
  openKey,
  onToggleOpen,
  onClose,
  getCellLinks,
  getBrowseHref,
  highlightedPaper,
}: PaperGridRowProps) {
  return (
    <tr>
      <th
        scope="row"
        className={cn(
          "px-2 py-1 text-left text-ui font-medium whitespace-nowrap tabular-nums",
          isOutOfScopeRow ? "text-ink-muted" : "text-ink-strong",
        )}
      >
        {sittingLabel(sitting)}
      </th>
      {groups.map((group, colIdx) => {
        const paperKey = paperKeyFromSittingGroup(sitting, group);
        const cell = cells[paperKey];
        const muted = isOutOfScopeRow || (inScopeGroupSet !== null && !inScopeGroupSet.has(group));
        return (
          <td key={paperKey} className="p-0 align-middle">
            {mode === "browse" ? (
              <PaperCellLink
                paperKey={paperKey}
                sitting={sitting}
                group={group}
                cell={cell}
                muted={muted}
                displayProgress={displayProgress}
                getBrowseHref={getBrowseHref}
              />
            ) : (
              <PaperCellButton
                paperKey={paperKey}
                sitting={sitting}
                group={group}
                cell={cell}
                muted={muted}
                highlighted={highlightedPaper === paperKey}
                alignEnd={colIdx >= groups.length - 2}
                openUp={isNearBottom}
                isOpen={openKey === paperKey}
                onToggle={() => onToggleOpen(openKey === paperKey ? null : paperKey)}
                onClose={onClose}
                getCellLinks={getCellLinks}
              />
            )}
          </td>
        );
      })}
    </tr>
  );
}

interface PaperCellLinkProps {
  paperKey: string;
  sitting: string;
  group: ExamGroupId;
  cell: PaperGridCell | undefined;
  muted: boolean;
  displayProgress: boolean;
  getBrowseHref?: PaperGridProps["getBrowseHref"];
  /** 手機梯次卡：格內第一行寫考科名（表格版的考科名在表頭） */
  showGroupName?: boolean;
}

function PaperCellLink({
  paperKey,
  sitting,
  group,
  cell,
  muted,
  displayProgress,
  getBrowseHref,
  showGroupName = false,
}: PaperCellLinkProps) {
  if (!cell || cell.total <= 0) {
    return (
      <div
        aria-label={`${sittingLabel(sitting)} ${EXAM_GROUP_LABELS[group]} 無題目資料`}
        data-group={group}
        className="flex min-h-(--tap) w-full flex-col items-center justify-center rounded-btn border border-dashed border-line text-meta text-ink-muted"
      >
        {showGroupName && <span className="text-meta font-medium">{EXAM_GROUP_LABELS[group]}</span>}
        <span>—</span>
      </div>
    );
  }

  const state = getPaperCellState(cell);
  const href = getBrowseHref ? getBrowseHref(sitting, group, cell) : `/exams/${encodeURIComponent(sitting)}/${group}`;
  const totalText = questionCountText("S9", cell.total);
  const pct = Math.round((cell.answered / cell.total) * 100);
  const labelText = displayProgress
    ? `瀏覽 ${sittingLabel(sitting)} ${EXAM_GROUP_LABELS[group]}，共 ${totalText}，已完成 ${cell.answered}／${cell.total} 題（${pct}%，${STATE_LABEL[state]}）`
    : `瀏覽 ${sittingLabel(sitting)} ${EXAM_GROUP_LABELS[group]}，共 ${totalText}`;

  return (
    <Link
      href={href}
      data-paper-cell={paperKey}
      data-group={group}
      data-paper-state={displayProgress ? state : "browse"}
      aria-label={labelText}
      className={cn(
        "flex min-h-(--tap) w-full flex-col items-center justify-center rounded-btn border px-2 py-1.5 text-meta font-semibold tabular-nums no-underline transition-colors duration-(--dur-fast)",
        FOCUS,
        displayProgress
          ? CELL_STYLE[state]
          : "border-line bg-inset text-ink-strong hover:bg-hover",
        muted && "border-dashed bg-transparent font-normal text-ink-muted hover:bg-hover",
      )}
    >
      {showGroupName && <span className="max-w-full truncate text-meta font-medium">{EXAM_GROUP_LABELS[group]}</span>}
      <span>{totalText}</span>
      {displayProgress && (
        <span className="inline-flex items-center gap-0.5 text-meta font-normal">
          {state === "done" && <Check size={12} aria-hidden className="shrink-0" />}
          <span>
            {cell.answered}/{cell.total}
          </span>
        </span>
      )}
    </Link>
  );
}

interface PaperCellButtonProps {
  paperKey: string;
  sitting: string;
  group: ExamGroupId;
  cell: PaperGridCell | undefined;
  muted: boolean;
  highlighted: boolean;
  alignEnd: boolean;
  openUp: boolean;
  isOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
  getCellLinks?: PaperGridProps["getCellLinks"];
}

function PaperCellButton({
  paperKey,
  sitting,
  group,
  cell,
  muted,
  highlighted,
  alignEnd,
  openUp,
  isOpen,
  onToggle,
  onClose,
  getCellLinks,
}: PaperCellButtonProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const closeMenu = useCallback(
    (refocus: boolean) => {
      onClose();
      if (refocus) triggerRef.current?.focus();
    },
    [onClose],
  );

  useEffect(() => {
    if (!isOpen) return;
    menuRef.current
      ?.querySelector<HTMLElement>('[role="menuitem"]:not([aria-disabled="true"])')
      ?.focus();
    const handlePointerDown = (e: PointerEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) closeMenu(false);
    };
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [isOpen, closeMenu]);

  if (!cell || cell.total <= 0) {
    return (
      <div
        aria-label={`${sittingLabel(sitting)} ${EXAM_GROUP_LABELS[group]} 無題目資料`}
        className="flex min-h-(--tap) w-full items-center justify-center rounded-btn border border-dashed border-line text-meta text-ink-muted"
      >
        —
      </div>
    );
  }

  const state = getPaperCellState(cell);
  const unanswered = Math.max(0, cell.total - cell.answered);
  const links = getCellLinks?.(sitting, group, cell);
  if (!links) return null;
  const labelText = `${sittingLabel(sitting)} ${EXAM_GROUP_LABELS[group]}，已完成 ${cell.answered}／${cell.total} 題（${STATE_LABEL[state]}）`;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen) return;
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      closeMenu(true);
      return;
    }
    if (e.key === "Tab") {
      closeMenu(false);
      return;
    }
    if (
      e.key !== "ArrowDown" &&
      e.key !== "ArrowUp" &&
      e.key !== "Home" &&
      e.key !== "End"
    ) {
      return;
    }
    e.preventDefault();
    const items = [
      ...(menuRef.current?.querySelectorAll<HTMLElement>(
        '[role="menuitem"]:not([aria-disabled="true"])',
      ) ?? []),
    ];
    if (items.length === 0) return;
    const currentIdx = items.indexOf(document.activeElement as HTMLElement);
    const nextIdx =
      e.key === "Home"
        ? 0
        : e.key === "End"
          ? items.length - 1
          : (currentIdx + (e.key === "ArrowDown" ? 1 : items.length - 1)) % items.length;
    items[nextIdx].focus();
  };

  return (
    <div
      ref={wrapRef}
      className={cn("relative", isOpen && "z-40")}
      onKeyDown={handleKeyDown}
    >
      <button
        ref={triggerRef}
        type="button"
        data-paper-cell={paperKey}
        data-group={group}
        data-paper-state={state}
        aria-label={labelText}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        onClick={onToggle}
        className={cn(
          "flex min-h-(--tap) w-full flex-col items-center justify-center rounded-btn border px-2 py-1.5 text-meta font-semibold tabular-nums transition-colors duration-(--dur-fast)",
          FOCUS,
          CELL_STYLE[state],
          // 不計入目標（範圍外梯次、未納入的考科）：虛線框、不填底色、字變淡，一眼和範圍內的實心格分開
          muted && "border-dashed bg-transparent font-normal text-ink-muted hover:bg-hover",
          highlighted && "ring-2 ring-blue-deep ring-offset-1",
        )}
      >
        <span className="inline-flex items-center gap-1">
          {state === "done" && <Check size={13} aria-hidden className="shrink-0" />}
          <span>
            {cell.answered}/{cell.total}
          </span>
        </span>
      </button>

      {isOpen && (
        <div
          ref={menuRef}
          role="menu"
          aria-label={`${sittingLabel(sitting)} ${EXAM_GROUP_LABELS[group]} 作答選項`}
          className={cn(
            "ui-pop absolute z-50 w-60 max-w-[calc(100vw-2rem)] rounded-card border border-line bg-card py-1.5 text-left shadow-pop",
            alignEnd ? "right-0" : "left-0",
            openUp ? "bottom-full mb-1.5" : "top-full mt-1.5",
          )}
        >
          <div className="border-b border-line px-3.5 py-2">
            <p className="text-meta font-semibold text-ink-strong">
              {sittingLabel(sitting)} {EXAM_GROUP_LABELS[group]}
            </p>
            <p className="text-meta text-ink-muted tabular-nums">
              已完成 {cell.answered}／{cell.total} 題
            </p>
          </div>

          <Link
            href={links.mockExamHref}
            role="menuitem"
            tabIndex={-1}
            onClick={() => onClose()}
            className={cn(
              "flex min-h-(--tap) w-full items-center gap-3 px-3.5 py-2 text-ui text-ink-strong no-underline hover:bg-hover",
              FOCUS,
              "focus-visible:-outline-offset-2",
            )}
          >
            <Clock size={17} aria-hidden className="shrink-0 text-ink-muted" />
            <span className="min-w-0 flex-1">
              <span className="block font-medium">整卷模擬</span>
              <span className="block text-meta text-ink-muted tabular-nums">
                共 {cell.total} 題・60 分鐘
              </span>
            </span>
          </Link>

          {unanswered > 0 ? (
            <Link
              href={links.unansweredHref}
              role="menuitem"
              tabIndex={-1}
              onClick={() => onClose()}
              className={cn(
                "flex min-h-(--tap) w-full items-center gap-3 px-3.5 py-2 text-ui text-ink-strong no-underline hover:bg-hover",
                FOCUS,
                "focus-visible:-outline-offset-2",
              )}
            >
              <Play size={17} aria-hidden className="shrink-0 text-blue-deep" />
              <span className="min-w-0 flex-1">
                <span className="block font-medium">只做還沒做的題</span>
                <span className="block text-meta text-ink-muted tabular-nums">
                  剩 {unanswered} 題未作答
                </span>
              </span>
            </Link>
          ) : (
            <button
              type="button"
              role="menuitem"
              aria-disabled="true"
              tabIndex={-1}
              className="flex min-h-(--tap) w-full cursor-default items-center gap-3 px-3.5 py-2 text-left text-ui text-ink-muted"
            >
              <Check size={17} aria-hidden className="shrink-0 text-correct-ink" />
              <span className="min-w-0 flex-1">
                <span className="block font-medium">只做還沒做的題</span>
                <span className="block text-meta text-ink-muted">這一卷都做完了</span>
              </span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
