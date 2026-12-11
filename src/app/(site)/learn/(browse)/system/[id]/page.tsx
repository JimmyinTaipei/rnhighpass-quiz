import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isAdmin } from "@/lib/auth";
import { ArticleRow, ArticleRowList } from "@/components/learn/ArticleRow";
import { ExpandableRows } from "@/components/learn/ExpandableRows";
import { ComingSoon } from "@/components/learn/ComingSoon";
import { FilterSheet } from "@/components/learn/FilterSheet";
import { OrganGroups } from "@/components/learn/OrganGroups";
import { LearnBrowseMenu } from "@/components/learn/LearnBrowseMenu";
import { SearchBox } from "@/components/search/SearchBox";
import { BackButton } from "@/components/shell/TitleBack";
import { Segmented } from "@/components/ui/controls";
import { PageHeader } from "@/components/ui/page";
import { Card, Chip, EmptyState, LinkButton, SectionTitle } from "@/components/ui/primitives";
import { groupByOrgan } from "@/lib/knowledge/grouping";
import { isPeds } from "@/lib/knowledge/nav";
import { articlesInDomain, byExamCount, getDomain, relatedCountsFor } from "@/lib/knowledge";
import { DOMAIN_KIND_LABELS, SYSTEM_TYPE_CHIPS, type ArticleSummary } from "@/lib/knowledge/types";

export async function generateMetadata(props: PageProps<"/learn/system/[id]">): Promise<Metadata> {
  const { id } = await props.params;
  const d = getDomain(id);
  return {
    title: d ? `${d.name}・知識庫` : "知識庫",
    description: d?.description ?? undefined,
  };
}

interface Item {
  article: ArticleSummary;
  /** alsoIn 頁:低調標示主分類 */
  note?: string;
}

function Rows({
  items,
  showDraft,
  withType,
  collapsible,
  defaultExpanded,
}: {
  items: Item[];
  showDraft: boolean;
  withType?: boolean;
  /** 分組清單：超過 5 篇先顯示前 5 篇（長清單規則）；單一長清單不收合 */
  collapsible?: boolean;
  defaultExpanded?: boolean;
}) {
  const rows = items.map(({ article, note }) => (
    <ArticleRow
      key={article.slug}
      article={article}
      note={note}
      showDraft={showDraft}
      related={article.category === "disease" ? relatedCountsFor(article.slug) : null}
      typeLabel={withType ? SYSTEM_TYPE_CHIPS.find((c) => c.categories.includes(article.category))?.label : undefined}
    />
  ));
  return collapsible ? (
    <ExpandableRows defaultExpanded={defaultExpanded}>{rows}</ExpandableRows>
  ) : (
    <ArticleRowList>{rows}</ArticleRowList>
  );
}

/**
 * 一個系統(或護理專業)底下的頁面。
 * 系統:上方類型 chips(?type=，手機版收成 FilterSheet 底部選單)與右上排序切換(預設依類型分區塊;?sort=exam 混成一個清單)。
 *   區塊與 chips 順序同 SYSTEM_TYPE_CHIPS;沒有頁面的類型隱藏;病原體不出現。
 * 護理專業:沒有 chips、切換與區塊標題,單一清單依題數排序。
 * 跨系統(腫瘤、感染):依器官系統分組(lib/knowledge/grouping.ts),沒有 chips 與切換。
 * 區塊內與混合清單都依相關題數由高到低、同題數依名稱(byExamCount)。
 */
