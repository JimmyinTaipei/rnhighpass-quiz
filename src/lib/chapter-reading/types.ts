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
