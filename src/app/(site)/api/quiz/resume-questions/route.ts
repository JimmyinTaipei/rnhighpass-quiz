import type { NextRequest } from "next/server";
import { staticSource } from "@/lib/content/static-source";
import { knowledgeForQuestions } from "@/lib/knowledge/exam";
import { isValidQuestionId, MAX_RESUME_QUESTIONS } from "@/lib/quiz-resume";

/** 2,500 題的題號約 41 KB（最長題號算到 55 KB）。公開端點，先擋過大的 body 再解析，避免佔滿 Worker 記憶體 */
const MAX_BODY_BYTES = 64 * 1024;

async function readLimitedText(req: NextRequest): Promise<string | null> {
  if (Number(req.headers.get("content-length")) > MAX_BODY_BYTES) return null;
  if (!req.body) return "";
  const reader = req.body.getReader();
  const decoder = new TextDecoder();
  let bytes = 0;
  let text = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return text + decoder.decode();
    bytes += value.byteLength;
    if (bytes > MAX_BODY_BYTES) {
      await reader.cancel().catch(() => {});
      return null;
    }
    text += decoder.decode(value, { stream: true });
  }
}

/**
 * 同組續答（UT-0 / D2）按指定題號取回原組題目與相關知識頁。
 *
 * 僅讀取公開靜態題庫（public/content-data/）與靜態知識對照表，
 * 不查詢 Supabase、不讀取 cookie，並在 src/proxy.ts 排除 auth refresh，
 * 確保 3,000 人續答的新增 Supabase 查詢數為 0。
 */
export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    const text = await readLimitedText(req);
    if (text === null) {
      return Response.json(
        { error: "too_large" },
        { status: 413, headers: { "Cache-Control": "no-store" } },
      );
    }
    body = JSON.parse(text);
  } catch {
    return Response.json(
      { error: "invalid_json" },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (!body || typeof body !== "object" || !Array.isArray((body as { ids?: unknown }).ids)) {
    return Response.json(
      { error: "invalid_ids" },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const rawIds = (body as { ids: unknown[] }).ids;
  if (rawIds.length === 0 || rawIds.length > MAX_RESUME_QUESTIONS) {
    return Response.json(
      { error: "invalid_length" },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const seen = new Set<string>();
  const orderedIds: string[] = [];
  for (const raw of rawIds) {
    if (!isValidQuestionId(raw) || seen.has(raw)) {
      return Response.json(
        { error: "invalid_id" },
        { status: 400, headers: { "Cache-Control": "no-store" } },
      );
    }
    seen.add(raw);
    orderedIds.push(raw);
  }

  const loaded = await staticSource.getQuestionsByIds(orderedIds);
  const byId = new Map(loaded.map((q) => [q.id, q]));
  const questions = [];
  const missingIds: string[] = [];
  for (const id of orderedIds) {
    const q = byId.get(id);
    if (q) questions.push(q);
    else missingIds.push(id);
  }

  return Response.json(
    {
      questions,
      missingIds,
      knowledgeByQuestion: knowledgeForQuestions(questions.map((q) => q.id)),
    },
    {
      headers: { "Cache-Control": "no-store" },
    },
  );
}
