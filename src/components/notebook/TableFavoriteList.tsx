"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Table2 } from "lucide-react";
import { FavoriteButton } from "@/components/favorites/FavoriteButton";
import { useFavorites } from "@/components/favorites/FavoritesProvider";
import { SystemDropdown } from "@/components/tables/SystemDropdown";
import { EmptyState, FOCUS, LinkButton, SectionTitle } from "@/components/ui/primitives";
import type { ResolvedTableFavorite } from "@/lib/table-pairs";
import { cn } from "@/lib/utils";

const OTHER_KEY = "__other__";

export interface TableFavoriteItem {
  id: string;
  table: ResolvedTableFavorite | null;
  /** 所屬知識頁主分類代號（沒有時歸「其他」，21b #10） */
  systemId?: string;
  /** 所屬知識頁主分類名稱（沒有時歸「其他」，21b #10） */
  systemName?: string;
}

/** 「收藏本 › 表格」：跟著所在知識頁的主分類分組（21b #10），上方提供「系統：全部 ▾」篩選下拉 */
export function TableFavoriteList({
  items,
  systemOrder = [],
  syncWithFavorites = true,
}: {
  items: TableFavoriteItem[];
  systemOrder?: readonly string[];
  syncWithFavorites?: boolean;
}) {
  const favorites = useFavorites();
  const [selectedSystem, setSelectedSystem] = useState("");

  const visible = items.filter(
    (item) =>
      !syncWithFavorites ||
      favorites?.loggedIn !== true ||
      favorites.isFavorite(item.id, "table") ||
      favorites.isPending(item.id, "table"),
  );

  const systemSections = useMemo(() => {
    const orderMap = new Map(systemOrder.map((id, i) => [id, i]));
    const buckets = new Map<string, { key: string; name: string; items: TableFavoriteItem[] }>();
    for (const item of visible) {
      const key = item.systemId && item.systemName ? item.systemId : OTHER_KEY;
      const name = item.systemId && item.systemName ? item.systemName : "其他";
      let b = buckets.get(key);
      if (!b) {
        b = { key, name, items: [] };
        buckets.set(key, b);
      }
      b.items.push(item);
    }
    return [...buckets.values()].sort((a, b) => {
      if (a.key === OTHER_KEY) return 1;
      if (b.key === OTHER_KEY) return -1;
      const oa = orderMap.get(a.key) ?? Number.MAX_SAFE_INTEGER;
      const ob = orderMap.get(b.key) ?? Number.MAX_SAFE_INTEGER;
      if (oa !== ob) return oa - ob;
      return a.name.localeCompare(b.name, "zh-Hant");
    });
  }, [visible, systemOrder]);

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

  const effectiveSystem =
    selectedSystem && systemSections.some((s) => s.key === selectedSystem) ? selectedSystem : "";
  const dropdownOptions = systemSections.map((s) => ({
    key: s.key,
    name: s.name,
    count: s.items.length,
  }));
  const shownSections = effectiveSystem
    ? systemSections.filter((s) => s.key === effectiveSystem)
    : systemSections;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <SystemDropdown
          value={effectiveSystem}
          onChange={setSelectedSystem}
          totalCount={visible.length}
          options={dropdownOptions}
          unit="張"
        />
      </div>

      {shownSections.map((sec) => (
        <section key={sec.key}>
          <SectionTitle className="mb-1">
            <span>{sec.name}</span>
            <span className="ml-1.5 text-meta font-normal text-ink-muted tabular-nums">
              {sec.items.length} 張
            </span>
          </SectionTitle>
          <ul className="divide-y divide-line">
            {sec.items.map(({ id, table }) => (
              <li key={id} className="flex items-center gap-3 py-3">
                <div className="min-w-0 flex-1">
                  {table ? (
                    <>
                      <Link
                        href={table.href}
                        className={cn(
                          "block rounded-chip text-ui font-medium text-blue-deep hover:underline",
                          FOCUS,
                        )}
                      >
                        {table.title}
                      </Link>
                      {table.sourceHref && table.sourceTitle && (
                        <Link
                          href={table.sourceHref}
                          className={cn(
                            "mt-1 block rounded-chip text-meta text-ink-muted hover:underline",
                            FOCUS,
                          )}
                        >
                          出自〈{table.sourceTitle}〉
                        </Link>
                      )}
                    </>
                  ) : (
                    <p className="text-ui text-ink-muted">此表格已移除，可取消收藏</p>
                  )}
                </div>
                <FavoriteButton
                  questionId={id}
                  kind="table"
                  label="這張表格"
                  className="kb-table-favorite"
                />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
