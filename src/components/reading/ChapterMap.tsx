import Link from "next/link";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import { toJsxRuntime } from "hast-util-to-jsx-runtime";
import type { Root } from "hast";
import { ListChecks } from "lucide-react";
import { ReferenceArticles } from "@/components/learn/ReferenceArticles";
import { getArticleSummaries } from "@/lib/knowledge";
import { frequencyLevel, type ChapterMapData, type MapArticle, type MapBlock } from "@/lib/knowledge/chapter-map";
import type { Topic } from "@/lib/types";
import { buttonClass } from "@/components/ui/primitives";
import { chapterFrequencyText, questionCountText } from "@/lib/question-sets";

interface ChapterMapProps {
  chapterId: number;
  data: ChapterMapData;
  topics: Topic[];
}

/**
 * 章節頁的「考點總覽」：以 H2 為單位(題數多的 H3 另成一塊)，
 * 每塊列考頻、考點精華、對到的知識頁與「練這節」。
 *
 * 知識頁用 ReferenceArticles(同知識頁「相關疾病」的列)，直接連到 /learn/<slug> 整頁
 * (2026-12-04 使用者：列表式的連結直接跳頁；題目卡裡的標籤才開側邊面板)；
 * 詳細內容都在知識頁，這裡只放「這章考什麼」。
 */
export function ChapterMap({ chapterId, data, topics }: ChapterMapProps) {
  const topicId = new Map(topics.map((t) => [t.natural_key, t.id]));
  const withArticles = data.blocks.filter(
    (b) => b.articles.length > 0 || b.children.some((c) => c.articles.length > 0),
  ).length;
  const blockCount = data.blocks.reduce((n, b) => n + 1 + b.children.length, 0);

  return (
    <div>
      <p className="mb-4 text-meta text-ink-muted">
        {chapterFrequencyText(data.count)}・{blockCount} 個考點區塊・{withArticles}/{data.blocks.length} 節有知識頁      </p>
      {data.blocks.map((b) => (
        <Block key={b.key} block={b} chapterId={chapterId} topicId={topicId} level={2} />
      ))}
    </div>
  );
}

function Block({
  block,
  chapterId,
  topicId,
  level,
}: {
  block: MapBlock;
  chapterId: number;
  topicId: Map<string, number>;
  level: 2 | 3;
}) {
  const tid = topicId.get(block.naturalKey);
  const Heading = level === 2 ? "h2" : "h3";

  return (
    <section
      id={tid ? `map-${tid}` : undefined}
      className={
        level === 2
          ? "mb-3 scroll-mt-4 rounded-card bg-(--surface-inset) p-4 sm:p-5"
          : "scroll-mt-4 py-2.5 first:pt-1 last:pb-1"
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
              href={`/chapters/${chapterId}/quiz?topic=${tid}`}
              className={buttonClass({ variant: "soft" })}
            >
              <ListChecks size={13} /> 練這節
            </Link>
          )}
        </div>
      </div>

      {block.points.length > 0 && (
        <ul className="mt-2 list-disc space-y-1 pl-5 text-ui leading-relaxed text-ink-strong marker:text-subj-accent">
          {block.points.map((p, i) => (
            <li key={i}>{renderPoint(p)}</li>
          ))}
        </ul>
      )}

      {/* 2026-12-04：題數多的小節收進「常考小節」框，看得出是這一節底下的一部分(原本只靠左邊一條線，像同一層) */}
      {block.children.length > 0 && (
        <div className="mt-4 rounded-card border border-line bg-card px-4 pt-2.5 pb-1.5">
          <p className="text-meta font-medium text-ink-muted">常考小節</p>
          <div className="divide-y divide-line">
            {block.children.map((c) => (
              <Block key={c.key} block={c} chapterId={chapterId} topicId={topicId} level={3} />
            ))}
          </div>
        </div>
      )}
      {/* 2026-12-04 使用者：順序是節名 → 常考小節 → 知識庫頁面；清單跟知識頁「延伸學習」的列同一個元件，
          點了直接進知識頁(不開側邊面板)。原本的膠囊＋數字看起來像標籤，數字也看不懂 */}
      {block.articles.length > 0 ? (
        <div className="mt-4">
          <h4 className="mb-1 text-base font-semibold text-deep">
            知識庫頁面 <span className="text-meta font-normal text-ink-muted">{block.articles.length}</span>
          </h4>
          <ReferenceArticles articles={summariesFor(block.articles)} showDraft={false} />
        </div>
      ) : (
        level === 2 &&
        block.children.every((c) => c.articles.length === 0) && (
          <p className="mt-3 text-meta text-ink-muted">這一節還沒有對應的知識頁。</p>
        )
      )}
    </section>
  );
}

/** 地圖資料只有 slug 與標題；清單列要完整摘要(英文名、系統、小兒標記) */
function summariesFor(articles: MapArticle[]) {
  const bySlug = new Map(getArticleSummaries().map((a) => [a.slug, a]));
  return articles.flatMap((a) => bySlug.get(a.slug) ?? []);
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
            className={`h-2 w-2 rounded-full ${i <= level ? "bg-subj-accent" : "bg-card-border"}`}
          />
        ))}
      </span>
      <span className="text-meta tabular-nums text-ink-muted">{short ? `${count} 題` : questionCountText("S4", count)}</span>
    </span>
  );
}

/** 考點是一小段 hast(通常是一個 <p>)。li 裡不需要段落間距，<p> 改成行內 */
function renderPoint(root: Root) {
  return toJsxRuntime(root, {
    Fragment,
    jsx,
    jsxs,
    components: { p: (props) => <>{props.children}</> },
  });
}
