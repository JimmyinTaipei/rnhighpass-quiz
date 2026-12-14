import { subjectGroup } from "../subject-groups";
import { cache } from "react";
import { getTopDiseaseTags } from "./disease-tags";
import { isMockGroupId, type MockGroupId, type PaperKey } from "../mock-exam/labels";
import { readPublicData } from "../public-data";
import { matchesSitting } from "../sitting-filter";
import type {
  Chapter,
  ComparisonTable,
  Question,
  QuestionImage,
  QuestionTag,
  Subject,
  Topic,
} from "../types";
import type {
  ChapterRef,
  ChapterTrend,
  ContentSource,
  DiseaseTagSummary,
  ExamPaper,
  MockQuestion,
  PaperBrowseQuestion,
  QuestionMeta,
  QuestionRef,
  QuizScope,
  StaticChapterFile,
  StaticMetaFile,
  StaticPaperFile,
  StaticQuestionEntry,
  StaticTablesFile,
  StaticTagsFile,
  TableChapterCount,
} from "./types";

const CONTENT_BASE = "/content-data/";

interface QuizIndexData {
  sittings: string[];
  subjects: Record<string, [string, number, number][]>;
}

/**
 * Postgres 本資料庫的 collation 是 en_US.UTF-8（見 P1 實測驗證，9,210 題與
 * ORDER BY id 100% 吻合），與 ASCII 順序的差別在於 '106-2_makeup_*' 排在
 * '106-2_MS_*'／'OP'／'PC' 之前。
 */
const pgCollator = new Intl.Collator("en-US");
function comparePgId(a: string, b: string): number {
  return pgCollator.compare(a, b);
}

/** 考卷＝題號最後一個 '_' 之前的部分（105-1_FA_073 → 105-1_FA） */
function paperOf(questionId: string): string | null {
  const idx = questionId.lastIndexOf("_");
  return idx > 0 ? questionId.slice(0, idx) : null;
}

/** 過濾出題幹附帶的考卷掃描圖檔名（排除選項內嵌圖） */
function stemImagesOf(images: QuestionImage[]): string[] {
  return images
    .filter((img) => img.source_kind === "scanned_exam" && img.option_letter === null)
    .map((img) => img.filename)
    .sort((a, b) => comparePgId(a, b));
}

/** 還原成純 Question（與 Supabase questions.select("*") 回傳的鍵完全一致；有題幹掃描圖時附帶 images） */
function toQuestion(entry: StaticQuestionEntry): Question {
  const images = stemImagesOf(entry.images);
  return {
    id: entry.id,
    source_text: entry.source_text,
    exam_sitting: entry.exam_sitting,
    is_makeup: entry.is_makeup,
    exam_group_id: entry.exam_group_id,
    question_no: entry.question_no,
    primary_chapter_id: entry.primary_chapter_id,
    topic_id: entry.topic_id,
    stem: entry.stem,
    option_a: entry.option_a,
    option_b: entry.option_b,
    option_c: entry.option_c,
    option_d: entry.option_d,
    answer: entry.answer,
    explanation_text: entry.explanation_text,
    ref: entry.ref,
    key_point: entry.key_point,
    correct_reason: entry.correct_reason,
    wrong_options_reason: entry.wrong_options_reason,
    extra_notes: entry.extra_notes,
    edited_fields: entry.edited_fields,
    edited_at: entry.edited_at,
    ...(images.length > 0 ? { images } : {}),
  };
}

function toTable(entry: { question_ids: string[] } & ComparisonTable): ComparisonTable {
  return {
    id: entry.id,
    title: entry.title,
    reason: entry.reason,
    scope: entry.scope,
    subject_id: entry.subject_id,
    headers: entry.headers,
    rows: entry.rows,
    edited_fields: entry.edited_fields,
    edited_at: entry.edited_at,
  };
}

// ===== 單一請求內的快取與索引（React cache()） =====

export type StaticDataReader = <T>(base: string, rel: string) => Promise<T | null>;

