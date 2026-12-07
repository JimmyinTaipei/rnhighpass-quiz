"use client";

import { useCallback, useMemo } from "react";
import { FileText } from "lucide-react";
import { PaperGrid, type PaperGridCell } from "@/components/plan/PaperGrid";
import { PageHeader } from "@/components/ui/page";
import { Card, EmptyState, LinkButton, Notice, SectionTitle } from "@/components/ui/primitives";
import { scopeRangeLabel } from "@/lib/global-scope";
import { examPaperBrowseHref, paperKeyFromSittingGroup } from "@/lib/plans";
import { usePreferences } from "@/lib/preferences";
import { isFiltering, matchesSittingKey, type SittingFilter } from "@/lib/sitting-filter";
import { EXAM_GROUP_ORDER, type ExamGroupId } from "@/lib/subject-groups";
import { useIsClient } from "@/lib/use-is-client";
import { useShowOverallProgress } from "@/lib/use-overall-progress";

interface ExamsGridViewProps {
  /** 全題庫梯次（新到舊，使用 sittingKey 如 '115-3'、'106-2m'） */
  sittingsDesc: string[];
  /** 每卷已完成／總題數，key 為 paperKeyFromSittingGroup(sitting, group) */
  cells: Record<string, PaperGridCell>;
  /** server 從 cookie 讀到的全域題目範圍；null＝全部 */
  initialScope: SittingFilter | null;
  /** 是否顯示個人完成比例（已登入或開發預覽） */
  showProgress: boolean;
  /** 僅限本機開發預覽時顯示提示條 */
  isDemo?: boolean;
}

function hasStoredPreferences(): boolean {
  try {
    return typeof localStorage !== "undefined" && localStorage.getItem("prefs:v1") !== null;
  } catch {
    return false;
  }
}

/**
 * 歷年考題頁 `/exams` 主內容（B-1）：
 * - 共用 <PaperGrid mode="browse" />，點任一考卷直接進入 /exams/[paper]/[group]
 * - 套用全域題目範圍（cookie＋prefs:v1 同步）；範圍外梯次預設收起可展開
 */
export function ExamsGridView({
  sittingsDesc,
  cells,
  initialScope,
  showProgress,
  isDemo = false,
}: ExamsGridViewProps) {
  const isClient = useIsClient();
  const prefs = usePreferences();
  const showOverallProgress = useShowOverallProgress();

  // 若瀏覽器端有存 prefs:v1（跨分頁或由設定頁切換），即時套用；否則沿用 server 讀到的 cookie 範圍
  const effectiveScope: SittingFilter | null =
    isClient && hasStoredPreferences() ? prefs.scope : initialScope;

  const sittingsAsc = useMemo(() => [...sittingsDesc].reverse(), [sittingsDesc]);

  const inScopeSittings = useMemo(() => {
    if (!effectiveScope || !isFiltering(effectiveScope)) return sittingsDesc;
    return sittingsDesc.filter((s) => matchesSittingKey(s, effectiveScope));
  }, [sittingsDesc, effectiveScope]);

  const inScopePaperCount = useMemo(() => {
    const rows = inScopeSittings.length > 0 ? inScopeSittings : sittingsDesc;
    let count = 0;
    for (const sitting of rows) {
      for (const group of EXAM_GROUP_ORDER) {
        const cell = cells[paperKeyFromSittingGroup(sitting, group)];
        if (cell && cell.total > 0) count++;
      }
    }
    return count;
  }, [inScopeSittings, sittingsDesc, cells]);

  const getBrowseHref = useCallback(
    (sitting: string, group: ExamGroupId) => examPaperBrowseHref(sitting, group),
    [],
  );

  const rangeText = scopeRangeLabel(effectiveScope, sittingsAsc);
  const shownSittingCount =
    inScopeSittings.length > 0 ? inScopeSittings.length : sittingsDesc.length;

  return (
    <div className="space-y-6">
      {isDemo && (
        <Notice tone="warning">
          本機開發預覽（使用假作答紀錄顯示登入後的完成比例，不會寫入資料庫）
        </Notice>
      )}

      <PageHeader
        className="mb-0"
        title="歷年考題瀏覽"
        description="依梯次與考科瀏覽完整歷屆考卷與詳解，不計時、不交卷"
      />

      {sittingsDesc.length === 0 ? (
        <Card padding="none">
          <EmptyState
            icon={FileText}
            title="目前沒有歷年考題資料"
            action={
              <LinkButton href="/subjects" variant="primary" size="lg">
                前往科目瀏覽
              </LinkButton>
            }
          >
            暫時讀不到考卷清單，可以先從各科目章節瀏覽歷屆試題
          </EmptyState>
        </Card>
      ) : (
        <section aria-labelledby="exams-grid-title">
          <SectionTitle
            id="exams-grid-title"
            action={
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-meta text-ink-muted tabular-nums">
                <span>
                  {effectiveScope && isFiltering(effectiveScope)
                    ? `範圍：${rangeText}（${shownSittingCount} 梯次・共 ${inScopePaperCount} 卷）`
                    : `全部 ${shownSittingCount} 梯次・共 ${inScopePaperCount} 卷`}
                </span>
                <LinkButton href="/settings#scope" variant="plain">
                  調整範圍
                </LinkButton>
              </div>
            }
          >
            考卷一覽
          </SectionTitle>
          <Card padding="md">
            <PaperGrid
              mode="browse"
              sittings={sittingsDesc}
              groups={EXAM_GROUP_ORDER}
              cells={cells}
              inScopeSittings={inScopeSittings}
              showProgress={showProgress && showOverallProgress}
              getBrowseHref={getBrowseHref}
            />
          </Card>
        </section>
      )}
    </div>
  );
}
