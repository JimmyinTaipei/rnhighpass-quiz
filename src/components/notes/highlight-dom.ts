import { createAnchor, locateAnchor, sectionText, type Anchor } from "@/lib/notes/highlights-anchor";

const prose = ".kb-prose[data-hl-section]";
const excluded = "table,figure,.kb-table-block,.kb-questions,.kb-embed,[data-hl-exclude],dialog,button,summary,textarea,input,[contenteditable]";
type Point = { node: Text; offset: number };

// 每個非空白字元保留 DOM 位址，段內折疊空白和換行不會改變持久化位移。
function indexSection(root: HTMLElement) {
  const points: (Point | null)[] = [];
  let raw = "";
  let space = false;
  const walk = (node: Node) => {
    if (node instanceof Text) {
      for (let offset = 0; offset < node.length; offset++) {
        const c = node.data[offset];
        if (/\s/u.test(c)) { space = true; continue; }
        if (space && raw) { raw += " "; points.push(null); }
        space = false;
        raw += c;
        points.push({ node, offset });
      }
    } else if (node instanceof Element) {
      if (node.matches(excluded)) { space = true; return; }
      const block = node.matches("p,li,br,aside,div,pre,blockquote,ul,ol,details");
      if (block) space = true;
      node.childNodes.forEach(walk);
      if (block) space = true;
    }
  };
  walk(root);
  return { ...sectionText(root.dataset.hlSection!, raw), root, points };
}

export function indexArticle(article: HTMLElement) {
  return Array.from(article.querySelectorAll<HTMLElement>(prose))
    .filter(root => root.closest("article") === article && !root.closest(excluded))
    .map(indexSection);
}
type Index = ReturnType<typeof indexArticle>;

function crossesExcluded(root: HTMLElement, range: Range) {
  return Array.from(root.querySelectorAll(excluded)).some(el => range.intersectsNode(el));
}

export function selectionAnchor(slug: string, sections: Index, range: Range) {
  const start = sections.find(s => s.root.contains(range.startContainer));
  const end = sections.find(s => s.root.contains(range.endContainer));
  if (!start || !end || range.collapsed) return null;
  if (start !== end) return "請一次選取同一段落的文字";
  if (crossesExcluded(start.root, range)) return null;
  const from = start.points.findIndex(p => p && range.comparePoint(p.node, p.offset) === 0 &&
    range.comparePoint(p.node, p.offset + 1) === 0);
  const to = start.points.findLastIndex(p => p && range.comparePoint(p.node, p.offset + 1) === 0 &&
    range.comparePoint(p.node, p.offset) === 0);
  if (from < 0 || to < from) return null;
  return createAnchor(slug, start, from, to + 1, end.id) ?? "請選取 400 字以內的原文";
}

export function locateRange(slug: string, sections: Index, anchor: Anchor) {
  const hit = locateAnchor(anchor, slug, sections);
  if (hit.kind === "orphan") return null;
  const part = sections.find(s => s.id === hit.section_id);
  const first = part?.points[hit.start_offset], last = part?.points[hit.end_offset - 1];
  if (!part || !first || !last) return null;
  const range = new Range();
  range.setStart(first.node, first.offset);
  range.setEnd(last.node, last.offset + 1);
  return crossesExcluded(part.root, range) ? null : { range, hit, part };
}

// 只索引當次開啟的段落，沿用選字的原文邊界。沒有正文時不回退讀取整篇。
export function sectionPromptInput(article: HTMLElement, id: string, sectionTitle: string) {
  const root = article.querySelector<HTMLElement>(prose + '[data-hl-section="' + CSS.escape(id) + '"]');
  if (!root || root.closest("article") !== article) return;
  const sectionText = indexSection(root).text;
  if (!sectionText) return;
  const articleTitle = article.querySelector("header h1")?.textContent ?? "";
  return { kind: "kb_section" as const, articleTitle, sectionTitle, sectionText };
}
