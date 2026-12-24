"use client";

import { LinkPending } from "@/components/ui/LinkPending";
import { createContext, useContext, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ChevronRight, Download, FileDown, ListChecks } from "lucide-react";
import { Sheet } from "@/components/ui/overlays";
import { Button, buttonClass, FOCUS } from "@/components/ui/primitives";
import type { PdfEdition } from "@/lib/pdf-downloads";
import { cn } from "@/lib/utils";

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
  pdfs: PdfEdition[];
}

const ChapterActionsContext = createContext<Ctx | null>(null);

export function ChapterActionsProvider({
  chapterId,
  hasMain,
  crossCount,
  from = null,
  to = null,
  pdfs = [],
  children,
}: {
  chapterId: number;
  hasMain: boolean;
  crossCount: number;
  from?: string | null;
  to?: string | null;
  /** 這一章可直接下載的多保命 PDF（只傳本章，不傳整份對照檔） */
  pdfs?: PdfEdition[];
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
      value={{ chapterId, hasMain, crossCount, from, to, withCross, setWithCross, pdfs }}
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

/** 「匯出 PDF」：直接下載多保命 PDF（不跟目前範圍），或依目前範圍開列印版 */
export function ExportChapterPdf({ compact = false }: { compact?: boolean } = {}) {
  const ctx = useContext(ChapterActionsContext);
  const [open, setOpen] = useState(false);
  if (!ctx) return null;
  const hasQuestions = ctx.hasMain || ctx.crossCount > 0;
  if (!hasQuestions && !ctx.pdfs.length) return null;
  // D-1（12-11）：跟「開始測驗」一樣帶目前的梯次範圍，匯出的題目＝畫面上看到的題目
  const qs = new URLSearchParams({ source: "chapter", chapter: String(ctx.chapterId) });
  if (includeCross(ctx)) qs.set("xchap", "1");
  if (ctx.from) qs.set("from", ctx.from);
  if (ctx.to) qs.set("to", ctx.to);
  return (
    <>
      <Button icon={FileDown} aria-label="匯出本章 PDF" title="匯出本章 PDF" aria-haspopup="dialog" onClick={() => setOpen(true)}>
        {compact ? <span>匯出<span className="max-sm:hidden"> PDF</span></span> : "匯出 PDF"}
      </Button>
      <Sheet open={open} onClose={() => setOpen(false)} title="匯出本章 PDF">
        <div className="space-y-5 p-4">
          {ctx.pdfs.map((edition) => (
            <section key={edition.label} aria-label={edition.label}>
              <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3">
                <h3 className="text-ui font-semibold text-ink-strong">{edition.label}</h3>
                <p className="text-meta text-ink-muted">PDF 日期 {edition.date}</p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {edition.files.map((file) => (
                  // 檔案由多保命網站以附件送出，點了直接下載，不會離開這一頁
                  <a
                    key={file.type}
                    href={file.href}
                    aria-label={`下載 ${edition.label}${file.type} PDF（${file.size}）`}
                    className={cn("flex min-h-(--tap) items-center gap-2 rounded-btn bg-subj-light px-3 py-2 text-subj-ink no-underline transition-colors hover:bg-subj-mid", FOCUS)}
                  >
                    <Download size={16} className="shrink-0" aria-hidden />
                    <span className="min-w-0 flex-1 text-ui font-medium">{file.type}</span>
                    <span className="text-meta whitespace-nowrap">{file.size}</span>
                  </a>
                ))}
              </div>
            </section>
          ))}
          {ctx.pdfs.length > 0 && (
            <p className="text-meta text-ink-muted">題本的答案集中在章末，詳解附每題解析。內容是上面日期的版本，不含網站之後的更新</p>
          )}
          {hasQuestions && (
            <Link
              href={`/print/questions?${qs.toString()}`}
              target="_blank"
              onClick={() => setOpen(false)}
              className={cn("flex min-h-(--tap) items-center gap-2 border-t border-line pt-4 text-ink no-underline hover:text-subj-deep", FOCUS)}
            >
              <span className="min-w-0 flex-1">
                <span className="block text-ui font-medium">依目前範圍匯出</span>
                <span className="block text-meta text-ink-muted">用現在選的梯次與跨章設定，開啟列印版另存 PDF</span>
              </span>
              <ChevronRight size={16} className="shrink-0" aria-hidden />
            </Link>
          )}
        </div>
      </Sheet>
    </>
  );
}
