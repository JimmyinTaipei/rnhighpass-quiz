import { ARTICLE_SLUGS } from "@/data/knowledge/article-slugs";
import { isMockGroupId, parsePaperSlug } from "./mock-exam/labels";
import { readPublicData } from "./public-data";
import { safeDecodeURIComponent } from "./routes";

const EXAM_PAPER_PARAM_RE = /^(\d{3}-\d)(m|-makeup)?$/;

/** 將 `/exams/[paper]/[group]` 的 paper 參數（115-3、106-2m、106-2-makeup）轉為靜態考卷鍵（106-2_makeup_BM） */
function toExamPaperKey(rawPaper: string, group: string): string | null {
  const m = EXAM_PAPER_PARAM_RE.exec(rawPaper);
  if (!m || !isMockGroupId(group)) return null;
  return m[2] ? `${m[1]}_makeup_${group}` : `${m[1]}_${group}`;
}

export type RouteDataReader = <T>(base: string, rel: string) => Promise<T | null>;

interface MetaSubset {
  subjects: { id: string }[];
  chapters: { id: number; subject_id: string }[];
  exam_papers: {
    exam_sitting: string;
    is_makeup: boolean;
    exam_group_id: string;
    question_count: number;
  }[];
}

interface TablesSubset {
  tables: { id: string }[];
}

interface TagsSubset {
  by_tag: Record<string, string[]>;
}

interface MetaIdSets {
  subjectIds: Set<string>;
  chapterIds: Set<number>;
  examPaperKeys: Set<string>;
}

const ARTICLE_SLUG_SET = new Set<string>(ARTICLE_SLUGS);
const CONTENT_BASE = "/content-data/";

/**
 * 動態路由參數存在性檢查（D-2）。
 *
 * 僅在記憶體快取已解析完成的純 Set（絕不跨請求共用進行中的 Promise，符合 Cloudflare Workers
 * 限制）；讀取靜態檔失敗時不快取並回傳 false（fail-open 交給路由自身與 generateMetadata 的
 * notFound() 處理，避免暫時性讀取錯誤把合法頁面誤判為 404）。
 */
export function createDynamicRouteValidator(reader: RouteDataReader = readPublicData) {
  let cachedMeta: MetaIdSets | null = null;
  let cachedTableIds: Set<string> | null = null;
  let cachedDiseaseTags: Set<string> | null = null;

  async function getMetaSets(): Promise<MetaIdSets | null> {
    if (cachedMeta) return cachedMeta;
    const raw = await reader<MetaSubset>(CONTENT_BASE, "meta.json");
    if (!raw) return null;

    const subjectsWithChapters = new Set<string>();
    const chapterIds = new Set<number>();
    for (const c of raw.chapters) {
      chapterIds.add(c.id);
      subjectsWithChapters.add(c.subject_id);
    }

    const subjectIds = new Set<string>();
    for (const s of raw.subjects) {
      if (subjectsWithChapters.has(s.id)) subjectIds.add(s.id);
    }

    const examPaperKeys = new Set<string>();
    for (const p of raw.exam_papers) {
      if (p.question_count <= 0) continue;
      const key = p.is_makeup
        ? `${p.exam_sitting}_makeup_${p.exam_group_id}`
        : `${p.exam_sitting}_${p.exam_group_id}`;
      examPaperKeys.add(key);
    }

    cachedMeta = { subjectIds, chapterIds, examPaperKeys };
    return cachedMeta;
  }

  async function getTableIds(): Promise<Set<string> | null> {
    if (cachedTableIds) return cachedTableIds;
    const raw = await reader<TablesSubset>(CONTENT_BASE, "tables.json");
    if (!raw) return null;
    cachedTableIds = new Set(raw.tables.map((t) => t.id));
    return cachedTableIds;
  }

  async function getDiseaseTags(): Promise<Set<string> | null> {
    if (cachedDiseaseTags) return cachedDiseaseTags;
    const raw = await reader<TagsSubset>(CONTENT_BASE, "tags.json");
    if (!raw) return null;
    const set = new Set<string>();
    for (const [tag, ids] of Object.entries(raw.by_tag)) {
      if (Array.isArray(ids) && ids.length > 0) set.add(tag);
    }
    cachedDiseaseTags = set;
    return cachedDiseaseTags;
  }

  return async function isInvalidDynamicRoute(pathname: string): Promise<boolean> {
    const clean = pathname.length > 1 && pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;
    const parts = clean.split("/").filter(Boolean);
    if (parts.length < 2) return false;

    const [first, second, third] = parts;

    if (first === "chapters" && (parts.length === 2 || (parts.length === 3 && third === "quiz"))) {
      if (!/^\d+$/.test(second)) return true;
      const meta = await getMetaSets();
      if (!meta) return false;
      return !meta.chapterIds.has(Number(second));
    }

    if (first === "subjects" && parts.length === 2) {
      const decoded = safeDecodeURIComponent(second);
      if (decoded === null) return true;
      const meta = await getMetaSets();
      if (!meta) return false;
      return !meta.subjectIds.has(decoded);
    }

    if (first === "tables" && parts.length === 2 && second !== "knowledge") {
      const decoded = safeDecodeURIComponent(second);
      if (decoded === null) return true;
      const tableIds = await getTableIds();
      if (!tableIds) return false;
      return !tableIds.has(decoded);
    }

    if (first === "exams" && parts.length === 3) {
      const rawPaper = safeDecodeURIComponent(second);
      const group = safeDecodeURIComponent(third);
      const key = rawPaper !== null && group !== null ? toExamPaperKey(rawPaper, group) : null;
      if (!key) return true;
      const meta = await getMetaSets();
      if (!meta) return false;
      return !meta.examPaperKeys.has(key);
    }

    if (first === "diseases" && parts.length === 2) {
      const tag = safeDecodeURIComponent(second);
      if (tag === null) return true;
      const diseaseTags = await getDiseaseTags();
      if (!diseaseTags) return false;
      return !diseaseTags.has(tag);
    }

    if (first === "mock-exam" && parts.length === 3) {
      const rawPaper = safeDecodeURIComponent(second);
      const group = safeDecodeURIComponent(third);
      const paper = rawPaper !== null ? parsePaperSlug(rawPaper) : null;
      if (!paper || !group || !isMockGroupId(group)) return true;
      const meta = await getMetaSets();
      if (!meta) return false;
      const key = paper.isMakeup
        ? `${paper.sitting}_makeup_${group}`
        : `${paper.sitting}_${group}`;
      return !meta.examPaperKeys.has(key);
    }

    if (first === "k" && parts.length === 2) {
      const slug = safeDecodeURIComponent(second);
      if (slug === null) return true;
      return !ARTICLE_SLUG_SET.has(slug);
    }

    return false;
  };
}

export const isInvalidDynamicRoute = createDynamicRouteValidator();