export default async function LearnSystemPage(props: PageProps<"/learn/system/[id]">) {
  const [{ id }, searchParams] = await Promise.all([props.params, props.searchParams]);
  const domain = getDomain(id);
  if (!domain) notFound();
  const showDraft = await isAdmin();
  const { primary, also } = articlesInDomain(id);

  // 跨系統(腫瘤、感染):不顯示 chips 與切換,依器官系統分組,病原體也列出
  if (domain.kind === "cross") {
    const all = [...primary, ...also];
    const mainNote = (a: ArticleSummary) =>
      a.system === id ? undefined : `主分類:${getDomain(a.system)?.name ?? a.system}`;
    return (
      <div>
        <BackButton show="hidden md:block lg:hidden" className="mb-2" />
        <PageHeader
          hideBack
          subtitle={`知識庫・${DOMAIN_KIND_LABELS.cross}`}
          title={domain.name}
          meta={`${primary.length} 篇`}
          description={domain.description ?? undefined}
        />
        <LearnBrowseMenu />
        <SearchBox scope="knowledge" className="mb-5 w-full" />
        {all.length === 0 ? (
          <ComingSoon description={domain.description} />
        ) : (
          <OrganGroups groups={groupByOrgan(all, byExamCount, mainNote)} showDraft={showDraft} />
        )}
      </div>
    );
  }

  const items: Item[] = [
    ...primary.map((article) => ({ article })),
    ...also.map((article) => ({ article, note: `主分類:${getDomain(article.system)?.name ?? article.system}` })),
  ]
    .filter(({ article }) => article.category !== "pathogen")
    .sort((a, b) => byExamCount(a.article, b.article));

  const isNursing = domain.kind === "nursing";
  const chips = SYSTEM_TYPE_CHIPS.filter((c) => items.some((i) => c.categories.includes(i.article.category)));
  const rawType = typeof searchParams.type === "string" ? searchParams.type : null;
  const chip = isNursing ? null : (chips.find((c) => c.key === rawType) ?? null);
  const byExam = !isNursing && searchParams.sort === "exam";
  // 「只看小兒」(?peds=1):獨立於類型 chips;這個系統沒有小兒相關頁面就不顯示
  const hasPeds = !isNursing && items.some((i) => isPeds(i.article));
  const pedsOnly = hasPeds && searchParams.peds === "1";
  const visible = items.filter(
    (i) => (!chip || chip.categories.includes(i.article.category)) && (!pedsOnly || isPeds(i.article)),
  );

  const href = (type: string | null, exam: boolean, peds = pedsOnly) => {
    const p = new URLSearchParams();
    if (type) p.set("type", type);
    if (exam) p.set("sort", "exam");
    if (peds) p.set("peds", "1");
    const qs = p.toString();
    return qs ? `/learn/system/${id}?${qs}` : `/learn/system/${id}`;
  };

  return (
    <div>
      <BackButton show="hidden md:block lg:hidden" className="mb-2" />
      <PageHeader
        hideBack
        subtitle={`知識庫・${DOMAIN_KIND_LABELS[domain.kind]}`}
        title={domain.name}
        meta={items.length > 0 ? `${primary.length} 篇` : undefined}
        description={items.length > 0 ? (domain.description ?? undefined) : undefined}
        actions={
          !isNursing && items.length > 0 ? (
            <Segmented
              label="排序"
              value={byExam ? "exam" : "type"}
              options={[
                { value: "type", label: "依類型", href: href(chip?.key ?? null, false) },
                { value: "exam", label: "依考題數", href: href(chip?.key ?? null, true) },
              ]}
            />
          ) : undefined
        }
      />

      <LearnBrowseMenu />

      <SearchBox scope="knowledge" className="mb-5 w-full" />

      {items.length === 0 && <ComingSoon description={domain.description} />}

      {!isNursing && (chips.length > 1 || hasPeds) && (
        <div className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-meta">
          {chips.length > 1 && (
            <FilterSheet
              label="分類"
              options={[
                { key: "all", label: "全部", href: href(null, byExam), active: !chip },
                ...chips.map((c) => ({ key: c.key, label: c.label, href: href(c.key, byExam), active: chip?.key === c.key })),
              ]}
            />
          )}
          {chips.length > 1 && (
            <nav aria-label="類型篩選" className="hidden flex-wrap gap-2 md:flex">
              <Chip selected={!chip} href={href(null, byExam)}>
                全部
              </Chip>
              {chips.map((c) => (
                <Chip key={c.key} selected={chip?.key === c.key} href={href(c.key, byExam)}>
                  {c.label}
                </Chip>
              ))}
            </nav>
          )}
          {hasPeds && (
            <Chip
              selected={pedsOnly}
              href={href(chip?.key ?? null, byExam, !pedsOnly)}
              className={pedsOnly ? undefined : "border-dashed"}
            >
              <span aria-hidden>{pedsOnly ? "✓" : "＋"}</span> 只看小兒
            </Chip>
          )}
        </div>
      )}

      {visible.length === 0 && items.length > 0 && (
        <Card padding="none">
          <EmptyState
            title="這個篩選沒有頁面"
            action={
              <LinkButton href={href(null, byExam, false)} variant="gray">
                顯示全部
              </LinkButton>
            }
          >
            可以切換其他類型，或取消小兒篩選
          </EmptyState>
        </Card>
      )}

      {isNursing || byExam ? (
        visible.length > 0 && <Rows items={visible} showDraft={showDraft} withType={byExam} />
      ) : (
        chips
          .filter((c) => !chip || c.key === chip.key)
          .map((c) => {
            const list = visible.filter((i) => c.categories.includes(i.article.category));
            if (list.length === 0) return null;
            return (
              <section key={c.key} className="mb-8">
                <SectionTitle className="px-1">
                  {c.label} <span className="ml-1 text-meta font-normal tabular-nums">{list.length}</span>
                </SectionTitle>
                <Rows items={list} showDraft={showDraft} collapsible defaultExpanded={chip !== null || pedsOnly} />
              </section>
            );
          })
      )}
    </div>
  );
}
