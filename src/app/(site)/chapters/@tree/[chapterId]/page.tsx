import { staticSource } from "@/lib/content/static-source";
import { ReadingContents } from "@/components/reading/ChapterReader";
import { readingScope } from "@/lib/chapter-reading/preview";
import { TopicTree } from "@/components/reading/TopicTree";
import {
  getChapterReadingAccess,
  resolveChapterReadingRoute,
} from "@/lib/chapter-reading/access";
import { crossIdsByTopic } from "@/lib/cross-placement";
import {
  getQuestionRefsByTopicIds,
  getTopics,
} from "@/lib/data";
import { resolveSittingFilter } from "@/lib/global-scope";
import { getGlobalScope } from "@/lib/global-scope-server";
import { buildTreeNodesFromRefs } from "@/lib/reading-nav";
import { isFiltering, matchesSittingId } from "@/lib/sitting-filter";
import { numberTopics } from "@/lib/topic-number";

/**
 * 側邊欄的節點樹，獨立成平行路由 slot。
 *
 * 樹是唯一「跟著章節換」的側邊欄內容，切出來之後它可以自己 stream(見同層的
 * loading.tsx)，而外圈的 Ch 列表留在 chapters/layout.tsx 不重繪。
 *
 * 套用「網址 from/to ＞ 全域範圍 ＞ 全部」，讓左側目錄題數與右側主欄一致；
 * 小節編號仍以未篩選整章樹編，篩選後編號不跳動。
 */
export default async function ChapterTreeSlot(
  props: PageProps<"/chapters/[chapterId]">,
) {
  const [{ chapterId }, searchParams] = await Promise.all([
    props.params,
    props.searchParams,
  ]);
  const chapterIdNum = Number(chapterId);
  if (!Number.isInteger(chapterIdNum)) return null;

  const [chapter, globalScope, readingAccess] = await Promise.all([
    staticSource.getChapter(chapterIdNum),
    getGlobalScope(),
    getChapterReadingAccess(chapterIdNum),
  ]);
  if (!chapter) return null;

  const routeDecision = resolveChapterReadingRoute(readingAccess, searchParams);
  if (routeDecision.mode === "dev_preview_ready" || routeDecision.mode === "public_reading") {
    const scope = await readingScope(chapterIdNum, searchParams, routeDecision.disablePersonalWrites);
    if (scope) return <ReadingContents sections={scope.manifest.sections} />;
  }
  if (routeDecision.isPreviewActive) {
    return (
      <p data-chapter-reading-preview-tree="empty" className="px-2 py-1.5 text-meta text-ink-muted">
        DEV 預覽模式・尚無預覽稿
      </p>
    );
  }

  const topics = await getTopics(chapterIdNum);
  const refs = await getQuestionRefsByTopicIds(topics.map((t) => t.id));
  const mainIds = new Set(refs.map((r) => r.id));
  const crossIdMap = crossIdsByTopic(chapter.full_title, topics);

  const fullCross = new Map(
    [...crossIdMap].map(([id, ids]) => [id, ids.filter((qid) => !mainIds.has(qid))]),
  );
  const fullNodes = buildTreeNodesFromRefs(topics, refs, fullCross);

  const { filter: sittingFilter } = resolveSittingFilter(searchParams, globalScope);
  if (!isFiltering(sittingFilter)) {
    return <TopicTree nodes={fullNodes} />;
  }

  const numbers = Object.fromEntries(numberTopics(fullNodes, (n) => n.id));
  const filteredRefs = refs.filter((r) => matchesSittingId(r.id, sittingFilter));
  const filteredCross = new Map(
    [...crossIdMap].map(([id, ids]) => [
      id,
      ids.filter((qid) => !mainIds.has(qid) && matchesSittingId(qid, sittingFilter)),
    ]),
  );
  const filteredNodes = buildTreeNodesFromRefs(
    topics,
    filteredRefs,
    filteredCross,
  );

  return <TopicTree nodes={filteredNodes} numbers={numbers} />;
}
