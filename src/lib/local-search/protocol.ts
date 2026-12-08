// 搜尋畫面與 search.worker.ts 之間的訊息格式
import type {
  KnowledgeSearchField,
  KnowledgeWhere,
  QuestionRow,
  QuestionSearchField,
  QuestionWhere,
  TableSearchField,
} from "./match";

export type PackName = string;
export interface PackRef {
  name: PackName;
  kind: "questions" | "knowledge" | "tables";
  url: string;
  subject?: string;
  /** 網址沒有版本雜湊，每次跟伺服器確認 */
  revalidate?: boolean;
}

export interface SearchQuery {
  type: "query";
  seq: number;
  q: string;
  packs: PackRef[];
  /** 空字串＝全部科目 */
  subject: string;
  /** 該科的章節(比較表的次章在本科也算) */
  subjectChapters?: number[];
  chapter: number | null;
  /** 梯次序號(search-meta.json 的 sittings) */
  from: number | null;
  to: number | null;
  knowledgeType: string | null;
  /** 考古題搜尋欄位（省略＝全部） */
  questionFields?: QuestionSearchField[];
  /** 知識庫搜尋欄位（省略＝全部） */
  knowledgeFields?: KnowledgeSearchField[];
  /** 表格搜尋欄位（省略＝標題＋內容） */
  tableFields?: TableSearchField[];
  limits: { knowledge: number; questions: number; tables: number };
}

export type SearchRequest = SearchQuery | { type: "question"; id: string };

export interface QuestionHit {
  id: string;
  source: string;
  chapterId: number;
  sitting: number;
  subject: string;
  where: QuestionWhere;
  option?: string;
  snippet: string;
}
export interface TableHit {
  id: string;
  title: string;
  kind: "comparison" | "knowledge";
  subject?: string;
  /** 知識庫表格所屬文章 */
  article?: string;
  where: "標題" | "內容";
  snippet: string | null;
}
export interface KnowledgeSectionHit {
  key: string;
  title: string;
  number?: string;
  /** 上層標題(不含文章名) */
  path: string[];
  where: KnowledgeWhere;
  snippet: string | null;
  rank: number;
}
export interface KnowledgeGroup {
  slug: string;
  title: string;
  category: string;
  domain: string;
  count: number;
  articleHit?: { where: KnowledgeWhere; snippet: string | null };
  sections: KnowledgeSectionHit[];
}

export interface SearchResults {
  knowledge: { total: number; sections: number; items: KnowledgeGroup[] };
  questions: { total: number; items: QuestionHit[] };
  tables: { total: number; items: TableHit[] };
  /** 各科命中數(題目＋比較表；只算已下載的包，不受科目篩選影響) */
  bySubject: Record<string, number>;
  isRef: boolean;
  /** 還在下載的種類(分類標籤先顯示「…」) */
  pending: ("knowledge" | "questions" | "tables")[];
}

export type SearchResponse =
  | { type: "result"; seq: number; complete: boolean; loaded: { done: number; total: number }; results: SearchResults | null; ms: number }
  | { type: "error"; seq: number; message: string }
  | { type: "question"; id: string; row: QuestionRow | null };
