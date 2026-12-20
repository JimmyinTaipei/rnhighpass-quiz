import Link from "next/link";
import { ListChecks } from "lucide-react";
import { ChapterSectionList } from "@/components/reading/SectionLinks";
import { ChapterTrendBar } from "@/components/reading/ChapterTrendBar";
import type { ChapterTrend } from "@/lib/content";
import { frequencyLevel, type ChapterMapData, type MapBlock } from "@/lib/knowledge/chapter-map";
import type { Topic } from "@/lib/types";
import { buttonClass } from "@/components/ui/primitives";
import { chapterFrequencyText, questionCountText } from "@/lib/question-sets";

interface ChapterMapProps {
  chapterId: number;
  data: ChapterMapData;
  query?: string;
  topics: Topic[];
  trend?: ChapterTrend | null;
}

/**
 * 章節頁的「考點總覽」：以 H2 為單位(題數多的 H3 另成一塊)，
 * 每塊列考頻、對應知識頁段落（「讀這幾段」，無段落時退回整篇膠囊）與「練這節」。
 * 點段落連結直接開知識面板（/k/<slug>?s=<anchor>）並捲到該段。
 */
export function ChapterMap({ chapterId, data, topics, trend, query = "" }: ChapterMapProps) {
  const topicId = new Map(topics.map((t) => [t.natural_key, t.id]));
  const withKnowledge = data.blocks.filter(
    (b) =>
      b.sections.length > 0 ||
      b.articles.length > 0 ||
      b.children.some((c) => c.sections.length > 0 || c.articles.length > 0),
  ).length;
  const blockCount = data.blocks.reduce((n, b) => n + 1 + b.children.length, 0);

  return (
    <div data-chapter-map>
      {trend && <ChapterTrendBar trend={trend} />}
      <p className="mb-4 text-meta text-ink-muted">
        全部歷年（含跨章）・{chapterFrequencyText(data.count)}・{blockCount} 個考點區塊・{withKnowledge}/{data.blocks.length} 節有知識重點
      </p>
      {data.blocks.map((b) => (
        <Block query={query} key={b.key} block={b} chapterId={chapterId} topicId={topicId} level={2} />
      ))}
    </div>
  );
}

function Block({
  query,
  block,
  chapterId,
  topicId,
  level,
}: {
  query: string;
  block: MapBlock;
  chapterId: number;
  topicId: Map<string, number>;
  level: 2 | 3;
}) {
  const tid = topicId.get(block.naturalKey);
  const Heading = level === 2 ? "h2" : "h3";
  const hasLinks = block.sections.length > 0 || block.articles.length > 0;

  return (
    <section
      id={tid ? `map-${tid}` : undefined}
      data-map-topic={level === 2 && tid ? tid : undefined}
      className={
        level === 2
          ? "mb-3 scroll-mt-[calc(4rem+var(--chrome-top))] rounded-card bg-inset p-4 sm:p-5"
          : "scroll-mt-[calc(4rem+var(--chrome-top))] py-2.5 first:pt-1 last:pb-1"
      }
    >
      {/* 手機上標題獨佔一行，考頻與「練這節」放下一行，長標題才不會被擠成直的 */}
      <div className="flex flex-col gap-1.5 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
        <Heading
          className={`min-w-0 sm:flex-1 ${level === 2 ? "text-title font-bold text-subj-deep" : "text-ui font-semibold text-ink-strong"}`}
        >
          {block.title}
        </Heading>
        <div className="flex shrink-0 items-center gap-2">
          {/* 小節的「歷年」已經寫在大節上，這裡只寫「18 題」 */}
          <Frequency count={block.count} short={level === 3} />
          {tid && (
            <Link
              href={`/chapters/${chapterId}/quiz?topic=${tid}&${query}`}
              className={buttonClass({ variant: "soft" })}
            >
              <ListChecks size={13} /> 刷本節
            </Link>
          )}
        </div>
      </div>

      {/* 2026-12-04：題數多的小節收進「常考小節」框，看得出是這一節底下的一部分 */}
      {block.children.length > 0 && (
        <div className="mt-4 rounded-card border border-line bg-card px-4 pt-2.5 pb-1.5">
          <p className="text-meta font-medium text-ink-muted">常考小節</p>
          <div className="divide-y divide-line">
            {block.children.map((c) => (
              <Block query={query} key={c.key} block={c} chapterId={chapterId} topicId={topicId} level={3} />
            ))}
          </div>
        </div>
      )}

      {hasLinks ? (
        <ChapterSectionList
          detailsId={`map-${block.key}-knowledge`}
          sections={block.sections}
          articles={block.articles}
          compact={level === 3}
        />
      ) : (
        level === 2 &&
        block.children.every((c) => c.sections.length === 0 && c.articles.length === 0) && (
          <p className="mt-3 text-meta text-ink-muted">這一節還沒有對應的知識頁。</p>
        )
      )}
    </section>
  );
}

/** 考頻：五格，題數越多亮越多格 */
function Frequency({ count, short = false }: { count: number; short?: boolean }) {
  const level = frequencyLevel(count);
  return (
    <span className="flex items-center gap-1.5" title={`考頻 ${level}/5・${questionCountText("S4", count)}（含跨章收錄）`}>
      <span aria-hidden className="flex gap-0.5">
        {[1, 2, 3, 4, 5].map((i) => (
          <span
            key={i}
            className={`h-2 w-2 rounded-full ${i <= level ? "bg-subj-accent" : "bg-fill-strong"}`}
          />
        ))}
      </span>
      <span className="text-meta tabular-nums text-ink-muted">{short ? `${count} 題` : questionCountText("S4", count)}</span>
    </span>
  );
}
