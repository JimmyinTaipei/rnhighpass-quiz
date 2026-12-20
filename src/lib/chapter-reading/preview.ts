import "server-only";
import { cache } from "react";
import { privateChapters } from "./generated";
import { readPublicData } from "../public-data";
import { getPublicChapterReadingAccess, readPublicChapterManifest, getChapterReadingAccess } from "./access";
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

export const readApproved = cache(async (id: number) => {
  const access = await getPublicChapterReadingAccess(id);
  if (!access.publicAvailable || !access.approvedEntry) return null;
  const m = await readPublicChapterManifest(id, access.approvedEntry.revision) as Manuscript;
  return m?.sourceDigest && m.sections?.length ? m : null;
});

export const readChunk = cache(async (m: Manuscript, key: string, preview = true) => {
  const id = m.chapterId;
  if (!m?.sections.some(s => s.group === key)) return null;
  const chunk = preview
    ? await privateChapters[id]?.[key]?.().catch(() => null) as ReadingChunk | null
    : await readPublicData<ReadingChunk>("/chapter-reading/", id + "/" + m.revision + "/" + key + ".json").catch(() => null);
  return chunk?.key === key && sameEdition(m, chunk) ? chunk : null;
});

export async function readingScope(id: number, params: Record<string, string | string[] | undefined>, preview: boolean) {
  const m = await (preview ? readDraft(id) : readApproved(id));
  if (!m) return null;
  const scope = resolveSittingFilter(params, await getGlobalScope());
  const inRange = (qid: string) => matchesSittingId(qid, scope.filter);
  const allMain = new Set(m.sections.flatMap(s => s.main));
  const used = new Set<string>();
  const sections = m.sections.map(s => {
    const main = [...new Set(s.main)].filter(inRange);
    const cross = [...new Set(s.cross)].filter(q => !allMain.has(q) && inRange(q));
    const eligible = new Set(params.xchap === "1" ? [...main, ...cross] : main);
    const practiceIds = s.practiceIds.filter(q => {
      if (!eligible.has(q) || used.has(q)) return false;
      used.add(q);
      return true;
    });
    return { ...s, main, cross, practiceIds };
  });
  const sittings = [...new Set(m.sections.flatMap(s => [...s.main, ...s.cross])
    .map(sittingKeyFromId).filter((v): v is string => !!v))].sort();
  return { ...scope, sittings, manifest: { ...m, sections } };
}

export function scopeQuery(filter: SittingFilter, cross = false) {
  const params = new URLSearchParams();
  if (cross) params.set("xchap", "1");
  if (filter.from) params.set("from", filter.from);
  if (filter.to) params.set("to", filter.to);
  return params.toString();
}
