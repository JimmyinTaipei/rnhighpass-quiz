"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useFavoriteSystem } from "./useFavoriteSystem";
import { BookOpen, ChevronRight } from "lucide-react";
import { FavoriteButton } from "@/components/favorites/FavoriteButton";
import { useFavorites } from "@/components/favorites/FavoritesProvider";
import { SystemDropdown } from "@/components/tables/SystemDropdown";
import { EmptyState, FOCUS, LinkButton, SectionTitle } from "@/components/ui/primitives";
import type {
  ChapterFavoriteItem,
  KnowledgeFavoriteGroup,
  KnowledgeFavoriteMissingItem,
} from "@/lib/knowledge-favorites";
import { cn } from "@/lib/utils";

export type { ChapterFavoriteItem, KnowledgeFavoriteGroup, KnowledgeFavoriteMissingItem };

const CHAPTERS_KEY = "__chapters__";
const OTHER_KEY = "__other__";

/** 「收藏本 › 知識頁」：章節頁單獨置頂、知識頁依主分類系統分組（21b #10）；上方提供分類篩選下拉 */
export function KnowledgeFavoriteList({
  chapters = [],
  groups,
  missing = [],
  systemOrder = [],
  syncWithFavorites = true,
}: {
  chapters?: ChapterFavoriteItem[];
  groups: KnowledgeFavoriteGroup[];
  missing?: KnowledgeFavoriteMissingItem[];
  /** 系統排序順序（來自 taxonomy.domains）；無主分類者歸「其他」放最後 */
  systemOrder?: readonly string[];
  /** 正式收藏本開啟（預設 true）；開發預覽頁可關掉避免被登入帳號狀態過濾 */
  syncWithFavorites?: boolean;
}) {
  const favorites = useFavorites();

  const isVisible = (target: string) =>
    !syncWithFavorites ||
    favorites?.loggedIn !== true ||
    favorites.isFavorite(target, "knowledge") ||
    favorites.isPending(target, "knowledge");

  const visibleChapters = chapters.filter((c) => isVisible(c.target));
  const visibleGroups = groups
    .map((g) => {
      const pageSaved = g.pageSaved && isVisible(g.slug);
      const sections = g.sections.filter((s) => isVisible(s.key));
      const missingSections = (g.missingSections ?? []).filter((m) => isVisible(m.key));
      return { ...g, pageSaved, sections, missingSections };
    })
    .filter((g) => g.pageSaved || g.sections.length > 0 || g.missingSections.length > 0);

  const visibleMissing = missing.filter((m) => isVisible(m.target));

  const systemSections = useMemo(() => {
    const orderMap = new Map(systemOrder.map((id, i) => [id, i]));
    const buckets = new Map<
      string,
      {
        key: string;
        name: string;
        chapters: typeof visibleChapters;
        articles: typeof visibleGroups;
        missing: typeof visibleMissing;
      }
    >();
    const ensure = (key: string, name: string) => {
      let b = buckets.get(key);
      if (!b) {
        b = { key, name, chapters: [], articles: [], missing: [] };
        buckets.set(key, b);
      }
      return b;
    };
    for (const c of visibleChapters) {
      ensure(CHAPTERS_KEY, "章節頁").chapters.push(c);
    }
    for (const g of visibleGroups) {
      const key = g.systemId && g.systemName ? g.systemId : OTHER_KEY;
      const name = g.systemId && g.systemName ? g.systemName : "其他";
      ensure(key, name).articles.push(g);
    }
    for (const m of visibleMissing) {
      ensure(OTHER_KEY, "其他").missing.push(m);
    }
    return [...buckets.values()].sort((a, b) => {
      if (a.key === CHAPTERS_KEY) return -1;
      if (b.key === CHAPTERS_KEY) return 1;
      if (a.key === OTHER_KEY) return 1;
      if (b.key === OTHER_KEY) return -1;
      const oa = orderMap.get(a.key) ?? Number.MAX_SAFE_INTEGER;
      const ob = orderMap.get(b.key) ?? Number.MAX_SAFE_INTEGER;
      if (oa !== ob) return oa - ob;
      return a.name.localeCompare(b.name, "zh-Hant");
    });
  }, [visibleChapters, visibleGroups, visibleMissing, systemOrder]);
  const [effectiveSystem, setSelectedSystem] = useFavoriteSystem(systemSections);

  if (visibleChapters.length === 0 && visibleGroups.length === 0 && visibleMissing.length === 0) {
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
        在知識頁或章節頁標題旁按星號，就能收進這裡方便複習
      </EmptyState>
    );
  }

  const totalCount = visibleChapters.length + visibleGroups.length + visibleMissing.length;
  const dropdownOptions = systemSections.map((s) => ({
    key: s.key,
    name: s.name,
    count: s.chapters.length + s.articles.length + s.missing.length,
  }));
  const shownSections = effectiveSystem
    ? systemSections.filter((s) => s.key === effectiveSystem)
    : systemSections;
  const hasChapters = visibleChapters.length > 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <SystemDropdown
          value={effectiveSystem}
          onChange={setSelectedSystem}
          totalCount={totalCount}
          options={dropdownOptions}
          unit={hasChapters ? "項" : "篇"}
        />
      </div>

      {shownSections.map((sec) => {
        const count = sec.chapters.length + sec.articles.length + sec.missing.length;
        const unit = sec.key === CHAPTERS_KEY ? "章" : "篇";
        return (
          <section key={sec.key} className="space-y-2">
            <SectionTitle className="mb-1">
              <span>{sec.name}</span>
              <span className="ml-1.5 text-meta font-normal text-ink-muted tabular-nums">
                {count} {unit}
              </span>
            </SectionTitle>
            <ul className="space-y-2">
              {sec.chapters.map((c) => (
                <li key={c.target} className="rounded-card border border-line bg-inset p-3">
                  <div className="flex items-center gap-2">
                    <Link
                      href={c.href}
                      className={cn(
                        "min-w-0 flex-1 rounded-chip text-ui font-semibold text-blue-deep hover:underline",
                        FOCUS,
                      )}
                    >
                      {c.subjectName && (
                        <span className="mr-1.5 text-meta font-normal text-ink-muted">
                          {c.subjectName}
                        </span>
                      )}
                      {c.title}
                    </Link>
                    <FavoriteButton questionId={c.target} kind="knowledge" label={c.target.includes("#") ? "這一節" : "這一章"} size={16} />
                  </div>
                </li>
              ))}
              {sec.articles.map((g) => (
                <li key={g.slug} className="rounded-card border border-line bg-inset p-3">
                  <div className="flex items-center gap-2">
                    <Link
                      href={g.href}
                      className={cn(
                        "min-w-0 flex-1 rounded-chip text-ui font-semibold text-blue-deep hover:underline",
                        FOCUS,
                      )}
                    >
                      {g.title}
                    </Link>
                    {g.pageSaved && (
                      <FavoriteButton questionId={g.slug} kind="knowledge" label="這一頁" size={16} />
                    )}
                  </div>
                  {(g.sections.length > 0 || g.missingSections.length > 0) && (
                    <ul className="mt-1.5 space-y-1 border-l border-line pl-3">
                      {g.sections.map((s) => (
                        <li key={s.key} className="flex items-center gap-2 text-ui">
                          <Link
                            href={s.href}
                            className={cn(
                              "flex min-w-0 flex-1 items-start gap-1 rounded-chip text-ink hover:text-blue-deep hover:underline",
                              FOCUS,
                            )}
                          >
                            <ChevronRight
                              size={14}
                              aria-hidden
                              className="mt-[0.25em] shrink-0 text-ink-muted"
                            />
                            <span className="min-w-0">
                              {s.path.length > 0 && (
                                <span className="text-ink-muted">{s.path.join(" › ")} › </span>
                              )}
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
                            <ChevronRight
                              size={14}
                              aria-hidden
                              className="mt-[0.25em] shrink-0 text-ink-muted"
                            />
                            <span className="min-w-0">這段內容已移除，可取消收藏</span>
                          </span>
                          <FavoriteButton
                            questionId={m.key}
                            kind="knowledge"
                            label="這段已移除的內容"
                            size={15}
                          />
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
              {sec.missing.map((m) => (
                <li key={m.target} className="rounded-card border border-line bg-inset p-3">
                  <div className="flex items-center gap-2">
                    <p className="min-w-0 flex-1 text-ui text-ink-muted">這段內容已移除，可取消收藏</p>
                    <FavoriteButton
                      questionId={m.target}
                      kind="knowledge"
                      label="這段已移除的內容"
                      size={16}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
