"use client";

import { useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Button, LinkButton } from "@/components/ui/primitives";
import { SittingRangeSelect } from "./SittingControls";

/**
 * 題目瀏覽的篩選：梯次區間(從…到…，下拉選單)。
 * 改網址參數，由 server 端篩題；網址沒有參數時預設套用全域題目範圍。
 */
export function SittingFilterBar({
  sittings,
  shown,
  children,
  inlineTrailing,
  exportAction,
  resetGroup = false,
  emptyState,
  label,
  effectiveFrom,
  effectiveTo,
  hasGlobalScope = false,
  isNarrowed = false,
}: {
  sittings: string[];
  shown: number;
  resetGroup?: boolean;
  children?: React.ReactNode;
  /** 緊接在「範圍 … 到 …」右側同一行的控制項（例如讀本章的「含跨章收錄」） */
  inlineTrailing?: React.ReactNode;
  exportAction?: React.ReactNode;
  emptyState?: React.ReactNode;
  /** 題數文字由頁面用 question-sets 組好傳進來(規格 A／規格 D)；沒傳就不顯示這一行 */
  label?: string;
  /** 實際生效的起訖梯次（網址優先，其次全域範圍，最後全部） */
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
  /** 使用者是否已設定全域題目範圍 */
  hasGlobalScope?: boolean;
  /** 目前範圍是否比這頁所有題目的頭尾更窄 */
  isNarrowed?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();
  const first = sittings[0] ?? "";
  const last = sittings[sittings.length - 1] ?? "";
  const currentFrom = effectiveFrom ?? searchParams.get("from") ?? first;
  const currentTo = effectiveTo ?? searchParams.get("to") ?? last;
  const hasUrlParams = searchParams.has("from") || searchParams.has("to");

  const replace = (patch: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (v === null) params.delete(k);
      else params.set(k, v);
    }
    if (resetGroup) params.delete("g");
    const qs = params.toString();
    startTransition(() => router.replace((qs ? `${pathname}?${qs}` : pathname) + location.hash, { scroll: false }));
  };

  // 有全域範圍時，網址要明寫起訖梯次才能覆蓋全域預設（網址 > 全域 > 全部）
  const applyRange = (from: string, to: string) => {
    if (hasGlobalScope) {
      replace({ from, to });
    } else {
      replace({ from: from === first ? null : from, to: to === last ? null : to });
    }
  };

  const showAll = () => {
    if (hasGlobalScope && first && last) {
      replace({ from: first, to: last });
    } else {
      replace({ from: null, to: null });
    }
  };

  return (
    <div
      data-sitting-filter-bar=""
      className={`mb-4 space-y-1.5 transition-opacity ${pending ? "opacity-60" : ""}`}
    >
      {/* 批次 B 35-4／R7 第 9 項：讀本章與看考題的範圍選單統一壓低至 32px（h-8），「含跨章收錄」緊接在範圍右側同一行 */}
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 [&_select]:h-8 [&_select]:min-h-8 [&_select]:py-0 [&_select]:text-meta">
        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1.5">
          <SittingRangeSelect
            sittings={sittings}
            from={currentFrom}
            to={currentTo}
            onChange={applyRange}
          />
          {inlineTrailing}
        </div>
        <div className="flex shrink-0 items-center gap-x-0.5 empty:hidden">
          {(isNarrowed || hasGlobalScope) && (
            <LinkButton href="/settings#scope" variant="plain" className="max-sm:px-2">
              改範圍
            </LinkButton>
          )}
          {isNarrowed && (
            <Button variant="plain" onClick={showAll} className="max-sm:px-2">
              看全部
            </Button>
          )}
          {hasGlobalScope && hasUrlParams && (
            <Button variant="plain" onClick={() => replace({ from: null, to: null })} className="max-sm:px-2">
              跟隨全域
            </Button>
          )}
        </div>
        {children}
        {exportAction && (
          <div className="ml-auto flex justify-end max-md:w-full max-md:pt-1.5">{exportAction}</div>
        )}
      </div>
      {label && <p className="text-meta text-ink-muted tabular-nums">{label}</p>}
      {shown === 0 && (emptyState ?? (
        <p className="rounded-card bg-inset px-4 py-3 text-ui text-ink">
          這個範圍沒有題目，換一個範圍試試
        </p>
      ))}
    </div>
  );
}
