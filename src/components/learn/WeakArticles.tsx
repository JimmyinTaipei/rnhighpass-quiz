import Link from "next/link";
import { Library } from "lucide-react";
import { FOCUS, LinkButton } from "@/components/ui/primitives";
import type { WeakArticle } from "@/lib/knowledge/exam";
import { cn } from "@/lib/utils";

/** 錯題最多的知識頁：先讀那一篇，再只練那一篇的錯題(錯題本、統計頁共用) */
export function WeakArticles({ articles }: { articles: WeakArticle[] }) {
  if (articles.length === 0) return null;
  return (
    <section className="mb-6">
      <h2 className="mb-3 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 text-title font-bold text-blue-deep">
        <Library size={18} className="self-center text-blue-accent" aria-hidden />
        <span>先讀這幾篇</span>
        <span className="text-meta font-normal text-ink-muted">（錯題相關章節）</span>
      </h2>
      <ol className="divide-y divide-line rounded-card bg-inset">
        {articles.map((a, i) => (
          <li key={a.slug} className="flex flex-col gap-2 px-4 py-2.5 sm:flex-row sm:items-center sm:gap-3">
            <div className="flex min-w-0 flex-1 items-baseline gap-3">
              <span className="w-5 shrink-0 text-meta text-ink-muted tabular-nums">{i + 1}</span>
              <Link href={`/learn/${a.slug}`} className={cn("min-w-0 flex-1 rounded-chip text-ui font-medium text-blue-deep hover:underline", FOCUS)}>
                {a.title}
              </Link>
            </div>
            <div className="flex shrink-0 items-center justify-between gap-3 pl-8 sm:justify-end sm:pl-0">
              <span className="shrink-0 whitespace-nowrap text-meta text-ink-muted tabular-nums">
                錯 {a.wrong} 題 / 共 {a.total} 題
              </span>
              <LinkButton href={`/learn/${a.slug}/quiz?pool=wrong`} variant="gray" className="shrink-0">
                練這篇的錯題
              </LinkButton>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
