"use client";

import { useMemo } from "react";
import { Star } from "lucide-react";
import { useFavorites } from "@/components/favorites/FavoritesProvider";
import { NotebookList, type NotebookGroup } from "@/components/notebook/NotebookList";
import { SubjectPicker } from "@/components/subjects/SubjectPicker";
import { EmptyState, LinkButton } from "@/components/ui/primitives";
import type { Subject } from "@/lib/types";

interface FavoritesQuestionSectionProps {
  subjects: Subject[];
  /** 每個科目對應的收藏題目 id（依 SSR 載入時快照，由 client 端依 useFavorites() 即時過濾） */
  questionIdsBySubject: Record<string, string[]>;
  subjectId: string;
  subjectName: string;
  subjectGroupId?: string;
  groups: NotebookGroup[];
  reviewHref: string;
  exportHref: string;
  userId: string;
  devMode: boolean;
}

/**
 * 收藏本「題目」分頁內容（C-5）：
 * 用 useFavorites() 即時過濾各科題數小計與題目清單，取消收藏後立即從畫面移除且不重抓整頁 RSC。
 */
export function FavoritesQuestionSection({
  subjects,
  questionIdsBySubject,
  subjectId,
  subjectName,
  subjectGroupId,
  groups,
  reviewHref,
  exportHref,
  userId,
  devMode,
}: FavoritesQuestionSectionProps) {
  const favorites = useFavorites();

  const { counts, totalAcrossSubjects } = useMemo(() => {
    const map = new Map<string, number>();
    let sum = 0;
    const live = favorites?.loggedIn === true;
    for (const [sid, qids] of Object.entries(questionIdsBySubject)) {
      const count = live
        ? qids.filter((id) => favorites.isFavorite(id, "question") || favorites.isPending(id, "question")).length
        : qids.length;
      map.set(sid, count);
      sum += count;
    }
    return { counts: map, totalAcrossSubjects: sum };
  }, [questionIdsBySubject, favorites]);

  if (favorites?.loggedIn === true && totalAcrossSubjects === 0) {
    return (
      <EmptyState
        icon={Star}
        title="還沒有收藏的題目"
        action={
          <LinkButton href="/quiz" variant="primary">
            去做題
          </LinkButton>
        }
      >
        在任何題目右上角按星號就能收藏
      </EmptyState>
    );
  }

  return (
    <>
      <div className="mb-6">
        <SubjectPicker
          subjects={subjects}
          counts={counts}
          selected={subjectId}
          hrefFor={(id) => `/favorites?tab=questions&subject=${encodeURIComponent(id)}`}
          responsive
        />
      </div>
      <div data-group={subjectGroupId}>
        <NotebookList
          key={`favorites-${subjectId}`}
          source="favorites"
          subjectName={subjectName}
          groups={groups}
          reviewHref={reviewHref}
          exportHref={exportHref}
          userId={userId}
          devMode={devMode}
        />
      </div>
    </>
  );
}