interface MetaIndex {
  raw: StaticMetaFile;
  subjectById: Map<string, Subject>;
  chapterById: Map<number, Chapter>;
  chapterByFullTitle: Map<string, number>;
  topicsByChapter: Map<number, Topic[]>;
  topicById: Map<number, Topic>;
  topicByChapterAndNaturalKey: Map<string, number>;
  questionCounts: Map<number, number>;
  chapterTrends: Map<number, ChapterTrend>;
}

interface TablesIndex {
  all: ComparisonTable[];
  tableById: Map<string, ComparisonTable>;
  questionIdsByTable: Map<string, string[]>;
  tablesByQuestion: Map<string, ComparisonTable[]>;
}

interface TagsIndex {
  raw: StaticTagsFile;
  dzTagsByQuestion: Map<string, string[]>;
}

interface RequestQuestionStore {
  byId: Map<string, StaticQuestionEntry>;
  inFlightChapters: Set<Promise<StaticChapterFile | null>>;
}

/**
 * 建立靜態內容資料來源（預設讀 public/content-data/，並以 React cache() 單請求去重）。
 * 接受自訂 reader 讓驗證腳本可直接對任意暫存匯出目錄呼叫全部 32 個 ContentSource 函式。
 */
export function createStaticSource(reader: StaticDataReader = readPublicData): ContentSource {
  const loadMeta = cache(async (): Promise<MetaIndex> => {
    const raw = await reader<StaticMetaFile>(CONTENT_BASE, "meta.json");
    if (!raw) throw new Error("缺少靜態檔 public/content-data/meta.json，請先執行 export_static_content.py");

    const subjectById = new Map<string, Subject>();
    for (const s of raw.subjects) subjectById.set(s.id, s);

    const chapterById = new Map<number, Chapter>();
    const chapterByFullTitle = new Map<string, number>();
    for (const c of raw.chapters) {
      chapterById.set(c.id, c);
      chapterByFullTitle.set(c.full_title, c.id);
    }

    const topicsByChapter = new Map<number, Topic[]>();
    const topicById = new Map<number, Topic>();
    const topicByChapterAndNaturalKey = new Map<string, number>();
    for (const t of raw.topics) {
      topicById.set(t.id, t);
      const list = topicsByChapter.get(t.chapter_id) ?? [];
      list.push(t);
      topicsByChapter.set(t.chapter_id, list);
      topicByChapterAndNaturalKey.set(`${t.chapter_id}|${t.natural_key}`, t.id);
    }

    const questionCounts = new Map<number, number>(raw.chapter_question_counts);
    const chapterTrends = new Map<number, ChapterTrend>();
    if (raw.chapter_trends) {
      const { years, recent_years, prev_years, chapters } = raw.chapter_trends;
      for (const [cidStr, entry] of Object.entries(chapters)) {
        const chapterId = Number(cidStr);
        if (!Number.isInteger(chapterId)) continue;
        chapterTrends.set(chapterId, {
          chapterId,
          total: entry.total,
          recent5: entry.recent5,
          prev5: entry.prev5,
          recentYears: recent_years,
          prevYears: prev_years,
          yearly: years.map((year, i) => ({ year, count: entry.by_year[i] ?? 0 })),
        });
      }
    }

    return {
      raw,
      subjectById,
      chapterById,
      chapterByFullTitle,
      topicsByChapter,
      topicById,
      topicByChapterAndNaturalKey,
      questionCounts,
      chapterTrends,
    };
  });

  /**
   * 同一個 Worker 執行個體內快取 tables.json 解析後的純資料索引（TablesIndex）。
   * 不在模組層級共用進行中的 Promise（Cloudflare Workers 禁止跨請求共用 I/O）；
   * 單一請求內仍以 React cache() 去重，讀取失敗時不快取、下次呼叫可重試。
   */
  let cachedTables: TablesIndex | null = null;
  const loadTables = cache(async (): Promise<TablesIndex> => {
    if (cachedTables) return cachedTables;
    const raw = await reader<StaticTablesFile>(CONTENT_BASE, "tables.json");
    if (!raw) throw new Error("缺少靜態檔 public/content-data/tables.json，請先執行 export_static_content.py");

    const all: ComparisonTable[] = [];
    const tableById = new Map<string, ComparisonTable>();
    const questionIdsByTable = new Map<string, string[]>();
    const tablesByQuestion = new Map<string, ComparisonTable[]>();

    for (const entry of raw.tables) {
      const tbl = toTable(entry);
      all.push(tbl);
      tableById.set(tbl.id, tbl);
      questionIdsByTable.set(tbl.id, entry.question_ids);
      for (const qid of entry.question_ids) {
        const list = tablesByQuestion.get(qid) ?? [];
        list.push(tbl);
        tablesByQuestion.set(qid, list);
      }
    }
    // 與 question_tables PK (question_id, table_id) 的回傳順序對齊
    for (const list of tablesByQuestion.values()) {
      list.sort((a, b) => comparePgId(a.id, b.id));
    }

    const index: TablesIndex = { all, tableById, questionIdsByTable, tablesByQuestion };
    cachedTables = index;
    return index;
  });

  const loadTags = cache(async (): Promise<TagsIndex> => {
    const raw = await reader<StaticTagsFile>(CONTENT_BASE, "tags.json");
    if (!raw) throw new Error("缺少靜態檔 public/content-data/tags.json，請先執行 export_static_content.py");

    const dzTagsByQuestion = new Map<string, string[]>();
    if (raw.by_question) {
      for (const [qid, tags] of Object.entries(raw.by_question)) {
        dzTagsByQuestion.set(qid, tags);
      }
    } else {
      const tagOrder = raw.by_tag_order?.length ? raw.by_tag_order : Object.keys(raw.by_tag);
      for (const tag of tagOrder) {
        const qids = raw.by_tag[tag];
        if (!qids) continue;
        for (const qid of qids) {
          const list = dzTagsByQuestion.get(qid) ?? [];
          list.push(tag);
          dzTagsByQuestion.set(qid, list);
        }
      }
    }

    return { raw, dzTagsByQuestion };
  });

  const loadQuizIndex = cache(async (): Promise<QuizIndexData> => {
    const raw = await reader<QuizIndexData>("/", "quiz-index.json");
    if (!raw) throw new Error("缺少靜態檔 public/quiz-index.json，請先執行 export_quiz_index.py");
    return raw;
  });

  /** 同一請求內共用已讀進來的題目（章節檔與考卷檔共享），避免重複讀檔 */
  const getQuestionStore = cache(
    (): RequestQuestionStore => ({
      byId: new Map(),
      inFlightChapters: new Set(),
    }),
  );

  const loadChapterFile = cache(async (chapterId: number): Promise<StaticChapterFile | null> => {
    const store = getQuestionStore();
    const promise = reader<StaticChapterFile>(CONTENT_BASE, `chapters/${chapterId}.json`);
    store.inFlightChapters.add(promise);
    try {
      const data = await promise;
      if (data) {
        for (const q of data.questions) store.byId.set(q.id, q);
        if (data.cross_questions) {
          for (const q of data.cross_questions) store.byId.set(q.id, q);
        }
      }
      return data;
    } finally {
      store.inFlightChapters.delete(promise);
    }
  });

  const loadPaperFile = cache(async (paper: string): Promise<StaticPaperFile | null> => {
    const store = getQuestionStore();
    const data = await reader<StaticPaperFile>(CONTENT_BASE, `papers/${paper}.json`);
    if (data) {
      for (const q of data.questions) store.byId.set(q.id, q);
    }
    return data;
  });

  /** 依題號批次取得完整靜態題目條目；優先重用本請求已載入的章節／考卷快取 */
  async function loadQuestionEntriesByIds(ids: string[]): Promise<StaticQuestionEntry[]> {
    if (ids.length === 0) return [];
    const uniqueIds = [...new Set(ids)];
    const store = getQuestionStore();

    // 若同請求有正在讀取中的章節檔（例如 Promise.all 同時讀主章與跨章題），先等它落袋，
    // 常能省掉數十份考卷檔的讀取。
    if (store.inFlightChapters.size > 0) {
      await Promise.all([...store.inFlightChapters]);
    }

    const missingPapers = new Set<string>();
    for (const id of uniqueIds) {
      if (store.byId.has(id)) continue;
      const p = paperOf(id);
      if (p) missingPapers.add(p);
    }
    if (missingPapers.size > 0) {
      const loaded = await Promise.all([...missingPapers].map((p) => loadPaperFile(p)));
      // 獨立腳本（非 RSC render）下 React cache() 不會跨呼叫共用 store，這裡把回傳內容也收進本函式的 store
      for (const file of loaded) {
        if (!file) continue;
        for (const q of file.questions) store.byId.set(q.id, q);
      }
    }

    const entries: StaticQuestionEntry[] = [];
    for (const id of uniqueIds) {
      const entry = store.byId.get(id);
      if (entry) entries.push(entry);
    }
    return entries;
  }

  // ===== ContentSource 實作 =====

  return {
  async getSubjects(): Promise<Subject[]> {
    const { raw } = await loadMeta();
    return [...raw.subjects];
  },

  async getSubject(subjectId: string): Promise<Subject | null> {
    const { subjectById } = await loadMeta();
    return subjectById.get(subjectId) ?? null;
  },

  async getChapters(subjectId: string): Promise<Chapter[]> {
    const { raw } = await loadMeta();
    return raw.chapters.filter((c) => c.subject_id === subjectId);
  },

  async getAllChapters(): Promise<Chapter[]> {
    const { raw } = await loadMeta();
    return [...raw.chapters];
  },

  async getQuestionCountsByChapter(chapterIds: number[]): Promise<Map<number, number>> {
    const counts = new Map<number, number>();
    if (chapterIds.length === 0) return counts;
    const { questionCounts } = await loadMeta();
    for (const cid of chapterIds) {
      const n = questionCounts.get(cid);
      if (n !== undefined) counts.set(cid, n);
    }
    return counts;
  },

  async getAllChapterQuestionCounts(): Promise<Map<number, number>> {
    const { questionCounts } = await loadMeta();
    return new Map(questionCounts);
  },

  async getChapterTrend(chapterId: number): Promise<ChapterTrend | null> {
    const { chapterTrends } = await loadMeta();
    return chapterTrends.get(chapterId) ?? null;
  },

  async getChapterTrendsByIds(chapterIds: number[]): Promise<Map<number, ChapterTrend>> {
    const out = new Map<number, ChapterTrend>();
    if (chapterIds.length === 0) return out;
    const { chapterTrends } = await loadMeta();
    for (const cid of chapterIds) {
      const t = chapterTrends.get(cid);
      if (t) out.set(cid, t);
    }
    return out;
  },

  async getChapter(chapterId: number): Promise<Chapter | null> {
    const { chapterById } = await loadMeta();
    return chapterById.get(chapterId) ?? null;
  },

  async getTopics(chapterId: number): Promise<Topic[]> {
    const { topicsByChapter } = await loadMeta();
    return [...(topicsByChapter.get(chapterId) ?? [])];
  },

  async getTopicLinks(
    keys: string[],
  ): Promise<Map<string, { chapterId: number; topicId: number | null }>> {
    const result = new Map<string, { chapterId: number; topicId: number | null }>();
    if (keys.length === 0) return result;
    const { chapterByFullTitle, topicByChapterAndNaturalKey } = await loadMeta();
    for (const key of keys) {
      const [fullTitle, ...path] = key.split(" > ");
      const naturalKey = path.join(">");
      const cid = chapterByFullTitle.get(fullTitle);
      if (cid === undefined) continue;
      result.set(key, {
        chapterId: cid,
        topicId: topicByChapterAndNaturalKey.get(`${cid}|${naturalKey}`) ?? null,
      });
    }
    return result;
  },

  async getQuestionsByTopicIds(topicIds: number[]): Promise<Question[]> {
    if (topicIds.length === 0) return [];
    const { topicById } = await loadMeta();
    const topicSet = new Set(topicIds);
    const chapterIds = new Set<number>();
    for (const tid of topicSet) {
      const t = topicById.get(tid);
      if (t) chapterIds.add(t.chapter_id);
    }
    if (chapterIds.size === 0) return [];

    const chapterList = [...chapterIds];
    const files = await Promise.all(chapterList.map((cid) => loadChapterFile(cid)));
    const matched: StaticQuestionEntry[] = [];
    for (const file of files) {
      if (!file) continue;
      for (const q of file.questions) {
        if (q.topic_id != null && topicSet.has(q.topic_id)) matched.push(q);
      }
    }
    // 單章檔的 questions 已照 Postgres ORDER BY id 排序；多章才需要重排
    if (chapterList.length > 1) {
      matched.sort((a, b) => comparePgId(a.id, b.id));
    }
    return matched.map(toQuestion);
  },

  async getQuestionRefsByTopicIds(topicIds: number[]): Promise<QuestionRef[]> {
    if (topicIds.length === 0) return [];
    const { topicById } = await loadMeta();
    const topicSet = new Set(topicIds);
    const chapterIds = new Set<number>();
    for (const tid of topicSet) {
      const t = topicById.get(tid);
      if (t) chapterIds.add(t.chapter_id);
    }
    if (chapterIds.size === 0) return [];

    const chapterList = [...chapterIds];
    const files = await Promise.all(chapterList.map((cid) => loadChapterFile(cid)));
    const refs: QuestionRef[] = [];
    for (const file of files) {
      if (!file) continue;
      for (const q of file.questions) {
        if (q.topic_id != null && topicSet.has(q.topic_id)) {
          refs.push({ id: q.id, topic_id: q.topic_id });
        }
      }
    }
    if (chapterList.length > 1) {
      refs.sort((a, b) => comparePgId(a.id, b.id));
    }
    return refs;
  },

  async getTagsForQuestions(questionIds: string[]): Promise<QuestionTag[]> {
    if (questionIds.length === 0) return [];
    const entries = await loadQuestionEntriesByIds(questionIds);
    return entries.flatMap((e) => e.tags).sort((a, b) => a.id - b.id);
  },

  async getQuestionsByIds(ids: string[]): Promise<Question[]> {
    if (ids.length === 0) return [];
    const entries = await loadQuestionEntriesByIds(ids);
    entries.sort((a, b) => comparePgId(a.id, b.id));
    return entries.map(toQuestion);
  },

  async getQuestionMetaByIds(ids: string[]): Promise<QuestionMeta[]> {
    if (ids.length === 0) return [];
    const entries = await loadQuestionEntriesByIds(ids);
    entries.sort((a, b) => comparePgId(a.id, b.id));
    return entries.map((q) => ({
      id: q.id,
      primary_chapter_id: q.primary_chapter_id,
      topic_id: q.topic_id,
      source_text: q.source_text,
      stem: q.stem,
    }));
  },

  async getTablesForQuestions(
    questionIds: string[],
  ): Promise<Map<string, ComparisonTable[]>> {
    const result = new Map<string, ComparisonTable[]>();
    if (questionIds.length === 0) return result;
    const { tablesByQuestion } = await loadTables();
    for (const qid of new Set(questionIds)) {
      const list = tablesByQuestion.get(qid);
      if (list && list.length > 0) result.set(qid, [...list]);
    }
    return result;
  },

  async getTable(tableId: string): Promise<ComparisonTable | null> {
    const { tableById } = await loadTables();
    return tableById.get(tableId) ?? null;
  },

  async getAllTables(): Promise<ComparisonTable[]> {
    const { all } = await loadTables();
    return [...all];
  },

  async getQuestionsForTable(tableId: string): Promise<Question[]> {
    const { questionIdsByTable } = await loadTables();
    const ids = questionIdsByTable.get(tableId);
    if (!ids || ids.length === 0) return [];
    return this.getQuestionsByIds(ids);
  },

  async getOtherChaptersForQuestions(
    questionIds: string[],
    excludeChapterId: number | null,
  ): Promise<Map<string, ChapterRef[]>> {
    const result = new Map<string, ChapterRef[]>();
    if (questionIds.length === 0) return result;

    const [{ chapterById, subjectById }, entries] = await Promise.all([
      loadMeta(),
      loadQuestionEntriesByIds(questionIds),
    ]);

    for (const entry of entries) {
      const list: ChapterRef[] = [];
      for (const cid of entry.chapters) {
        if (excludeChapterId !== null && cid === excludeChapterId) continue;
        const ch = chapterById.get(cid);
        if (!ch) continue;
        const subject = subjectById.get(ch.subject_id);
        list.push({
          id: ch.id,
          chapter_no: ch.chapter_no,
          title: ch.title,
          subjectName: subject?.name ?? "",
          group: subject && subjectGroup(subject),
        });
      }
      if (list.length > 0) {
        list.sort(
          (a, b) =>
            a.subjectName.localeCompare(b.subjectName, "zh-Hant") ||
            a.chapter_no.localeCompare(b.chapter_no),
        );
        result.set(entry.id, list);
      }
    }
    return result;
  },

  async getDiseaseTagsForQuestions(
    questionIds: string[],
  ): Promise<Map<string, string[]>> {
    const result = new Map<string, string[]>();
    if (questionIds.length === 0) return result;
    const { dzTagsByQuestion } = await loadTags();
    for (const qid of new Set(questionIds)) {
      const list = dzTagsByQuestion.get(qid);
      if (list && list.length > 0) result.set(qid, [...list]);
    }
    return result;
  },

  async getTopDiseaseTags(limit = 30): Promise<DiseaseTagSummary[]> {
    const { raw } = await loadTags();
    return getTopDiseaseTags(raw.by_tag, limit);
  },

  async getQuestionsByDiseaseTag(tag: string, max = 200): Promise<Question[]> {
    const { raw } = await loadTags();
    const ids = (raw.by_tag[tag] ?? []).slice(0, max);
    if (ids.length === 0) return [];
    return this.getQuestionsByIds(ids);
  },

  async getQuestionsForScope(scope: QuizScope): Promise<Question[]> {
    if (scope.chapterIds.length === 0) return [];
    const quizIndex = await loadQuizIndex();
    const chapterSet = new Set(scope.chapterIds);

    const candidates: { id: string; chapterId: number }[] = [];
    for (const rows of Object.values(quizIndex.subjects)) {
      for (const [qid, chapterId, sittingIdx] of rows) {
        if (!chapterSet.has(chapterId)) continue;
        const sk = quizIndex.sittings[sittingIdx];
        if (!sk) continue;
        const isMakeup = sk.endsWith("m");
        const examSitting = isMakeup ? sk.slice(0, -1) : sk;
        if (scope.sittingFrom && examSitting < scope.sittingFrom) continue;
        if (scope.sittingTo && examSitting > scope.sittingTo) continue;
        if (scope.sittingKeys && !matchesSitting({ exam_sitting: examSitting, is_makeup: isMakeup }, scope.sittingKeys)) {
          continue;
        }
        if (scope.include && !scope.include(qid)) continue;
        candidates.push({ id: qid, chapterId });
      }
    }

    if (candidates.length === 0) return [];
    // 與 Supabase 查詢的 .order("id") 對齊
    candidates.sort((a, b) => comparePgId(a.id, b.id));

    let picked = candidates;
    if (scope.order === "random") {
      // 一定要「先洗牌再截斷」（同 data.ts 原邏輯）
      picked = [...candidates];
      for (let i = picked.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [picked[i], picked[j]] = [picked[j], picked[i]];
      }
    }
    if (scope.limit && scope.limit > 0) picked = picked.slice(0, scope.limit);

    // 挑選讀取檔數較少的策略：少量章節且多題時讀章節檔，否則依題號讀考卷檔
    const neededChapters = new Set(picked.map((p) => p.chapterId));
    const neededPapers = new Set(picked.map((p) => paperOf(p.id)).filter((p): p is string => !!p));
    const byId = new Map<string, Question>();
    if (neededChapters.size < neededPapers.size) {
      const files = await Promise.all([...neededChapters].map((cid) => loadChapterFile(cid)));
      for (const file of files) {
        if (!file) continue;
        for (const q of file.questions) byId.set(q.id, toQuestion(q));
      }
      const missingIds = picked.map((p) => p.id).filter((id) => !byId.has(id));
      if (missingIds.length > 0) {
        const extra = await loadQuestionEntriesByIds(missingIds);
        for (const e of extra) byId.set(e.id, toQuestion(e));
      }
    } else {
      const entries = await loadQuestionEntriesByIds(picked.map((p) => p.id));
      for (const e of entries) byId.set(e.id, toQuestion(e));
    }
    return picked.map((p) => byId.get(p.id)).filter((q): q is Question => q !== undefined);
  },

  async getExamSittings(): Promise<string[]> {
    const { raw } = await loadMeta();
    return [...raw.sittings];
  },

  async getTopicChapterMap(topicIds: number[]): Promise<Map<number, number>> {
    const map = new Map<number, number>();
    if (topicIds.length === 0) return map;
    const { topicById } = await loadMeta();
    for (const tid of topicIds) {
      const t = topicById.get(tid);
      if (t) map.set(t.id, t.chapter_id);
    }
    return map;
  },

  async getTableChapterCounts(): Promise<TableChapterCount[]> {
    const { raw } = await loadMeta();
    return [...raw.table_chapter_counts];
  },

  async getExamPapers(): Promise<ExamPaper[]> {
    const { raw } = await loadMeta();
    return raw.exam_papers
      .filter((p) => isMockGroupId(p.exam_group_id))
      .map((p) => ({
        sitting: p.exam_sitting,
        isMakeup: p.is_makeup,
        groupId: p.exam_group_id as MockGroupId,
        questionCount: p.question_count,
      }))
      .sort((a, b) => b.sitting.localeCompare(a.sitting) || Number(a.isMakeup) - Number(b.isMakeup));
  },

  async getExamPaperQuestions(paperKey: string): Promise<PaperBrowseQuestion[] | null> {
    const file = await loadPaperFile(paperKey);
    if (!file || file.questions.length === 0) return null;
    const sorted = [...file.questions].sort(
      (a, b) => a.question_no - b.question_no || comparePgId(a.id, b.id),
    );
    return sorted.map((q) => ({
      question: toQuestion(q),
      images: stemImagesOf(q.images),
    }));
  },

  async getMockExamPaper(paper: PaperKey, groupId: MockGroupId): Promise<MockQuestion[]> {
    const paperName = paper.isMakeup
      ? `${paper.sitting}_makeup_${groupId}`
      : `${paper.sitting}_${groupId}`;
    const file = await loadPaperFile(paperName);
    if (!file || file.questions.length === 0) return [];
    return file.questions.map((q) => ({
      id: q.id,
      question_no: q.question_no,
      stem: q.stem,
      option_a: q.option_a,
      option_b: q.option_b,
      option_c: q.option_c,
      option_d: q.option_d,
      answer: q.answer,
      images: stemImagesOf(q.images),
      key_point: q.key_point ?? null,
      correct_reason: q.correct_reason ?? null,
      wrong_options_reason: q.wrong_options_reason ?? null,
      extra_notes: q.extra_notes ?? null,
      explanation_text: q.explanation_text ?? null,
    }));
  },
  };
}

export const staticSource: ContentSource = createStaticSource();
