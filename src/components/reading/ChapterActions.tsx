"use client";

import { LinkPending } from "@/components/ui/LinkPending";
import { createContext, useContext } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { FileDown, ListChecks } from "lucide-react";
import { buttonClass } from "@/components/ui/primitives";

/**
 * 章節頁的「開始測驗」「匯出本章 PDF」(規格 A 第六節第 3 點)：
 * 預設只含主章題，勾「含跨章收錄」後兩個連結都加 xchap=1。
 *
 * 刷本章和匯出共用工具列的跨章選項。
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
  const params = useSearchParams();
  const router = useRouter();
  const withCross = params.get("xchap") === "1";
  function setWithCross(enabled: boolean) {
    const next = new URLSearchParams(params);
    if (enabled) next.set("xchap", "1");
    else next.delete("xchap");
    const hash = enabled ? location.hash : location.hash.replace(/^(#topic-\d+)-cross$/, "$1");
    router.push(location.pathname + (next.size ? "?" + next : "") + hash, { scroll: false });
  }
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

export function StartChapterQuiz({ variant = "subject", alignEnd }: { variant?: "subject" | "soft"; alignEnd?: boolean } = {}) {
  const ctx = useContext(ChapterActionsContext);
  if (!ctx || (!ctx.hasMain && ctx.crossCount === 0)) return null;
  const x = includeCross(ctx);
  const qs = new URLSearchParams();
  if (x) qs.set("xchap", "1");
  if (ctx.from) qs.set("from", ctx.from);
  if (ctx.to) qs.set("to", ctx.to);
  const quizHref = `/chapters/${ctx.chapterId}/quiz${qs.size ? `?${qs}` : ""}`;
  return (
    <Link href={quizHref} className={buttonClass({ variant, size: "md", className: alignEnd ? "ml-auto px-2.5 after:-inset-y-2" : "px-2.5 after:-inset-y-2" })}>
      <ListChecks size={15} /> 刷本章 <LinkPending />
    </Link>
  );
}

export function CrossChapterToggle() {
  const ctx = useContext(ChapterActionsContext);
  if (!ctx?.hasMain || !ctx.crossCount) return null;
  return (
    <label
      title="含跨章收錄"
      className="relative flex min-h-8 cursor-pointer items-center gap-1 whitespace-nowrap rounded-btn py-1 text-meta text-ink after:absolute after:inset-x-0 after:-inset-y-1.5 after:content-[''] hover:bg-hover md:gap-1.5 md:px-1.5"
    >
      <input
        type="checkbox"
        aria-label="含跨章收錄"
        checked={ctx.withCross}
        onChange={(e) => ctx.setWithCross(e.target.checked)}
        className="size-4 accent-(--color-blue-deep)"
      />
      <span>含跨章<span className="max-md:hidden">收錄</span></span>
    </label>
  );
}

export function ExportChapterPdf({ compact = false }: { compact?: boolean } = {}) {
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
      className={buttonClass({ variant: "gray" })}
    >
      <FileDown size={14} aria-hidden />
      {compact ? <span>匯出<span className="max-sm:hidden"> PDF</span></span> : "匯出 PDF"}
    </Link>
  );
}
