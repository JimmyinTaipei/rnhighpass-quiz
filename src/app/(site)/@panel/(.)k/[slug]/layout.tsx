import { notFound } from "next/navigation";
import { KnowledgePanel } from "@/components/learn/KnowledgePanel";
import { knowledgeIndex } from "@/lib/knowledge";

/**
 * 知識面板外框放在 layout（36-9）：標題只查靜態索引，配合同層 loading.tsx，
 * 點下去面板立刻打開（外框隨預取送到），內容再串流進來，不用等整篇文章才出現
 */
export default async function KnowledgePanelLayout(props: LayoutProps<"/k/[slug]">) {
  const { slug } = await props.params;
  const article = knowledgeIndex.articles[slug];
  if (!article) notFound();
  return (
    <KnowledgePanel title={article.title} slug={slug}>
      {props.children}
    </KnowledgePanel>
  );
}
