"use client";

import Link from "next/link";
import { Table2 } from "lucide-react";
import { FavoriteButton } from "@/components/favorites/FavoriteButton";
import { useFavorites } from "@/components/favorites/FavoritesProvider";
import { EmptyState, FOCUS, LinkButton } from "@/components/ui/primitives";
import type { ResolvedTableFavorite } from "@/lib/table-pairs";
import { cn } from "@/lib/utils";

export function TableFavoriteList({
  items,
  syncWithFavorites = true,
}: {
  items: { id: string; table: ResolvedTableFavorite | null }[];
  syncWithFavorites?: boolean;
}) {
  const favorites = useFavorites();
  const visible = items.filter(
    (item) =>
      !syncWithFavorites ||
      favorites?.loggedIn !== true ||
      favorites.isFavorite(item.id, "table") ||
      favorites.isPending(item.id, "table"),
  );
  if (!visible.length) {
    return (
      <EmptyState
        icon={Table2}
        title="還沒有收藏的表格"
        action={
          <LinkButton href="/tables" variant="primary">
            去看比較表
          </LinkButton>
        }
      >
        在比較表或知識頁表格旁按星號，就能收進這裡方便複習
      </EmptyState>
    );
  }
  return (
    <ul className="divide-y divide-line">
      {visible.map(({ id, table }) => (
        <li key={id} className="flex items-center gap-3 py-3">
          <div className="min-w-0 flex-1">
            {table ? (
              <>
                <Link href={table.href} className={cn("block rounded-chip text-ui font-medium text-blue-deep hover:underline", FOCUS)}>
                  {table.title}
                </Link>
                {table.sourceHref && table.sourceTitle && (
                  <Link href={table.sourceHref} className={cn("mt-1 block rounded-chip text-meta text-ink-muted hover:underline", FOCUS)}>
                    出自〈{table.sourceTitle}〉
                  </Link>
                )}
              </>
            ) : (
              <p className="text-ui text-ink-muted">此表格已移除，可取消收藏</p>
            )}
          </div>
          <FavoriteButton questionId={id} kind="table" label="這張表格" className="kb-table-favorite" />
        </li>
      ))}
    </ul>
  );
}
