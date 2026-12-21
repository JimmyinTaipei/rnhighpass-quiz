import type { Root } from "hast";

export interface ReadingStamp {
  chapterId: number;
  version: number;
  revision: string;
  sourceDigest: string;
}

export interface ReadingSection {
  key: string;
  parent: string | null;
  group: string;
  title: string;
  topicId: number;
  id: string;
  main: string[];
  cross: string[];
  practiceIds: string[];
}

export interface Manuscript extends ReadingStamp {
  status: "draft" | "review" | "approved";
  intro: { source: string; text: string }[];
  sections: ReadingSection[];
  anchors: Record<string, { id: string; item: string; group: string }>;
}

export interface Passage {
  wrapper?: string;
  source: string;
  title: string;
  id?: string;
  back?: string;
  articleTitle?: string;
  content?: Root;
  parts?: Passage[];
  embeds?: Passage[];
}

export interface ReadingChunk extends ReadingStamp {
  key: string;
  rows: {
    key: string;
    transition: Manuscript["intro"];
    blocks: Passage[];
    extensions: { source: string; title: string }[];
  }[];
}

export function sameEdition(a: ReadingStamp, b: ReadingStamp) {
  return a.chapterId === b.chapterId && a.version === b.version &&
    a.revision === b.revision && a.sourceDigest === b.sourceDigest;
}

/** 收集整個大節（含子節）所有去重的精選題 ID，供 API 回傳完整精選池 */
export function allGroupPracticeIds(sections: ReadingSection[], groupKey: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const s of sections) {
    if (s.group !== groupKey) continue;
    for (const id of s.practiceIds) {
      if (seen.has(id)) continue;
      seen.add(id);
      out.push(id);
    }
  }
  return out;
}

/**
 * 每個大節只留一個題目區，精選 0～3 題：
 * 依子節順序輪流各挑 1 題（round-robin），涵蓋該大節不同子主題且不重複。
 */
export function groupPracticeIds(sections: ReadingSection[], groupKey: string, limit = 3): string[] {
  const queues = sections
    .filter((s) => s.group === groupKey && s.practiceIds.length > 0)
    .map((s) => [...s.practiceIds]);
  const seen = new Set<string>();
  const out: string[] = [];
  while (out.length < limit && queues.some((q) => q.length > 0)) {
    for (const q of queues) {
      if (out.length >= limit) break;
      while (q.length > 0) {
        const next = q.shift()!;
        if (!seen.has(next)) {
          seen.add(next);
          out.push(next);
          break;
        }
      }
    }
  }
  return out;
}

export function showChapterOverview(status: Manuscript["status"], preview: boolean) {
  return preview || status !== "approved";
}
