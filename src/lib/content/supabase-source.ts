import { isMockGroupId, type MockGroupId, type PaperKey } from "../mock-exam/labels";
import { matchesSitting, sittingsOf } from "../sitting-filter";
import { createClient } from "../supabase-server";
import type {
  CardBullet,
  Chapter,
  ComparisonTable,
  Question,
  QuestionTag,
  Subject,
  Topic,
} from "../types";
import type {
  ChapterRef,
  ContentSource,
  DiseaseTagSummary,
  ExamPaper,
  KnowledgeCardWithBullets,
  MockQuestion,
  QuestionMeta,
  QuestionRef,
  QuizScope,
  TableChapterCount,
} from "./types";

type SupabaseLike = Awaited<ReturnType<typeof createClient>>;

/** .in() 的 id 清單會被放進 URL，太長會被拒絕，所以切批查詢 */
const IN_CHUNK = 200;

function chunk<T>(items: T[], size = IN_CHUNK): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

/**
 * 原封不動從 src/lib/data.ts 與 src/lib/mock-exam/data.ts 搬來的 Supabase 內容查詢（D4 退路、D5 dev mode）。
 * 接受 client factory 是為了讓驗證腳本可在 Next.js 請求之外直接對比 supabaseSource 與 staticSource。
 */
export function createSupabaseSource(
  getClient: () => Promise<SupabaseLike> | SupabaseLike = createClient,
): ContentSource {
  const source: ContentSource = {
    async getSubjects(): Promise<Subject[]> {
      const supabase = await getClient();
      const { data, error } = await supabase
        .from("subjects")
        .select("*")
        .order("order_index");
      if (error) throw error;
      return data ?? [];
    },

    async getSubject(subjectId: string): Promise<Subject | null> {
      const supabase = await getClient();
      const { data } = await supabase
        .from("subjects")
        .select("*")
        .eq("id", subjectId)
        .maybeSingle();
      return data;
    },

    async getChapters(subjectId: string): Promise<Chapter[]> {
      const supabase = await getClient();
      const { data, error } = await supabase
        .from("chapters")
        .select("*")
        .eq("subject_id", subjectId)
        .order("order_index");
      if (error) throw error;
      return data ?? [];
    },

    async getAllChapters(): Promise<Chapter[]> {
      const supabase = await getClient();
      const { data, error } = await supabase
        .from("chapters")
        .select("*")
        .order("subject_id")
        .order("order_index");
      if (error) throw error;
      return data ?? [];
    },

    async getQuestionCountsByChapter(chapterIds: number[]): Promise<Map<number, number>> {
      if (chapterIds.length === 0) return new Map();
      const supabase = await getClient();
      const { data, error } = await supabase
        .from("chapter_question_counts")
        .select("chapter_id, question_count")
        .in("chapter_id", chapterIds);
      if (error) throw error;

      const counts = new Map<number, number>();
      for (const row of (data ?? []) as { chapter_id: number; question_count: number }[]) {
        counts.set(row.chapter_id, row.question_count);
      }
      return counts;
    },

    async getCardCountsByChapter(chapterIds: number[]): Promise<Map<number, number>> {
      if (chapterIds.length === 0) return new Map();
      const supabase = await getClient();
      const { data, error } = await supabase
        .from("chapter_card_counts")
        .select("chapter_id, card_count")
        .in("chapter_id", chapterIds);
      if (error) throw error;

      const counts = new Map<number, number>();
      for (const row of (data ?? []) as { chapter_id: number; card_count: number }[]) {
        counts.set(row.chapter_id, row.card_count);
      }
      return counts;
    },

    async getAllChapterQuestionCounts(): Promise<Map<number, number>> {
      const supabase = await getClient();
      const { data, error } = await supabase
        .from("chapter_question_counts")
        .select("chapter_id, question_count");
      if (error) throw error;

      const counts = new Map<number, number>();
      for (const row of (data ?? []) as { chapter_id: number; question_count: number }[]) {
        counts.set(row.chapter_id, row.question_count);
      }
      return counts;
    },

    async getAllChapterCardCounts(): Promise<Map<number, number>> {
      const supabase = await getClient();
      const { data, error } = await supabase
        .from("chapter_card_counts")
        .select("chapter_id, card_count");
      if (error) throw error;

      const counts = new Map<number, number>();
      for (const row of (data ?? []) as { chapter_id: number; card_count: number }[]) {
        counts.set(row.chapter_id, row.card_count);
      }
      return counts;
    },

    async getChapter(chapterId: number): Promise<Chapter | null> {
      const supabase = await getClient();
      const { data } = await supabase
        .from("chapters")
        .select("*")
        .eq("id", chapterId)
        .maybeSingle();
      return data;
    },

    async getTopics(chapterId: number): Promise<Topic[]> {
      const supabase = await getClient();
      const { data, error } = await supabase
        .from("topics")
        .select("*")
        .eq("chapter_id", chapterId)
        .order("order_index");
      if (error) throw error;
      return data ?? [];
    },

    async getTopicLinks(
      keys: string[],
    ): Promise<Map<string, { chapterId: number; topicId: number | null }>> {
      const result = new Map<string, { chapterId: number; topicId: number | null }>();
      if (keys.length === 0) return result;
      const parsed = keys.map((key) => {
        const [fullTitle, ...path] = key.split(" > ");
        return { key, fullTitle, naturalKey: path.join(">") };
      });
      const supabase = await getClient();
      const { data: chapters, error } = await supabase
        .from("chapters")
        .select("id, full_title")
        .in("full_title", [...new Set(parsed.map((p) => p.fullTitle))]);
      if (error) throw error;
      const chapterId = new Map((chapters ?? []).map((c) => [c.full_title as string, c.id as number]));
      const ids = [...new Set(chapterId.values())];
      const { data: topics, error: topicError } = ids.length
        ? await supabase
            .from("topics")
            .select("id, chapter_id, natural_key")
            .in("chapter_id", ids)
            .in("natural_key", [...new Set(parsed.map((p) => p.naturalKey))])
        : { data: [], error: null };
      if (topicError) throw topicError;
      const topicId = new Map(
        (topics ?? []).map((t) => [`${t.chapter_id}|${t.natural_key}`, t.id as number]),
      );
      for (const p of parsed) {
        const cid = chapterId.get(p.fullTitle);
        if (cid === undefined) continue;
        result.set(p.key, { chapterId: cid, topicId: topicId.get(`${cid}|${p.naturalKey}`) ?? null });
      }
      return result;
    },

    async getQuestionsByTopicIds(topicIds: number[]): Promise<Question[]> {
      if (topicIds.length === 0) return [];
      const supabase = await getClient();
      const { data, error } = await supabase
        .from("questions")
        .select("*")
        .in("topic_id", topicIds)
        .order("id");
      if (error) throw error;
      return data ?? [];
    },

    async getQuestionRefsByTopicIds(topicIds: number[]): Promise<QuestionRef[]> {
      if (topicIds.length === 0) return [];
      const supabase = await getClient();
      const { data, error } = await supabase
        .from("questions")
        .select("id, topic_id")
        .in("topic_id", topicIds)
        .order("id");
      if (error) throw error;
      return (data ?? []) as QuestionRef[];
    },

    async getTagsForQuestions(questionIds: string[]): Promise<QuestionTag[]> {
      if (questionIds.length === 0) return [];
      const supabase = await getClient();
      const batches = await Promise.all(
        chunk([...new Set(questionIds)]).map(async (batch) => {
          const { data, error } = await supabase
            .from("question_tags")
            .select("*")
            .in("question_id", batch);
          if (error) throw error;
          return (data ?? []) as QuestionTag[];
        }),
      );
      return batches.flat();
    },

    async getCardsByChapter(chapterId: number): Promise<KnowledgeCardWithBullets[]> {
      const supabase = await getClient();
      const { data, error } = await supabase
        .from("knowledge_cards")
        .select("*, card_bullets(*)")
        .eq("chapter_id", chapterId)
        .order("node_id");
      if (error) throw error;
      return (data ?? []).map((c) => {
        const bullets = ((c.card_bullets as CardBullet[] | null) ?? [])
          .slice()
          .sort((a, b) => a.ordinal - b.ordinal)
          .map((b) => b.bullet_text);
        return {
          node_id: c.node_id,
          subject_id: c.subject_id,
          chapter_id: c.chapter_id,
          card_title: c.card_title,
          card_subtitle: c.card_subtitle,
          status: c.status,
          bullets,
        };
      });
    },

    async getQuestionsByIds(ids: string[]): Promise<Question[]> {
      if (ids.length === 0) return [];
      const supabase = await getClient();
      const batches = await Promise.all(
        chunk([...new Set(ids)]).map(async (batch) => {
          const { data, error } = await supabase.from("questions").select("*").in("id", batch);
          if (error) throw error;
          return (data ?? []) as Question[];
        }),
      );
      return batches.flat();
    },

    async getQuestionMetaByIds(ids: string[]): Promise<QuestionMeta[]> {
      if (ids.length === 0) return [];
      const supabase = await getClient();
      const batches = await Promise.all(
        chunk([...new Set(ids)]).map(async (batch) => {
          const { data, error } = await supabase
            .from("questions")
            .select("id, primary_chapter_id, topic_id, source_text, stem")
            .in("id", batch);
          if (error) throw error;
          return (data ?? []) as QuestionMeta[];
        }),
      );
      return batches.flat();
    },

    async getTablesForQuestions(
      questionIds: string[],
    ): Promise<Map<string, ComparisonTable[]>> {
      const result = new Map<string, ComparisonTable[]>();
      if (questionIds.length === 0) return result;

      const supabase = await getClient();
      const { data, error } = await supabase
        .from("question_tables")
        .select("question_id, tables_(*)")
        .in("question_id", questionIds);
      if (error) throw error;

      for (const row of data ?? []) {
        const raw = (row as { tables_?: ComparisonTable | ComparisonTable[] }).tables_;
        const table = Array.isArray(raw) ? raw[0] : raw;
        if (!table) continue;
        const list = result.get(row.question_id) ?? [];
        list.push(table);
        result.set(row.question_id, list);
      }
      return result;
    },

    async getTable(tableId: string): Promise<ComparisonTable | null> {
      const supabase = await getClient();
      const { data } = await supabase
        .from("tables_")
        .select("*")
        .eq("id", tableId)
        .maybeSingle();
      return data;
    },

    async getAllTables(): Promise<ComparisonTable[]> {
      const supabase = await getClient();
      const { data, error } = await supabase
        .from("tables_")
        .select("*")
        .order("scope")
        .order("subject_id")
        .order("title");
      if (error) throw error;
      return data ?? [];
    },

    async getQuestionsForTable(tableId: string): Promise<Question[]> {
      const supabase = await getClient();
      const { data: links, error: linkError } = await supabase
        .from("question_tables")
        .select("question_id")
        .eq("table_id", tableId);
      if (linkError) throw linkError;

      const ids = (links ?? []).map((l) => l.question_id);
      if (ids.length === 0) return [];
      return source.getQuestionsByIds(ids);
    },

    async getOtherChaptersForQuestions(
      questionIds: string[],
      excludeChapterId: number | null,
    ): Promise<Map<string, ChapterRef[]>> {
      const result = new Map<string, ChapterRef[]>();
      if (questionIds.length === 0) return result;

      const supabase = await getClient();
      let query = supabase
        .from("question_chapters")
        .select("question_id, chapters(id, chapter_no, title, subjects(name))")
        .in("question_id", questionIds);
      if (excludeChapterId !== null) query = query.neq("chapter_id", excludeChapterId);

      const { data, error } = await query;
      if (error) throw error;

      type ChapterJoin = {
        id: number;
        chapter_no: string;
        title: string;
        subjects?: { name: string } | { name: string }[] | null;
      };
      type Row = {
        question_id: string;
        chapters?: ChapterJoin | ChapterJoin[] | null;
      };

      for (const row of (data ?? []) as unknown as Row[]) {
        const ch = Array.isArray(row.chapters) ? row.chapters[0] : row.chapters;
        if (!ch) continue;
        const subj = Array.isArray(ch.subjects) ? ch.subjects[0] : ch.subjects;
        const list = result.get(row.question_id) ?? [];
        list.push({
          id: ch.id,
          chapter_no: ch.chapter_no,
          title: ch.title,
          subjectName: subj?.name ?? "",
        });
        result.set(row.question_id, list);
      }

      for (const list of result.values()) {
        list.sort(
          (a, b) =>
            a.subjectName.localeCompare(b.subjectName, "zh-Hant") ||
            a.chapter_no.localeCompare(b.chapter_no),
        );
      }
      return result;
    },

    async getDiseaseTagsForQuestions(
      questionIds: string[],
    ): Promise<Map<string, string[]>> {
      const tags = await source.getTagsForQuestions(questionIds);
      const result = new Map<string, string[]>();
      for (const t of tags) {
        if (t.tag_type !== "dz") continue;
        const list = result.get(t.question_id) ?? [];
        list.push(t.tag_value);
        result.set(t.question_id, list);
      }
      return result;
    },

    async getDiseaseTagSample(limit = 30): Promise<DiseaseTagSummary[]> {
      const supabase = await getClient();
      const { data, error } = await supabase
        .from("question_tags")
        .select("tag_value")
        .eq("tag_type", "dz")
        .limit(1000);
      if (error) throw error;

      const counts = new Map<string, number>();
      for (const row of (data ?? []) as { tag_value: string }[]) {
        counts.set(row.tag_value, (counts.get(row.tag_value) ?? 0) + 1);
      }
      return [...counts.entries()]
        .map(([tag, questionCount]) => ({ tag, questionCount }))
        .sort((a, b) => b.questionCount - a.questionCount || a.tag.localeCompare(b.tag, "zh-Hant"))
        .slice(0, limit);
    },

    async getQuestionsByDiseaseTag(tag: string, max = 60): Promise<Question[]> {
      const supabase = await getClient();
      const { data, error } = await supabase
        .from("question_tags")
        .select("question_id")
        .eq("tag_type", "dz")
        .eq("tag_value", tag)
        .limit(max);
      if (error) throw error;

      const ids = (data ?? []).map((r) => (r as { question_id: string }).question_id);
      return source.getQuestionsByIds(ids);
    },

    async getQuestionsForScope(scope: QuizScope): Promise<Question[]> {
      if (scope.chapterIds.length === 0) return [];
      const supabase = await getClient();

      const PAGE = 1000;
      let questions: Question[] = [];
      for (let from = 0; ; from += PAGE) {
        let query = supabase
          .from("questions")
          .select("*, topics!inner(chapter_id)")
          .in("topics.chapter_id", scope.chapterIds);

        if (scope.sittingFrom) query = query.gte("exam_sitting", scope.sittingFrom);
        if (scope.sittingTo) query = query.lte("exam_sitting", scope.sittingTo);

        const { data, error } = await query.order("id").range(from, from + PAGE - 1);
        if (error) throw error;
        questions.push(...((data ?? []) as Question[]));
        if (!data || data.length < PAGE) break;
      }

      if (scope.sittingKeys) questions = questions.filter((q) => matchesSitting(q, scope.sittingKeys!));
      if (scope.include) questions = questions.filter((q) => scope.include!(q.id));

      if (scope.order === "random") {
        questions = [...questions];
        for (let i = questions.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [questions[i], questions[j]] = [questions[j], questions[i]];
        }
      }

      if (scope.limit && scope.limit > 0) questions = questions.slice(0, scope.limit);
      return questions;
    },

    async getExamSittings(): Promise<string[]> {
      const supabase = await getClient();
      const { data, error } = await supabase.from("exam_papers").select("exam_sitting, is_makeup");
      if (error) throw error;
      return sittingsOf((data ?? []) as { exam_sitting: string; is_makeup: boolean }[]);
    },

    async getTopicChapterMap(topicIds: number[]): Promise<Map<number, number>> {
      const map = new Map<number, number>();
      if (topicIds.length === 0) return map;
      const supabase = await getClient();
      const batches = await Promise.all(
        chunk([...new Set(topicIds)]).map(async (batch) => {
          const { data, error } = await supabase.from("topics").select("id, chapter_id").in("id", batch);
          if (error) throw error;
          return data ?? [];
        }),
      );
      for (const row of batches.flat()) map.set(row.id, row.chapter_id);
      return map;
    },

    async getTableChapterCounts(): Promise<TableChapterCount[]> {
      const supabase = await getClient();
      const PAGE = 1000;
      const all: TableChapterCount[] = [];
      for (let from = 0; ; from += PAGE) {
        const { data, error } = await supabase
          .from("table_chapter_counts")
          .select("table_id, chapter_id, question_count")
          .order("table_id")
          .order("chapter_id")
          .range(from, from + PAGE - 1);
        if (error) return [];
        all.push(...(data ?? []));
        if (!data || data.length < PAGE) break;
      }
      return all;
    },

    async getExamPapers(): Promise<ExamPaper[]> {
      const supabase = await getClient();
      const { data, error } = await supabase
        .from("exam_papers")
        .select("exam_sitting, exam_group_id, is_makeup, question_count");
      if (error) throw error;
      return (data ?? [])
        .filter((p) => isMockGroupId(p.exam_group_id))
        .map((p) => ({
          sitting: p.exam_sitting as string,
          isMakeup: p.is_makeup as boolean,
          groupId: p.exam_group_id as MockGroupId,
          questionCount: p.question_count as number,
        }))
        .sort((a, b) => b.sitting.localeCompare(a.sitting) || Number(a.isMakeup) - Number(b.isMakeup));
    },

    async getMockExamPaper(paper: PaperKey, groupId: MockGroupId): Promise<MockQuestion[]> {
      const supabase = await getClient();
      const { data, error } = await supabase
        .from("questions")
        .select("id, question_no, stem, option_a, option_b, option_c, option_d, answer")
        .eq("exam_sitting", paper.sitting)
        .eq("exam_group_id", groupId)
        .eq("is_makeup", paper.isMakeup)
        .order("question_no");
      if (error) throw error;
      const questions = data ?? [];
      if (questions.length === 0) return [];

      const { data: images, error: imageError } = await supabase
        .from("images")
        .select("question_id, filename")
        .eq("source_kind", "scanned_exam")
        .is("option_letter", null)
        .in("question_id", questions.map((q) => q.id))
        .order("filename");
      if (imageError) throw imageError;
      const byQuestion = new Map<string, string[]>();
      for (const img of images ?? []) {
        const list = byQuestion.get(img.question_id) ?? [];
        list.push(img.filename);
        byQuestion.set(img.question_id, list);
      }
      return questions.map((q) => ({ ...q, images: byQuestion.get(q.id) ?? [] }));
    },
  };

  return source;
}

export const supabaseSource: ContentSource = createSupabaseSource();
