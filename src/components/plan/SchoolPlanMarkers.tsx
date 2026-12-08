"use client";

import { useMemo } from "react";
import { Target } from "lucide-react";
import { Badge } from "@/components/ui/primitives";
import { useViewer } from "@/components/viewer/ViewerProvider";
import { todayTaipeiIso } from "@/data/exam-calendar";
import { useGuestSchoolPlans } from "@/lib/guest-plan";
import { partitionSchoolPlans, schoolPlanMarkerLabel } from "@/lib/plans";
import { useIsClient } from "@/lib/use-is-client";

/**
 * 讀取目前進行中學校考試涵蓋的章節對照（chapterId → 考試名稱陣列）。
 * - 已登入：直接讀 ViewerProvider（共用既有 /api/me 單次請求，零新增查詢）
 * - 未登入：讀 localStorage（自動排除已過期／已結束場次）
 */
export function useActiveSchoolChapterMap(): Map<number, string[]> {
  const isClient = useIsClient();
  const viewer = useViewer();
  const guestSchools = useGuestSchoolPlans();

  return useMemo(() => {
    const map = new Map<number, string[]>();
    if (!isClient) return map;

    if (viewer.loggedIn) {
      for (const sp of viewer.activeSchoolPlans) {
        for (const chId of sp.chapterIds) {
          const list = map.get(chId) ?? [];
          list.push(sp.title);
          map.set(chId, list);
        }
      }
      return map;
    }

    const { active } = partitionSchoolPlans(guestSchools, todayTaipeiIso());
    for (const sp of active) {
      for (const chId of sp.scope.chapterIds) {
        const list = map.get(chId) ?? [];
        list.push(sp.title);
        map.set(chId, list);
      }
    }
    return map;
  }, [isClient, viewer.loggedIn, viewer.activeSchoolPlans, guestSchools]);
}

/**
 * 科目頁與章節側欄用的學校考試標記（A-1；20b 改版）：
 * - 顯示學校考試名稱（來自 user_plans.title，去掉科目名、最多 6 字），完整名稱放 tooltip
 * - 顏色用警示色系（琥珀），不和五個考科色、藍色主色混淆
 * - 一章屬於多個學校考試時顯示第一個＋「+N」
 * - 不改排序、不隱藏其他章節；不在進行中學校考試範圍內時回傳 null，不佔版面
 */
export function SchoolPlanChapterBadge({
  chapterId,
  compact = false,
  iconOnly = false,
}: {
  chapterId: number;
  compact?: boolean;
  iconOnly?: boolean;
}) {
  const chapterMap = useActiveSchoolChapterMap();
  const titles = chapterMap.get(chapterId);
  if (!titles || titles.length === 0) return null;

  const tooltip = `學校考試：${titles.join("、")}`;
  const label = schoolPlanMarkerLabel(titles[0]);
  const extra = titles.length - 1;

  if (iconOnly) {
    return (
      <span
        title={tooltip}
        aria-label={tooltip}
        data-school-target="true"
        className="inline-flex shrink-0 items-center self-center text-warning-ink"
      >
        <Target size={14} aria-hidden />
      </span>
    );
  }

  if (compact) {
    return (
      <span
        title={tooltip}
        aria-label={tooltip}
        data-school-target="true"
        className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-warning-bg px-1.5 py-0.5 text-meta font-medium text-warning-ink"
      >
        <Target size={11} aria-hidden />
        <span>{label}</span>
        {extra > 0 && <span>+{extra}</span>}
      </span>
    );
  }

  return (
    <span title={tooltip} data-school-target="true" className="inline-flex shrink-0">
      <Badge tone="warning" icon={Target}>
        {label}
        {extra > 0 && <span className="tabular-nums">+{extra}</span>}
      </Badge>
    </span>
  );
}
