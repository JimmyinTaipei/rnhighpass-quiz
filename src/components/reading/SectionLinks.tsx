import Link from "next/link";
import { BookOpenText, ChevronRight } from "lucide-react";
import type { MapArticle, MapSection } from "@/lib/knowledge/chapter-map";
import { relatedSectionCountText } from "@/lib/question-sets";

const MAX_VISIBLE_SECTIONS = 5;

function panelHref(slug: string, anchor?: string): string {
  return anchor ? `/k/${slug}?s=${encodeURIComponent(anchor)}` : `/k/${slug}`;
}

function SectionRow({ section }: { section: MapSection }) {
  return (
    <li>
      <Link
        href={panelHref(section.slug, section.anchor)}
        scroll={false}
        className="flex min-h-(--tap) items-center gap-2.5 px-3.5 py-2 text-left transition-colors duration-(--dur-fast) hover:bg-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blue-accent"
      >
        <BookOpenText size={15} aria-hidden className="shrink-0 text-subj-accent" />
        <span className="min-w-0 flex-1 text-ui [overflow-wrap:anywhere]">
          <span className="text-ink-muted">{section.articleTitle}</span>
          <span className="mx-1.5 text-ink-muted" aria-hidden>›</span>
          <span className="font-medium text-ink-strong">{section.title}</span>
        </span>
        {section.count > 0 && (
          <span className="shrink-0 text-meta tabular-nums text-ink-muted">
            {relatedSectionCountText(section.count)}
          </span>
        )}
        <ChevronRight size={15} aria-hidden className="shrink-0 text-ink-muted" />
      </Link>
    </li>
  );
}

function ArticleFallbackPills({
  articles,
  label,
}: {
  articles: MapArticle[];
  label: string;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-meta font-medium text-ink-muted">{label}</span>
      {articles.map((a) => (
        <Link
          key={a.slug}
          href={panelHref(a.slug)}
          scroll={false}
          className="inline-flex min-h-(--tap) items-center gap-1.5 rounded-full border border-line bg-card px-3 py-1.5 text-ui font-medium text-ink-strong transition-colors duration-(--dur-fast) hover:bg-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-accent"
        >
          <BookOpenText size={15} aria-hidden className="shrink-0 text-subj-accent" />
          <span>{a.title}</span>
        </Link>
      ))}
    </div>
  );
}

/**
 * 考點地圖用：「讀這幾段：〈知識頁名 › 段落名〉相關 N 題」，最多顯示 5 段、其餘收進「還有 N 段」；
 * 段落連不到時退回整篇膠囊。點了開知識面板並捲到該段。
 */
