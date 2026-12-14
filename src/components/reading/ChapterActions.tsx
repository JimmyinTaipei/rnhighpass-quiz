"use client";

import { createContext, useContext, useState } from "react";
import Link from "next/link";
import { FileDown, ListChecks } from "lucide-react";
import { buttonClass } from "@/components/ui/primitives";
import { pillGray } from "@/lib/ui";

/**
 * 章節頁的「開始測驗」「匯出本章 PDF」(規格 A 第六節第 3 點)：
 * 預設只含主章題，勾「含跨章收錄」後兩個連結都加 xchap=1。
 *
 * 2026-12-04 使用者：刷題、測驗一律在標題同一行的右上角(同科目總覽的「前往刷題」)，
 * 所以「開始測驗＋含跨章收錄」放標題列，「匯出本章 PDF」留在下方工具列；兩處共用勾選狀態。
 */
interface Ctx {
  chapterId: number;
  hasMain: boolean;
  crossCount: number;
  from: string | null;
  to: string | null;
  withCross: boolean;
  setWithCross: (v: boolean) => void;
}

const ChapterActionsContext = createContext<Ctx | null>(null);

export function ChapterActionsProvider({
  chapterId,
  hasMain,
  crossCount,
  from = null,
  to = null,
  children,
}: {
  chapterId: number;
  hasMain: boolean;
  crossCount: number;
  from?: string | null;
  to?: string | null;
  children: React.ReactNode;
}) {
  const [withCross, setWithCross] = useState(false);
  return (
    <ChapterActionsContext.Provider
      value={{ chapterId, hasMain, crossCount, from, to, withCross, setWithCross }}
    >
      {children}
    </ChapterActionsContext.Provider>
  );
}

/** 只有跨章題、沒有主章題的章：一定要含跨章才有題目可做 */
function includeCross(ctx: Ctx) {
  return !ctx.hasMain || ctx.withCross;
}

export function StartChapterQuiz() {
  const ctx = useContext(ChapterActionsContext);
  if (!ctx || (!ctx.hasMain && ctx.crossCount === 0)) return null;
  const x = includeCross(ctx);
  const qs = new URLSearchParams();
  if (x) qs.set("xchap", "1");
  if (ctx.from) qs.set("from", ctx.from);
  if (ctx.to) qs.set("to", ctx.to);
  const quizHref = `/chapters/${ctx.chapterId}/quiz${qs.size ? `?${qs}` : ""}`;
  return (
    <div className="flex shrink-0 flex-wrap items-center gap-3">
      {ctx.crossCount > 0 && ctx.hasMain && (
        <label className="-ml-1 flex min-h-(--tap) cursor-pointer items-center gap-2 rounded-btn px-1.5 text-meta text-ink hover:bg-hover">
          <input
            type="checkbox"
            checked={ctx.withCross}
            onChange={(e) => ctx.setWithCross(e.target.checked)}
            className="size-4 accent-(--color-blue-deep)"
          />
          含跨章收錄
        </label>
      )}
      <Link href={quizHref} className={buttonClass({ variant: "subject", size: "lg" })}>
        <ListChecks size={18} /> 刷本章
      </Link>
    </div>
  );
}

export function ExportChapterPdf() {
  const ctx = useContext(ChapterActionsContext);
  if (!ctx || (!ctx.hasMain && ctx.crossCount === 0)) return null;
  const x = includeCross(ctx);
  // D-1（12-11）：跟「開始測驗」一樣帶目前的梯次範圍，匯出的題目＝畫面上看到的題目
  const qs = new URLSearchParams({ source: "chapter", chapter: String(ctx.chapterId) });
  if (x) qs.set("xchap", "1");
  if (ctx.from) qs.set("from", ctx.from);
  if (ctx.to) qs.set("to", ctx.to);
  return (
    <Link
      href={`/print/questions?${qs.toString()}`}
      target="_blank"
      aria-label="匯出本章 PDF"
      title="匯出本章 PDF"
      className={`${pillGray} max-sm:px-2.5`}
    >
      <FileDown size={14} aria-hidden />
      <span className="sm:hidden">匯出</span>
      <span className="max-sm:hidden">匯出本章 PDF</span>
    </Link>
  );
}
