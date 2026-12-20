import "server-only";
import { notFound } from "next/navigation";
import { toString } from "hast-util-to-string";
import { visit } from "unist-util-visit";
import { staticSource } from "@/lib/content/static-source";
import { crossIdsByTopic } from "@/lib/cross-placement";
import { loadArticle } from "@/lib/knowledge";
import type { KnowledgeSection } from "@/lib/knowledge/types";
import { topicAnchorId } from "@/lib/topic-tree";

export interface QuizEntry {
  main: number;
  cross: number;
  href: string;
}

type Outline = {
  highlights: [slug: string, starts: string[]][];
  sections: [topicId: number, sources: string[]][];
};

// 只排閱讀順序。題數與章節連結仍依原題庫，空的來源清單代表章末題目入口。
const samples: Record<"390" | "403", Outline> = {
  "390": {
    highlights: [
      ["nursing-process", ["五步驟", "初級", "護理診斷 PES", "成果目標", "評值"]],
    ],
    sections: [
      [6006, [
        "nursing-process#history", "nursing-process#vs-medical",
        "nursing-process#problem-solving", "nursing-process#characteristics",
      ]],
      [6007, [
        "nursing-process#assessment", "nursing-process#diagnosis", "nursing-process#planning",
        "nursing-process#implementation", "nursing-process#evaluation",
      ]],
      [6008, ["nursing-process#care-plan-form", "documentation-orders#soapier"]],
    ],
  },
  "403": {
    highlights: [
      ["nursing-administration-overview", ["管理過程", "最高衛生行政機關"]],
      ["management-theories", ["三個時期", "古典三學派", "新古典", "現代"]],
    ],
    sections: [
      [6058, [
        "nursing-administration-overview#concept", "nursing-administration-overview#process",
        "nursing-administration-overview#roles", "nursing-administration-overview#image",
      ]],
      [6060, ["nursing-administration-overview#health-admin", "organization-structure#types"]],
      [6059, ["management-theories#periods"]],
      [6061, ["management-theories#classical"]],
      [6062, ["management-theories#neoclassical"]],
      [6063, ["management-theories#modern", "leadership-theories#fiedler"]],
      [6064, []],
    ],
  },
};

export const theoryRows = [
  { label: "霍桑實驗", id: "hawthorne" },
  { label: "馬斯洛", id: "maslow" },
  { label: "X、Y 理論", id: "xy" },
];

function findSection(sections: KnowledgeSection[], id: string): KnowledgeSection | undefined {
  for (const section of sections) {
    if (section.id === id) return section;
    const child = findSection(section.children, id);
    if (child) return child;
  }
}

export async function loadSample(id: keyof typeof samples) {
  const outline = samples[id];
  const slugs = new Set(outline.sections.flatMap(([, sources]) => sources.map(s => s.split("#")[0])));
  const [chapter, topics, articles] = await Promise.all([
    staticSource.getChapter(Number(id)),
    staticSource.getTopics(Number(id)),
    Promise.all([...slugs].map(loadArticle)),
  ]);
  if (!chapter) notFound();

  function source(key: string) {
    const [slug, anchor] = key.split("#");
    const article = articles.find(a => a?.slug === slug);
    const section = article && findSection(article.sections, anchor);
    if (!article || !section) throw new Error(`找不到樣章段落 ${key}`);
    if (key !== "management-theories#neoclassical") return { article, section };

    // 三個入口指向同一張表內的原列，不改動 loadArticle 共用的快取。
    const content = structuredClone(section.content);
    visit(content, "element", node => {
      if (node.tagName !== "tr") return;
      const row = theoryRows.find(r => toString(node).startsWith(r.label));
      if (row) node.properties.id = row.id;
    });
    return { article, section: { ...section, content } };
  }

  const highlights = outline.highlights.map(([slug, starts]) => {
    const { article, section } = source(`${slug}#summary`);
    const list = section.content.children.find(n => n.type === "element" && n.tagName === "ul");
    if (list?.type !== "element") throw new Error(`找不到重點摘要 ${slug}`);
    const children = starts.map(prefix => {
      const item = list.children.find(n => n.type === "element" && n.tagName === "li" && toString(n).startsWith(prefix));
      if (!item) throw new Error(`找不到摘要條目 ${slug} ${prefix}`);
      return item;
    });
    return { article, content: { ...section.content, children: [{ ...list, children }] } };
  });

  const questions = await staticSource.getQuestionRefsByTopicIds(topics.map(t => t.id));
  const placements = crossIdsByTopic(chapter.full_title, topics);
  const sections = outline.sections.map(([topicId, sources]) => {
    const topic = topics.find(t => t.id === topicId);
    if (!topic) throw new Error(`找不到樣章考點 ${topicId}`);
    // 兩個樣章的題庫都只有大節和小節兩層。
    const ids = topics.filter(t => t.id === topicId || t.parent_topic_id === topicId).map(t => t.id);
    const main = questions.filter(q => q.topic_id != null && ids.includes(q.topic_id)).length;
    const cross = new Set(ids.flatMap(t => placements.get(t) ?? [])).size;
    // 只有跨章題時，直接展開收題小節的跨章區。
    const target = main === 0 ? ids.find(t => placements.has(t)) : undefined;
    const anchor = target ? `${topicAnchorId(target)}-cross` : topicAnchorId(topicId);
    const quiz: QuizEntry = { main, cross, href: `/chapters/${id}?view=quiz#${anchor}` };
    return { topic, items: sources.map(source), quiz };
  });
  const crossCount = new Set([...placements.values()].flat()).size;
  return { chapter, highlights, sections, mainCount: questions.length, crossCount };
}