export function ChapterSectionList({
  detailsId,
  sections,
  articles,
  compact = false,
}: {
  detailsId: string;
  sections: MapSection[];
  articles: MapArticle[];
  compact?: boolean;
}) {
  if (sections.length === 0) {
    if (articles.length === 0) return null;
    return (
      <div className={compact ? "mt-2.5" : "mt-4"}>
        <ArticleFallbackPills articles={articles} label="讀這幾篇：" />
      </div>
    );
  }

  const head = sections.slice(0, MAX_VISIBLE_SECTIONS);
  const rest = sections.slice(MAX_VISIBLE_SECTIONS);

  return (
    <div className={compact ? "mt-2.5" : "mt-4"}>
      <p className="mb-1.5 text-meta font-medium text-ink-muted">
        讀這 <span className="tabular-nums">{sections.length}</span> 段
      </p>
      <ul
        aria-label="對應知識頁段落"
        className="divide-y divide-line overflow-hidden rounded-card border border-line bg-card"
      >
        {head.map((s) => (
          <SectionRow key={`${s.slug}#${s.anchor}`} section={s} />
        ))}
      </ul>
      {rest.length > 0 && (
        <details id={detailsId} className="group/more mt-1.5">
          <summary className="inline-flex min-h-(--tap) cursor-pointer list-none items-center gap-1.5 rounded-btn px-2 text-meta font-medium text-ink-muted transition-colors duration-(--dur-fast) hover:bg-hover hover:text-ink-strong [&::-webkit-details-marker]:hidden">
            <ChevronRight
              size={14}
              aria-hidden
              className="shrink-0 transition-transform duration-(--dur-fast) group-open/more:rotate-90"
            />
            <span>還有 {rest.length} 段</span>
          </summary>
          <ul
            aria-label="更多對應知識頁段落"
            className="mt-1 divide-y divide-line overflow-hidden rounded-card border border-line bg-card"
          >
            {rest.map((s) => (
              <SectionRow key={`${s.slug}#${s.anchor}`} section={s} />
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

/**
 * 題目檢視用：小節標題下一列「本節重點：〈知識頁名 › 段落名〉…」，最多 5 段、其餘收進「還有 N 段」；
 * 段落連不到時退回整篇膠囊。
 */
export function TopicSectionLinks({
  reading,
  detailsId,
  sections,
  articles,
}: {
  reading?: { href: string; title: string };
  detailsId: string;
  sections: MapSection[];
  articles: MapArticle[];
}) {
  if (!reading && sections.length === 0) {
    if (articles.length === 0) return null;
    return (
      <div className="mb-3 rounded-card border border-line bg-inset px-3.5 py-2.5">
        <ArticleFallbackPills articles={articles} label="本節重點：" />
      </div>
    );
  }

  const head = sections.slice(0, MAX_VISIBLE_SECTIONS);
  const rest = reading ? sections : sections.slice(MAX_VISIBLE_SECTIONS);

  const pill = (s: MapSection) => (
    <Link
      key={`${s.slug}#${s.anchor}`}
      href={panelHref(s.slug, s.anchor)}
      scroll={false}
      title={s.count > 0 ? `${s.articleTitle} › ${s.title}（${relatedSectionCountText(s.count)}）` : `${s.articleTitle} › ${s.title}`}
      className="inline-flex min-h-(--tap) max-w-full items-center gap-1.5 rounded-full border border-line bg-card px-3 py-1.5 text-meta font-medium text-ink-strong transition-colors duration-(--dur-fast) hover:bg-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-accent"
    >
      <BookOpenText size={14} aria-hidden className="shrink-0 text-subj-accent" />
      <span className="truncate">
        <span className="font-normal text-ink-muted">{s.articleTitle}</span>
        <span className="mx-1 text-ink-muted" aria-hidden>›</span>
        <span>{s.title}</span>
      </span>
      {s.count > 0 && (
        <span className="shrink-0 tabular-nums text-ink-muted">
          {relatedSectionCountText(s.count)}
        </span>
      )}
    </Link>
  );

  return (
    <div className="mb-3 rounded-card border border-line bg-inset px-3.5 py-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-meta font-medium text-ink-muted">本節重點：</span>
        {reading ? (
          <Link href={reading.href} prefetch={false} scroll={false}
            className="inline-flex min-h-(--tap) max-w-full items-center gap-1.5 rounded-full bg-subj-light px-3 py-1.5 text-meta font-medium text-subj-deep hover:underline focus-visible:outline-2 focus-visible:outline-blue-accent">
            <BookOpenText size={14} aria-hidden className="shrink-0" />
            <span>讀本章：{reading.title}</span>
          </Link>
        ) : head.map(pill)}
      </div>
      {(rest.length > 0 || (reading && articles.length > 0)) && (
        <details id={detailsId} className="group/more mt-1.5">
          <summary className="inline-flex min-h-(--tap) cursor-pointer list-none items-center gap-1.5 rounded-btn px-2 text-meta font-medium text-ink-muted transition-colors duration-(--dur-fast) hover:bg-hover hover:text-ink-strong [&::-webkit-details-marker]:hidden">
            <ChevronRight
              size={14}
              aria-hidden
              className="shrink-0 transition-transform duration-(--dur-fast) group-open/more:rotate-90"
            />
            <span>{reading ? "原文出處" : "還有"} {rest.length || articles.length} 段</span>
          </summary>
          <div className="mt-1.5 flex flex-wrap gap-2">
            {rest.length ? rest.map(pill) : <ArticleFallbackPills articles={articles} label="原文" />}
          </div>
        </details>
      )}
    </div>
  );
}
