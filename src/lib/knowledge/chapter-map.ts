import outlineJson from "@/data/knowledge/chapter-outline.json";
import chapterMapJson from "@/data/knowledge/chapter-map.json";
import chapterSectionMapJson from "@/data/knowledge/chapter-section-map.json";
import { examStatsFor } from "./exam";
import { knowledgeIndex } from "./index";

// 章節頁「考點總覽」與「題目檢視」的資料:分章題本大綱(題數)、知識頁段落對照與整篇對照。
// 全部是建置期產生的 JSON,只在 server 端使用。

interface OutlineH3 {
  title: string;
  count: number;
  block: boolean;
}
interface OutlineH2 {
  title: string;
  count: number;
  children: OutlineH3[];
}
interface OutlineChapter {
  fullTitle: string;
  count: number;
  topics: OutlineH2[];
}
interface Outline {
  separator: string;
  thresholds: { h2Split: number; h3Block: number };
  chapters: OutlineChapter[];
}

interface RawMapSection {
  slug: string;
  anchor: string;
  title: string;
  count: number;
}

const outline = outlineJson as unknown as Outline;
const chapterMap = chapterMapJson as unknown as {
  map: Record<string, string[]>;
  chapters: Record<string, { missing: string[] }>;
};
const chapterSectionMap = chapterSectionMapJson as unknown as Record<string, RawMapSection[]>;

// 各章末尾的混合題集合，不是一個主題，考點總覽不列
const SKIP = new Set(["綜合題型"]);

export interface MapArticle {
  slug: string;
  title: string;
  /** 這個段落裡跟該知識頁相關的題數 */
  count: number;
}

export interface MapSection {
  slug: string;
  anchor: string;
  /** 知識頁名稱 */
  articleTitle: string;
  /** 知識頁段落標題 */
  title: string;
  /** 本章節小節與該段落重疊的考題數（人工覆寫無重疊時為 0） */
  count: number;
}

export interface TopicKnowledgeLinks {
  sections: MapSection[];
  /** 段落連不到時退回整篇 */
  articles: MapArticle[];
}

export interface MapBlock {
  /** 「章節全名 > H2(> H3)」 */
  key: string;
  title: string;
  /** topics.natural_key(「H2」或「H2>H3」)，用來對到 topic id */
  naturalKey: string;
  count: number;
  /** 優先顯示的知識頁段落（依題數排序） */
  sections: MapSection[];
  /** 段落連不到時的整篇知識頁 fallback */
  articles: MapArticle[];
  /** 題數達獨立門檻的 H3(只有 H2 會有) */
  children: MapBlock[];
}

export interface ChapterMapData {
  count: number;
  blocks: MapBlock[];
  /** 每個有題目的 H2 都有知識頁：可以預設顯示考點總覽 */
  fullyCovered: boolean;
}

function articlesFor(key: string): MapArticle[] {
  return (chapterMap.map[key] ?? [])
    .map((slug) => ({
      slug,
      title: knowledgeIndex.articles[slug]?.title ?? slug,
      count: examStatsFor(slug)?.chapters.find((c) => c.key === key)?.count ?? 0,
    }))
    .sort((a, b) => b.count - a.count || a.title.localeCompare(b.title, "zh-Hant"));
}

function sectionsFor(key: string): MapSection[] {
  const raw = chapterSectionMap[key] ?? [];
  const out: MapSection[] = [];
  for (const s of raw) {
    const secMeta = knowledgeIndex.sections[`${s.slug}#${s.anchor}`];
    if (!secMeta) continue;
    out.push({
      slug: s.slug,
      anchor: s.anchor,
      articleTitle: knowledgeIndex.articles[s.slug]?.title ?? secMeta.articleTitle ?? s.slug,
      title: secMeta.title ?? s.title,
      count: s.count,
    });
  }
  return out;
}

export function chapterMapFor(fullTitle: string): ChapterMapData | null {
  const ch = outline.chapters.find((c) => c.fullTitle === fullTitle);
  if (!ch) return null;
  const sep = outline.separator;

  const blocks: MapBlock[] = ch.topics
    .filter((h2) => !SKIP.has(h2.title) && h2.count > 0)
    .map((h2) => {
      const key = [fullTitle, h2.title].join(sep);
      return {
        key,
        title: h2.title,
        naturalKey: h2.title,
        count: h2.count,
        sections: sectionsFor(key),
        articles: articlesFor(key),
        children: h2.children
          .filter((h3) => h3.block)
          .map((h3) => {
            const k3 = [key, h3.title].join(sep);
            return {
              key: k3,
              title: h3.title,
              naturalKey: `${h2.title}>${h3.title}`,
              count: h3.count,
              sections: sectionsFor(k3),
              articles: articlesFor(k3),
              children: [],
            };
          }),
      };
    });

  return {
    count: ch.count,
    blocks,
    fullyCovered: (chapterMap.chapters[fullTitle]?.missing.length ?? 1) === 0,
  };
}

/**
 * 章節題目檢視用：回傳 natural_key（「H2」或獨立「H2>H3」）→ 知識頁段落（無段落時附整篇 fallback）。
 */
export function topicKnowledgeFor(fullTitle: string): Map<string, TopicKnowledgeLinks> {
  const data = chapterMapFor(fullTitle);
  const out = new Map<string, TopicKnowledgeLinks>();
  if (!data) return out;
  for (const b of data.blocks) {
    if (b.sections.length > 0 || b.articles.length > 0) {
      out.set(b.naturalKey, { sections: b.sections, articles: b.articles });
    }
    for (const c of b.children) {
      if (c.sections.length > 0 || c.articles.length > 0) {
        out.set(c.naturalKey, { sections: c.sections, articles: c.articles });
      }
    }
  }
  return out;
}

/**
 * 考頻 1–5 級，依段落題數。切點取自全站 H2 題數分布(2026-09):
 * 中位數 11、第 75 百分位 23、第 90 百分位 40。
 */
export function frequencyLevel(count: number): number {
  if (count >= 40) return 5;
  if (count >= 23) return 4;
  if (count >= 11) return 3;
  if (count >= 5) return 2;
  return count > 0 ? 1 : 0;
}
