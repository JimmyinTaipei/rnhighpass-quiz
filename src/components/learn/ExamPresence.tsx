import { parseChapterKey, type ArticleExamStats } from "@/lib/knowledge/exam";
import { sittingKeyFromId } from "@/lib/sitting-filter";
import { ExamPlaceList, type ExamPlace } from "@/components/learn/ExamPlaceList";
import { ExamPresenceHeader } from "@/components/learn/ExamPresenceHeader";

interface ExamPresenceProps {
  slug: string;
  stats: ArticleExamStats;
  /** chapters 路徑 → 章節頁位置(getTopicLinks);查不到的段落不給連結 */
  links: Map<string, { chapterId: number; topicId: number | null }>;
}

/**
 * 知識頁頂端的「考題」區塊：相關題數、練相關題、出現在哪些章節段落。
 *
 * 之後章節頁與答錯詳解打開的知識面板會用同一個區塊，讓三個地方看起來一樣。
 * 段落依相關題數排序，最常考的在前面；收合規則見 ExamPlaceList。
 */
export function ExamPresence({ slug, stats, links }: ExamPresenceProps) {
  const sittingCounts: Record<string, number> = {};
  for (const id of stats.ids) {
    const k = sittingKeyFromId(id);
    if (k) sittingCounts[k] = (sittingCounts[k] ?? 0) + 1;
  }

  const places: ExamPlace[] = [...stats.chapters]
    .sort((a, b) => b.count - a.count)
    .map((p) => {
      const { subject, chapterNo, path } = parseChapterKey(p.key);
      const link = links.get(p.key);
      return {
        key: p.key,
        subject,
        chapterNo,
        path,
        count: p.count,
        total: p.total,
        href: link ? `/chapters/${link.chapterId}${link.topicId ? `?view=quiz#topic-${link.topicId}` : ""}` : null,
      };
    });

  return (
    <section
      aria-label="考題"
      className="mt-4 rounded-card bg-inset p-4"
    >
      <ExamPresenceHeader slug={slug} total={stats.total} sittingCounts={sittingCounts} />

      <p className="mt-3 mb-1.5 text-meta font-medium text-ink-muted">出現在</p>
      <ExamPlaceList places={places} />
    </section>
  );
}
