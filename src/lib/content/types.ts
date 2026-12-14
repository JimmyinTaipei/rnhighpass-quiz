import type { ExamGroupId } from "../subject-groups";
import type { MockGroupId, PaperKey } from "../mock-exam/labels";
import type { MockQuestionData } from "@/data/mock-exam";
import type { SittingFilter } from "../sitting-filter";
import type {
  Chapter,
  ComparisonTable,
  Question,
  QuestionImage,
  QuestionTag,
  Subject,
  Topic,
} from "../types";

export interface QuestionRef {
  id: string;
  topic_id: number | null;
}

/** 統計/儀表板只需要的題目欄位，避免把整題(含詳解)全部抓回來 */
export type QuestionMeta = Pick<
  Question,
  "id" | "primary_chapter_id" | "topic_id" | "source_text" | "stem"
>;

/** 「也出現在」要顯示的章節資訊 */
export interface ChapterRef {
  id: number;
  chapter_no: string;
  title: string;
  subjectName: string;
  group?: ExamGroupId;
}

export interface DiseaseTagSummary {
  tag: string;
  questionCount: number;
}

export interface QuizScope {
  chapterIds: number[];
  /** exam_sitting 下界，如 '105-1'；未指定則不限 */
  sittingFrom?: string;
  sittingTo?: string;
  /** 梯次鍵區間(含頭尾，補考是 106-2m，見 sitting-filter.ts)；和 sittingFrom/To 同時給時兩者都要符合 */
  sittingKeys?: SittingFilter;
  /** 題數上限；未指定或 0 代表全部 */
  limit?: number;
  order: "random" | "original";
  /** 題目來源篩選(只出沒做過 / 曾答錯)。要在截斷題數之前套用，題數才會是篩完的數量 */
  include?: (questionId: string) => boolean;
}

export interface TableChapterCount {
  table_id: string;
  chapter_id: number;
  question_count: number;
}

export interface ExamPaperRow {
  exam_sitting: string;
  exam_group_id: string;
  is_makeup: boolean;
  question_count: number;
}

export interface ExamPaper {
  sitting: string;
  isMakeup: boolean;
  groupId: MockGroupId;
  questionCount: number;
}

export interface PaperBrowseQuestion {
  question: Question;
  /** 題幹附帶的考卷掃描圖檔名（public/exam-images/<filename>，已排除選項內嵌圖） */
  images: string[];
}

export type MockQuestion = MockQuestionData & {
  preview_edit?: boolean;
  key_point?: string | null;
  correct_reason?: string | null;
  wrong_options_reason?: string | null;
  extra_notes?: string | null;
  explanation_text?: string | null;
};

// ===== 靜態檔結構（public/content-data/，由 database/scripts/export_static_content.py 產生） =====

export interface StaticQuestionTag extends QuestionTag {
  id: number;
}

export interface StaticQuestionEntry extends Omit<Question, "images"> {
  tags: StaticQuestionTag[];
  chapters: number[];
  table_ids: string[];
  images: QuestionImage[];
}

export interface StaticChapterTrendEntry {
  total: number;
  recent5: number;
  prev5: number;
  by_year: number[];
}

export interface StaticChapterTrends {
  years: number[];
  recent_years: [number, number];
  prev_years: [number, number];
  chapters: Record<string, StaticChapterTrendEntry>;
}

/** 單章主章題國考出題趨勢（A-4，匯出靜態檔時預先算好，不查資料庫） */
export interface ChapterTrend {
  chapterId: number;
  /** 歷年主章題數（同 chapter_question_counts） */
  total: number;
  /** 近 5 年主章題數 */
  recent5: number;
  /** 前 5 年主章題數 */
  prev5: number;
  /** 近 5 年年份區間（例：[111, 115]） */
  recentYears: readonly [number, number];
  /** 前 5 年年份區間（例：[106, 110]） */
  prevYears: readonly [number, number];
  /** 逐年主章題數（由舊到新） */
  yearly: readonly { year: number; count: number }[];
}

export interface StaticMetaFile {
  subjects: Subject[];
  chapters: Chapter[];
  exam_groups: { id: string; name: string }[];
  exam_papers: ExamPaperRow[];
  topics: Topic[];
  chapter_question_counts: [number, number][];
  table_chapter_counts: TableChapterCount[];
  sittings: string[];
  chapter_trends?: StaticChapterTrends;
}

export interface StaticPaperFile {
  paper: string;
  questions: StaticQuestionEntry[];
}

export interface StaticChapterFile {
  chapter_id: number;
  topics: Topic[];
  questions: StaticQuestionEntry[];
  cross_questions?: StaticQuestionEntry[];
}

export interface StaticTableEntry extends ComparisonTable {
  question_ids: string[];
}

export interface StaticTablesFile {
  tables: StaticTableEntry[];
}

export interface StaticTagsFile {
  by_question?: Record<string, string[]>;
  by_tag: Record<string, string[]>;
  by_tag_order: string[];
  sample: [string, number][];
}

// ===== 統一內容資料來源介面 =====

export interface ContentSource {
  getSubjects(): Promise<Subject[]>;
  getSubject(subjectId: string): Promise<Subject | null>;
  getChapters(subjectId: string): Promise<Chapter[]>;
  getAllChapters(): Promise<Chapter[]>;
  getQuestionCountsByChapter(chapterIds: number[]): Promise<Map<number, number>>;
  getAllChapterQuestionCounts(): Promise<Map<number, number>>;
  getChapterTrend(chapterId: number): Promise<ChapterTrend | null>;
  getChapterTrendsByIds(chapterIds: number[]): Promise<Map<number, ChapterTrend>>;
  getChapter(chapterId: number): Promise<Chapter | null>;
  getTopics(chapterId: number): Promise<Topic[]>;
  getTopicLinks(keys: string[]): Promise<Map<string, { chapterId: number; topicId: number | null }>>;
  getQuestionsByTopicIds(topicIds: number[]): Promise<Question[]>;
  getQuestionRefsByTopicIds(topicIds: number[]): Promise<QuestionRef[]>;
  getTagsForQuestions(questionIds: string[]): Promise<QuestionTag[]>;
  getQuestionsByIds(ids: string[]): Promise<Question[]>;
  getQuestionMetaByIds(ids: string[]): Promise<QuestionMeta[]>;
  getTablesForQuestions(questionIds: string[]): Promise<Map<string, ComparisonTable[]>>;
  getTable(tableId: string): Promise<ComparisonTable | null>;
  getAllTables(): Promise<ComparisonTable[]>;
  getQuestionsForTable(tableId: string): Promise<Question[]>;
  getOtherChaptersForQuestions(
    questionIds: string[],
    excludeChapterId: number | null,
  ): Promise<Map<string, ChapterRef[]>>;
  getDiseaseTagsForQuestions(questionIds: string[]): Promise<Map<string, string[]>>;
  getTopDiseaseTags(limit?: number): Promise<DiseaseTagSummary[]>;
  getQuestionsByDiseaseTag(tag: string, max?: number): Promise<Question[]>;
  getQuestionsForScope(scope: QuizScope): Promise<Question[]>;
  getExamSittings(): Promise<string[]>;
  getTopicChapterMap(topicIds: number[]): Promise<Map<number, number>>;
  getTableChapterCounts(): Promise<TableChapterCount[]>;
  getExamPapers(): Promise<ExamPaper[]>;
  getExamPaperQuestions(paperKey: string): Promise<PaperBrowseQuestion[] | null>;
  getMockExamPaper(paper: PaperKey, groupId: MockGroupId): Promise<MockQuestion[]>;
}
