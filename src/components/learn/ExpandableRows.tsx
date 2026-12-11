"use client";

import { Children, useState, type ReactNode } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { Button, ListCard } from "@/components/ui/primitives";

/**
 * 分組清單的收合：超過 `limit` 列時先顯示前 `limit` 列，下面一顆「展開其餘 N 篇」。
 * 長清單規則（docs/網站/UI/設計規範.md「長清單」）：卡片或連結清單的分組超過 5 項，先顯示前 5 項。
 * 列本身由 server 元件組好再傳進來（`children`），展開狀態不存。
 */
export function ExpandableRows({
  children,
  limit = 5,
  defaultExpanded = false,
  unit = "篇",
}: {
  children: ReactNode;
  limit?: number;
  /** 已經用篩選縮小範圍時，直接全部展開 */
  defaultExpanded?: boolean;
  unit?: string;
}) {
  const rows = Children.toArray(children);
  const [expanded, setExpanded] = useState(defaultExpanded);
  const collapsible = rows.length > limit;
  const visible = collapsible && !expanded ? rows.slice(0, limit) : rows;

  return (
    <>
      <ListCard>{visible}</ListCard>
      {collapsible && (
        <div className="mt-2 flex justify-center">
          <Button
            variant="plain"
            icon={expanded ? ChevronUp : ChevronDown}
            aria-expanded={expanded}
            onClick={() => setExpanded((v) => !v)}
          >
            {expanded ? "收合" : `展開其餘 ${rows.length - limit} ${unit}`}
          </Button>
        </div>
      )}
    </>
  );
}
