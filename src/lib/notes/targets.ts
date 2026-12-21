import { resolveChapterSection } from "../chapter-reading/section-target";
import { parseChapterFavoriteTarget } from "../knowledge-favorites";
import { visit } from "unist-util-visit";
import { staticSource } from "../content/static-source";
import { knowledgeIndex, loadArticle } from "../knowledge";
import { KNOWLEDGE_TABLE_ID_RE, loadKnowledgeTableIndex } from "../knowledge/tables";
import { pairForKb, tablePairKey } from "../table-pairs";
import type { KnowledgeSection } from "../knowledge/types";
import type { NoteType } from "./sources";

// 跨科文章以第一個對應章節為主，沒有章節時保留未分類。
async function articleSubject(slug: string) {
  const name = knowledgeIndex.articles[slug]?.chapters[0]?.split("-")[0];
  return (await staticSource.getSubjects()).find(s => s.name === name)?.id ?? null;
}

export function kbTarget(id: string) {
  const [slug, part] = id.split("#");
  const article = knowledgeIndex.articles[slug];
  if (article?.slug !== slug) return null;
  if (part === undefined) return { id, article, section: null };
  const section = knowledgeIndex.sections[id];
  if (!section || section.slug !== slug || section.id !== part) return null;
  // 與 isMergedExamPoints 同步，合併後只存可定位的父段。
  const parent = knowledgeIndex.sections[slug + "#summary"];
  if (part === "exam-points" && parent && section.path.at(-1) === parent.title) {
    return { id: slug + "#summary", article, section: parent };
  }
  return { id, article, section };
}

export async function resolveTarget(type: NoteType, raw: string) {
  if (typeof raw !== "string" || !raw || raw.length > 256) return null;
  if (type === "kb") {
    const section = await resolveChapterSection(raw);
    const chapterId = section?.chapterId ?? parseChapterFavoriteTarget(raw);
    if (chapterId !== null) {
      if (!Number.isSafeInteger(chapterId)) return null;
      const chapter = await staticSource.getChapter(chapterId);
      return chapter && { type, id: raw, subject: chapter.subject_id };
    }
    const target = kbTarget(raw);
    return target && { type, id: target.id, subject: await articleSubject(target.article.slug) };
  }
  if (type === "table") {
    const id = tablePairKey(raw);
    const pair = pairForKb(id);
    if (KNOWLEDGE_TABLE_ID_RE.test(id)) {
      const ref = (await loadKnowledgeTableIndex())?.[id];
      if (!ref) return null;
      const pdf = pair && await staticSource.getTable(pair.pdf);
      return { type, id, subject: pdf?.subject_id ?? await articleSubject(ref.articleSlug) };
    }
    if (!id.startsWith("tbl_")) return null;
    const pdf = await staticSource.getTable(id);
    return pdf && { type, id, subject: pdf.subject_id };
  }
  if (type !== "question" || !/^[\w-]{1,80}$/.test(raw)) return null;
  const [q] = await staticSource.getQuestionMetaByIds([raw]);
  if (!q) return null;
  const chapter = q.primary_chapter_id && await staticSource.getChapter(q.primary_chapter_id);
  return { type, id: raw, subject: chapter ? chapter.subject_id : null };
}

// 由伺服器從靜態文章取得本頁所有表格鍵，包含引用文章內的表。
export async function articleTables(slug: string) {
  const article = await loadArticle(slug);
  if (!article) throw Error("article_unavailable");
  const ids = new Set<string>();
  function collect(root: KnowledgeSection["content"]) {
    visit(root, "element", node => {
      const id = node.properties["data-table-id"];
      if (node.tagName === "table" && typeof id === "string") ids.add(tablePairKey(id));
    });
  }
  function walk(section: KnowledgeSection) {
    collect(section.content);
    section.children.forEach(walk);
  }
  collect(article.intro);
  article.sections.forEach(walk);
  for (const embed of Object.values(article.embeds)) if (embed.section) walk(embed.section);
  return [...ids];
}
