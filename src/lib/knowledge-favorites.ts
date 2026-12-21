import type { KnowledgePreview } from "./knowledge/types";

/** 整章收藏存入現有 user_knowledge_favorites.target，採 chapter-<id> 避開知識頁 slug（無 slug 以 chapter- 開頭） */
export const CHAPTER_FAVORITE_PREFIX = "chapter-";
const CHAPTER_FAVORITE_RE = /^chapter-([1-9]\d*)$/;

export function chapterFavoriteTarget(chapterId: number): string {
  return `${CHAPTER_FAVORITE_PREFIX}${chapterId}`;
}

export function parseChapterFavoriteTarget(target: string): number | null {
  const match = CHAPTER_FAVORITE_RE.exec(target);
  return match ? Number(match[1]) : null;
}

// 章節鍵沿用章稿的穩定 key，與整章、原篇 slug#anchor 各自獨立。
export function chapterSectionTarget(chapterId: number, key: string) {
  return chapterFavoriteTarget(chapterId) + "#" + key;
}

export function parseChapterSectionTarget(target: string) {
  const match = /^chapter-([1-9]\d*)#([\w~-]{1,90})$/.exec(target);
  return match && Number.isSafeInteger(Number(match[1]))
    ? { chapterId: Number(match[1]), key: match[2] } : null;
}

export interface ChapterFavoriteItem {
  target: string;
  chapterId: number;
  title: string;
  subjectId: string;
  subjectName: string;
  href: string;
}

export interface KnowledgeFavoriteMissingSection {
  /** 原始收藏鍵（"slug#段落id"） */
  key: string;
}

export interface KnowledgeFavoriteGroup {
  slug: string;
  title: string;
  href: string;
  /** 主分類系統代號（沒有時歸「其他」，21b #10） */
  systemId?: string;
  /** 主分類系統名稱（沒有時歸「其他」，21b #10） */
  systemName?: string;
  /** 整頁有沒有收藏(沒有時只是段落的分組標題) */
  pageSaved: boolean;
  sections: KnowledgePreview[];
  /** 文章還在、但已移除或改名的段落收藏 */
  missingSections?: KnowledgeFavoriteMissingSection[];
}

export interface KnowledgeFavoriteMissingItem {
  /** 整篇已移除或改名的原始收藏鍵（"slug"、"slug#段落id" 或 "chapter-<id>"） */
  target: string;
}

export interface GroupedKnowledgeFavorites {
  chapters: ChapterFavoriteItem[];
  groups: KnowledgeFavoriteGroup[];
  missing: KnowledgeFavoriteMissingItem[];
}

export interface KnowledgeFavoriteLookup {
  articles: Record<string, { title: string; system?: string } | undefined>;
  chapters?: Record<
    string,
    { chapterId: number; title: string; subjectId: string; subjectName: string; href: string } | undefined
  >;
  sectionOrder: readonly string[];
  hrefFor: (target: string) => string;
  previewFor: (target: string) => KnowledgePreview | null;
  domainName?: (systemId: string) => string | undefined;
}

/**
 * 收藏的章節頁與知識頁分組（最近收藏的頁在前），段落依頁內順序；
 * 若章節、整頁或段落已移除／改名，不靜默丟棄，保留為已移除項目讓學生仍能取消收藏，
 * 確保頁籤總數與清單筆數一致（C-5）。
 */
export function groupKnowledgeFavoritesWithLookup(
  rows: readonly { target: string }[],
  lookup: KnowledgeFavoriteLookup,
): GroupedKnowledgeFavorites {
  const chapters: ChapterFavoriteItem[] = [];
  const groups = new Map<string, KnowledgeFavoriteGroup>();
  const missing: KnowledgeFavoriteMissingItem[] = [];
  const seen = new Set<string>();
  const orderIndex = new Map<string, number>(lookup.sectionOrder.map((k, i) => [k, i]));

  for (const { target } of rows) {
    if (!target || seen.has(target)) continue;
    seen.add(target);

    if (parseChapterFavoriteTarget(target) !== null || parseChapterSectionTarget(target)) {
      const chapter = lookup.chapters?.[target];
      if (chapter) {
        chapters.push({ target, ...chapter });
      } else {
        missing.push({ target });
      }
      continue;
    }

    const hashIdx = target.indexOf("#");
    const slug = hashIdx >= 0 ? target.slice(0, hashIdx) : target;
    const sectionId = hashIdx >= 0 ? target.slice(hashIdx + 1) : "";
    const article = lookup.articles[slug];

    if (!article) {
      missing.push({ target });
      continue;
    }

    const systemId = article.system || undefined;
    const systemName = systemId ? lookup.domainName?.(systemId) : undefined;
    const g = groups.get(slug) ?? {
      slug,
      title: article.title,
      href: lookup.hrefFor(slug),
      systemId: systemName ? systemId : undefined,
      systemName,
      pageSaved: false,
      sections: [],
      missingSections: [],
    };

    if (!sectionId) {
      g.pageSaved = true;
    } else {
      const preview = lookup.previewFor(target);
      if (preview) {
        g.sections.push(preview);
      } else {
        g.missingSections = g.missingSections ?? [];
        g.missingSections.push({ key: target });
      }
    }
    groups.set(slug, g);
  }

  const pos = (p: KnowledgePreview) => orderIndex.get(p.key) ?? Number.MAX_SAFE_INTEGER;
  for (const g of groups.values()) {
    g.sections.sort((a, b) => pos(a) - pos(b));
  }

  return { chapters, groups: [...groups.values()], missing };
}

/** 計算分組後實際渲染的收藏項目總筆數（應與頁籤數字完全一致） */
export function countGroupedKnowledgeFavorites(grouped: GroupedKnowledgeFavorites): number {
  let total = grouped.chapters.length + grouped.missing.length;
  for (const g of grouped.groups) {
    if (g.pageSaved) total += 1;
    total += g.sections.length;
    total += g.missingSections?.length ?? 0;
  }
  return total;
}
