import { resolveChapterSection } from "../chapter-reading/section-target";
import { parseChapterFavoriteTarget } from "../knowledge-favorites";
import { chainPaperHref } from "../chain-store";
import { staticSource } from "../content/static-source";
import { loadKnowledgeTableIndex } from "../knowledge/tables";
import { noteQuestionTitle } from "../question-label";
import { canonicalTableHref, pairForKb, tablePairKey } from "../table-pairs";
import type { NoteOrigin } from "./collection";
import type { NoteType } from "./sources";
import { kbTarget } from "./targets";

// 收藏本與匯出共用標題和正式連結。只取需要的索引，失效的目標仍可匯出原文。
export async function noteOrigins(rows: { key: string; type: NoteType; id: string }[]) {
  const hasTables = rows.some(row => row.type === "table");
  const [questions, knowledge, tables] = await Promise.all([
    staticSource.getQuestionMetaByIds(rows.filter(row => row.type === "question").map(row => row.id)),
    hasTables ? loadKnowledgeTableIndex() : null,
    hasTables ? staticSource.getAllTables() : [],
  ]);
  const byId = new Map(questions.map(q => [q.id, q]));
  const pdfTitles = new Map(tables.map(t => [t.id, t.title]));
  const origins = new Map<string, NoteOrigin>();
  for (const { key, type, id } of rows) {
    if (type === "question") {
      const q = byId.get(id);
      origins.set(key, { title: noteQuestionTitle(id, q?.source_text), href: chainPaperHref(id), stem: q?.stem });
    } else if (type === "kb") {
      const sectionOrigin = await resolveChapterSection(id);
      const chapterId = sectionOrigin?.chapterId ?? parseChapterFavoriteTarget(id);
      if (chapterId !== null) {
        const chapter = await staticSource.getChapter(chapterId);
        if (chapter) origins.set(key, {
          title: chapter.full_title + (sectionOrigin ? "・" + sectionOrigin.title : ""),
          href: sectionOrigin?.href ?? "/chapters/" + chapter.id,
        });
        continue;
      }
      const target = kbTarget(id);
      if (!target) continue;
      const { article, section } = target;
      origins.set(key, {
        title: "〈" + article.title + "〉" + (section ? "・" + section.title : ""),
        href: "/learn/" + encodeURIComponent(article.slug) + (section ? "#" + encodeURIComponent(section.id) : ""),
      });
    } else if (type === "table") {
      const canonical = tablePairKey(id);
      const title = pdfTitles.get(pairForKb(canonical)?.pdf ?? canonical) ?? knowledge?.[canonical]?.title;
      if (title) origins.set(key, { title: title + "（表格）", href: canonicalTableHref(canonical) });
    }
  }
  return origins;
}
