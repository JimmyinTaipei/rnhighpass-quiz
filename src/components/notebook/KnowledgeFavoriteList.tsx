"use client";

import Link from "next/link";
import { BookOpen, ChevronRight } from "lucide-react";
import { FavoriteButton } from "@/components/favorites/FavoriteButton";
import { useFavorites } from "@/components/favorites/FavoritesProvider";
import { EmptyState, FOCUS, LinkButton } from "@/components/ui/primitives";
import type {
  KnowledgeFavoriteGroup,
  KnowledgeFavoriteMissingItem,
} from "@/lib/knowledge-favorites";
import { cn } from "@/lib/utils";

export type { KnowledgeFavoriteGroup, KnowledgeFavoriteMissingItem };

/** 「收藏本 › 知識頁」：依頁分組，整頁一列、收藏的段落縮排在底下(頁名 › 一、段落)；已移除內容仍可取消收藏 */
export function KnowledgeFavoriteList({
  groups,
  missing = [],
  syncWithFavorites = true,
}: {
  groups: KnowledgeFavoriteGroup[];
  missing?: KnowledgeFavoriteMissingItem[];
  /** 正式收藏本開啟（預設 true）；開發預覽頁可關掉避免被登入帳號狀態過濾 */
  syncWithFavorites?: boolean;
}) {
  const favorites = useFavorites();
  const isVisible = (target: string) =>
    !syncWithFavorites ||
    favorites?.loggedIn !== true ||
    favorites.isFavorite(target, "knowledge") ||
    favorites.isPending(target, "knowledge");

  const visibleGroups = groups
    .map((g) => {
      const pageSaved = g.pageSaved && isVisible(g.slug);
      const sections = g.sections.filter((s) => isVisible(s.key));
      const missingSections = (g.missingSections ?? []).filter((m) => isVisible(m.key));
      return { ...g, pageSaved, sections, missingSections };
    })
    .filter((g) => g.pageSaved || g.sections.length > 0 || g.missingSections.length > 0);

  const visibleMissing = missing.filter((m) => isVisible(m.target));

  if (visibleGroups.length === 0 && visibleMissing.length === 0) {
    return (
      <EmptyState
        icon={BookOpen}
        title="還沒有收藏的知識頁"
        action={
          <LinkButton href="/learn" variant="primary">
            去逛知識庫
          </LinkButton>
        }
      >
        在知識頁標題旁按星號，就能收進這裡方便複習
      </EmptyState>
    );
  }

  return (
    <ul className="space-y-2">
      {visibleGroups.map((g) => (
        <li key={g.slug} className="rounded-card border border-line bg-inset p-3">
          <div className="flex items-center gap-2">
            <Link href={g.href} className={cn("min-w-0 flex-1 rounded-chip text-ui font-semibold text-blue-deep hover:underline", FOCUS)}>
              {g.title}
            </Link>
            {g.pageSaved && <FavoriteButton questionId={g.slug} kind="knowledge" label="這一頁" size={16} />}
          </div>
          {(g.sections.length > 0 || g.missingSections.length > 0) && (
            <ul className="mt-1.5 space-y-1 border-l border-line pl-3">
              {g.sections.map((s) => (
                <li key={s.key} className="flex items-center gap-2 text-ui">
                  <Link href={s.href} className={cn("flex min-w-0 flex-1 items-start gap-1 rounded-chip text-ink hover:text-blue-deep hover:underline", FOCUS)}>
                    <ChevronRight size={14} aria-hidden className="mt-[0.25em] shrink-0 text-ink-muted" />
                    <span className="min-w-0">
                      {s.path.length > 0 && <span className="text-ink-muted">{s.path.join(" › ")} › </span>}
                      {s.number}
                      {s.title}
                    </span>
                  </Link>
                  <FavoriteButton questionId={s.key} kind="knowledge" label="這一段" size={15} />
                </li>
              ))}
              {g.missingSections.map((m) => (
                <li key={m.key} className="flex items-center gap-2 text-ui">
                  <span className="flex min-w-0 flex-1 items-start gap-1 text-ink-muted">
                    <ChevronRight size={14} aria-hidden className="mt-[0.25em] shrink-0 text-ink-muted" />
                    <span className="min-w-0">這段內容已移除，可取消收藏</span>
                  </span>
                  <FavoriteButton questionId={m.key} kind="knowledge" label="這段已移除的內容" size={15} />
                </li>
              ))}
            </ul>
          )}
        </li>
      ))}
      {visibleMissing.map((m) => (
        <li key={m.target} className="rounded-card border border-line bg-inset p-3">
          <div className="flex items-center gap-2">
            <p className="min-w-0 flex-1 text-ui text-ink-muted">這段內容已移除，可取消收藏</p>
            <FavoriteButton questionId={m.target} kind="knowledge" label="這段已移除的內容" size={16} />
          </div>
        </li>
      ))}
    </ul>
  );
}
