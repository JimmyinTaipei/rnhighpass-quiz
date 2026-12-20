import { PREVIEW_CACHE } from "@/lib/chapter-reading/policy";
import { getQuestionsByIds, getTablesForQuestions, getDiseaseTagsForQuestions, getOtherChaptersForQuestions } from "@/lib/data";
import { knowledgeForQuestions } from "@/lib/knowledge/exam";
import { readApproved, readChunk, readDraft } from "@/lib/chapter-reading/preview";
import { staticSource } from "@/lib/content/static-source";

const headers = { "Cache-Control": PREVIEW_CACHE, "X-Robots-Tag": "noindex" };
const denied = () => new Response(null, { status: 404, headers });

export async function GET(request: Request, ctx: RouteContext<"/api/chapter-reading/[chapterId]/[sectionKey]">) {
  const { chapterId, sectionKey } = await ctx.params;
  if (!/^[1-9]\d*$/.test(chapterId)) return denied();
  const id = Number(chapterId);
  try {
    const query = new URL(request.url).searchParams;
    const preview = query.get("published") !== "1";
    const m = await (preview ? readDraft(id) : readApproved(id));
    if (!m || query.get("digest") !== m.sourceDigest) return denied();
    if (query.has("check") && m.sections.some(s => s.group === sectionKey))
      return new Response(null, { status: 204, headers });
    if (query.has("practice")) {
      const s = m.sections.find(section => section.key === sectionKey);
      if (!s?.practiceIds.length) return denied();
      const ids = s.practiceIds;
      if (!preview) {
        const [questions, tables, diseaseTags, otherChapters] = await Promise.all([
          getQuestionsByIds(ids), getTablesForQuestions(ids), getDiseaseTagsForQuestions(ids),
          getOtherChaptersForQuestions(ids, id),
        ]);
        if (questions.length !== ids.length) return denied();
        const knowledge = knowledgeForQuestions(ids);
        const related = Object.fromEntries(ids.map(q => [q, {
          tables: tables.get(q)?.map(({ id, title }) => ({ id, title })),
          diseaseTags: diseaseTags.get(q), otherChapters: otherChapters.get(q), knowledge: knowledge[q],
        }]));
        return Response.json({ sourceDigest: m.sourceDigest, questions, related }, { headers });
      }
      const questions = await staticSource.getQuestionsByIds(ids);
      if (questions.length !== s.practiceIds.length) return denied();
      return Response.json({ sourceDigest: m.sourceDigest, questions }, { headers });
    }
    const chunk = await readChunk(m, sectionKey, preview);
    return chunk ? Response.json(chunk, { headers }) : denied();
  } catch {
    return new Response(null, { status: 503, headers });
  }
}
