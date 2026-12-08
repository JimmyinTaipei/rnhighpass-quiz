import { articlesOfType, getArticleSummaries, questionCountOf, taxonomy } from "./index";
import { BROWSE_TYPES, DOMAIN_KIND_LABELS, PEDS_NAV, type ArticleSummary } from "./types";

/** 知識庫導覽的一項(側欄、手機「瀏覽分類」、/learn 首頁共用) */
export interface LearnNavEntry {
  href: string;
  name: string;
  /** 主要所屬在這裡的頁數(側欄顯示) */
  pages: number;
  /** 相關國考題數(題號聯集,首頁顯示) */
  questions: number;
  /** 還沒有任何頁面:淡色 +「即將推出」,點進去是說明頁 */
  soon: boolean;
}

export interface LearnNavGroup {
  label: string;
  entries: LearnNavEntry[];
}

/** 有小兒內容:小兒專屬(peds: true)或含自動偵測的小兒區段 */
export function isPeds(a: ArticleSummary): boolean {
  return !!a.peds || (a.pedsSections?.length ?? 0) > 0;
}

/** 小兒檢視收錄的頁面 */
export function pedsArticles(): ArticleSummary[] {
  return getArticleSummaries().filter(isPeds);
}

/** 小兒在系統篩選裡的代號（其他系統用 taxonomy 的分類 id） */
export const PEDS_FILTER_KEY = "peds";

export interface LearnSystemFilter {
  key: string;
  name: string;
}

/**
 * 知識庫首頁左欄「系統」「跨系統」兩組的清單（順序與名稱同 learnNavGroups），給比較表等頁當系統篩選用。
 * 不含「速查」（那是類型）與護理專業。
 */
export function learnSystemFilters(): LearnSystemFilter[] {
  return learnNavGroups()
    .slice(0, 2)
    .flatMap((g) =>
      g.entries.map((e) => ({
        key: e.href === PEDS_NAV.href ? PEDS_FILTER_KEY : e.href.replace("/learn/system/", ""),
        name: e.name,
      })),
    );
}

/** 一篇知識頁所屬的系統篩選代號（主系統＋也見於；小兒頁另算小兒） */
export function systemKeysOf(a: ArticleSummary, valid: ReadonlySet<string>): string[] {
  const keys = new Set([a.system, ...a.alsoIn].filter((k) => valid.has(k)));
  if (isPeds(a)) keys.add(PEDS_FILTER_KEY);
  return [...keys];
}

/** 四組,順序固定:系統 / 跨系統 / 速查 / 護理專業 */
export function learnNavGroups(): LearnNavGroup[] {
  const all = getArticleSummaries();
  const domainEntries = (kind: "system" | "cross" | "nursing"): LearnNavEntry[] =>
    taxonomy.domains
      .filter((d) => d.kind === kind)
      .map((d) => {
        const primary = all.filter((a) => a.system === d.id);
        return {
          href: `/learn/system/${d.id}`,
          name: d.name,
          pages: primary.length,
          questions: questionCountOf(primary),
          soon: d.primaryCount + d.alsoCount === 0,
        };
      });
  const peds = pedsArticles();
  return [
    { label: DOMAIN_KIND_LABELS.system, entries: domainEntries("system") },
    {
      label: DOMAIN_KIND_LABELS.cross,
      entries: [
        ...domainEntries("cross"),
        { href: PEDS_NAV.href, name: PEDS_NAV.label, pages: peds.length, questions: questionCountOf(peds), soon: peds.length === 0 },
      ],
    },
    {
      label: "速查",
      entries: BROWSE_TYPES.map((t) => {
        const list = articlesOfType(t.type);
        return {
          href: `/learn/type/${t.type}`,
          name: t.label,
          pages: list.length,
          questions: questionCountOf(list),
          soon: list.length === 0,
        };
      }),
    },
    { label: DOMAIN_KIND_LABELS.nursing, entries: domainEntries("nursing") },
  ];
}
