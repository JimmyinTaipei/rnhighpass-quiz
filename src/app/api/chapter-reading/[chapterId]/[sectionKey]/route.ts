import { PREVIEW_CACHE } from "@/lib/chapter-reading/policy";
import { readChunk, readDraft } from "@/lib/chapter-reading/preview";
import { staticSource } from "@/lib/content/static-source";

const headers = { "Cache-Control": PREVIEW_CACHE, "X-Robots-Tag": "noindex" };
const denied = () => new Response(null, { status: 404, headers });

export async function GET(request: Request, ctx: RouteContext<"/api/chapter-reading/[chapterId]/[sectionKey]">) {
  const { chapterId, sectionKey } = await ctx.params;
  if (!/^[1-9]\d*$/.test(chapterId)) return denied();
  const id = Number(chapterId);
  try {
    const m = await readDraft(id);
    const query = new URL(request.url).searchParams;
    if (!m || query.get("digest") !== m.sourceDigest) return denied();
    if (query.has("check") && m.sections.some(s => s.group === sectionKey))
      return new Response(null, { status: 204, headers });
    if (query.has("practice")) {
      const s = m.sections.find(section => section.key === sectionKey);
      if (!s?.practiceIds.length) return denied();
      const questions = await staticSource.getQuestionsByIds(s.practiceIds);
      if (questions.length !== s.practiceIds.length) return denied();
      return Response.json({ sourceDigest: m.sourceDigest, questions }, { headers });
    }
    const chunk = await readChunk(m, sectionKey);
    return chunk ? Response.json(chunk, { headers }) : denied();
  } catch {
    return new Response(null, { status: 503, headers });
  }
}
