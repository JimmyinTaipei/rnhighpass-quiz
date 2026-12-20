import "server-only";
import { cache } from "react";
import { privateChapters } from "./generated";
import { getChapterReadingAccess } from "./access";
import { getGlobalScope } from "../global-scope-server";
import { resolveSittingFilter } from "../global-scope";
import { matchesSittingId, sittingKeyFromId, type SittingFilter } from "../sitting-filter";
import { sameEdition, type Manuscript, type ReadingChunk } from "./types";

export const readDraft = cache(async (id: number) => {
  const access = await getChapterReadingAccess(id);
  if (!access.canShowPreviewEntry || !access.hasPreviewArtifact) return null;
  const m = await privateChapters[id]?.manifest?.().catch(() => null) as Manuscript | null;
  return m?.chapterId === id && m.sourceDigest && m.sections.length ? m : null;
});

export const readChunk = cache(async (m: Manuscript, key: string) => {
  const id = m.chapterId;
  if (!m?.sections.some(s => s.group === key)) return null;
  const chunk = await privateChapters[id][key]?.().catch(() => null) as ReadingChunk | null;
  return chunk?.key === key && sameEdition(m, chunk) ? chunk : null;
});

export async function previewScope(id: number, params: Record<string, string | string[] | undefined>) {
  const m = await readDraft(id);
  if (!m) return null;
  const scope = resolveSittingFilter(params, await getGlobalScope());
  const inRange = (qid: string) => matchesSittingId(qid, scope.filter);
  const sections = m.sections.map(s => ({
    ...s, main: s.main.filter(inRange), cross: s.cross.filter(inRange), practiceIds: s.practiceIds.filter(inRange),
  }));
  const sittings = [...new Set(m.sections.flatMap(s => [...s.main, ...s.cross])
    .map(sittingKeyFromId).filter((v): v is string => !!v))].sort();
  return { ...scope, sittings, manifest: { ...m, sections } };
}

export function scopeQuery(filter: SittingFilter) {
  const params = new URLSearchParams();
  if (filter.from) params.set("from", filter.from);
  if (filter.to) params.set("to", filter.to);
  return params.toString();
}
