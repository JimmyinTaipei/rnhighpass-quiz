import type { MockGroupId, PaperKey } from "../mock-exam/labels";
import type { MockQuestionData } from "@/data/mock-exam";
import type { SittingFilter } from "../sitting-filter";
import type {
  Chapter,
  ComparisonTable,
  KnowledgeCard,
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

export type MockQuestion = MockQuestionData;

export type KnowledgeCardWithBullets = KnowledgeCard & { bullets: string[] };

// ===== 靜態檔結構（public/content-data/，由 database/scripts/export_static_content.py 產生） =====

export interface StaticQuestionTag extends QuestionTag {
  id: number;
}

export interface StaticQuestionEntry extends Question {
  tags: StaticQuestionTag[];
  chapters: number[];
  table_ids: string[];
  images: QuestionImage[];
}

export interface StaticMetaFile {
  subjects: Subject[];
  chapters: Chapter[];
  exam_groups: { id: string; name: string }[];
  exam_papers: ExamPaperRow[];
  topics: Topic[];
  chapter_question_counts: [number, number][];
  chapter_card_counts: [number, number][];
  table_chapter_counts: TableChapterCount[];
  sittings: string[];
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
  cards: KnowledgeCardWithBullets[];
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
  getCardCountsByChapter(chapterIds: number[]): Promise<Map<number, number>>;
  getAllChapterQuestionCounts(): Promise<Map<number, number>>;
  getAllChapterCardCounts(): Promise<Map<number, number>>;
  getChapter(chapterId: number): Promise<Chapter | null>;
  getTopics(chapterId: number): Promise<Topic[]>;
  getTopicLinks(keys: string[]): Promise<Map<string, { chapterId: number; topicId: number | null }>>;
  getQuestionsByTopicIds(topicIds: number[]): Promise<Question[]>;
  getQuestionRefsByTopicIds(topicIds: number[]): Promise<QuestionRef[]>;
  getTagsForQuestions(questionIds: string[]): Promise<QuestionTag[]>;
  getCardsByChapter(chapterId: number): Promise<KnowledgeCardWithBullets[]>;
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
  getDiseaseTagSample(limit?: number): Promise<DiseaseTagSummary[]>;
  getQuestionsByDiseaseTag(tag: string, max?: number): Promise<Question[]>;
  getQuestionsForScope(scope: QuizScope): Promise<Question[]>;
  getExamSittings(): Promise<string[]>;
  getTopicChapterMap(topicIds: number[]): Promise<Map<number, number>>;
  getTableChapterCounts(): Promise<TableChapterCount[]>;
  getExamPapers(): Promise<ExamPaper[]>;
  getExamPaperQuestions(paperKey: string): Promise<PaperBrowseQuestion[] | null>;
  getMockExamPaper(paper: PaperKey, groupId: MockGroupId): Promise<MockQuestion[]>;
}
