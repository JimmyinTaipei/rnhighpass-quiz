import type { Element, Root } from "hast";
import { visit } from "unist-util-visit";
import { readKnowledgeData } from "./data-files";
import { loadArticle } from "./index";

export interface KnowledgeTableRef {
  id: string;
  title: string;
  articleSlug: string;
  articleTitle: string;
  sectionId: string | null;
}

export const KNOWLEDGE_TABLE_ID_RE = /^kb-[a-z0-9][a-z0-9-]{0,115}$/;

let cachedIndex: Record<string, KnowledgeTableRef> | null = null;

/**
 * Metadata lives in assets, rather than increasing the Worker bundle.
 * 只在模組層級快取解析完成的純資料物件，不在跨請求間共用進行中的 Promise
 * （Cloudflare Workers 禁止跨請求共用 I/O）；讀取失敗或回傳 null 時不快取，下次重試。
 */
export async function loadKnowledgeTableIndex() {
  if (cachedIndex) return cachedIndex;
  const index = await readKnowledgeData<Record<string, KnowledgeTableRef>>("table-index.json");
  if (index) cachedIndex = index;
  return index;
}

export async function loadKnowledgeTable(id: string) {
  if (!KNOWLEDGE_TABLE_ID_RE.test(id)) return null;
  const ref = (await loadKnowledgeTableIndex())?.[id];
  if (!ref) return null;
  const article = await loadArticle(ref.articleSlug);
  if (!article) return null;
  let table: Element | null = null;
  const find = (root: Root) => visit(root, "element", (node) => {
    if (node.tagName === "table" && node.properties["data-table-id"] === id) table = node;
  });
  find(article.intro);
  const walk = (sections: typeof article.sections) => {
    for (const section of sections) {
      find(section.content);
      walk(section.children);
    }
  };
  walk(article.sections);
  if (!table) return null;
  const content: Root = { type: "root", children: [table] };
  return { ref, article, content };
}
