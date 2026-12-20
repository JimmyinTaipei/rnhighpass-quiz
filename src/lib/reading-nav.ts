import type { QuestionRef } from "./data";
import { buildChapterContent, type TopicNode } from "./topic-tree";
import type { Chapter, Topic } from "./types";

/**
 * 側邊欄最上方「切換軸」的一個項目。
 *
 * 目前只實作 kind === "subject"。疾病／藥物之後可能會變成跟科目平行的索引軸
 * (question_chapters 顯示約 3109/8960 題是跨章節的，所以它們比較像跨科的軸、
 * 不像每科內部的章節分法)，先把型別留好，屆時不用重寫 SubjectSwitcher。
 *
 * 注意：藥物目前在資料庫裡一筆都沒有(question_tags 的 tag_type 白名單寫死在
 * database/scripts/lib/parse_chapters.py，只收 block/dz/adm/other)，要做得先回到
 * 來源 markdown 補標註。這裡純粹是型別層的預留。
 */
export type NavScope =
  | { kind: "subject"; id: string; label: string }
  | { kind: "disease" | "drug"; id: string; label: string };

/**
 * 側邊欄 Ch 列表的一個群組。
 *
 * label 省略時不渲染群組標題，整份列表看起來就是一層平的 Ch 清單 —— 也就是
 * 現在的樣子。之後若要在科目內再分群(疾病/藥物/護理技術/特殊主題)，只要讓
 * buildChapterGroups 回多個帶 label 的群組即可，元件不用動。
 */
export interface ChapterGroup {
  label?: string;
  chapters: Chapter[];
}

export function buildChapterGroups(chapters: Chapter[]): ChapterGroup[] {
  if (chapters.length === 0) return [];
  return [{ chapters }];
}

/**
 * 側邊樹用的精簡節點。
 *
 * 側邊欄是 client component，而 TopicNode 裡掛著整份 Question 物件(題幹、四個
 * 選項、詳解)。直接把 TopicNode 傳進去，等於整章的題目會被序列化兩份送到瀏覽器。
 * 這裡只留樹狀結構與計數，payload 就只有標題與數字。
 */
export interface TreeNode {
  id: number;
  label: string;
  questionCount: number;
  /** 跨章收錄題數(規格 A 的 S3)；沒有主章題、只有跨章題的節也要列出來 */
  crossCount: number;
  children: TreeNode[];
}

/** TopicNode[] -> TreeNode[]，並丟掉沒有任何內容的分支(與內容區的 hasContent 一致) */
export function toTreeNodes(nodes: TopicNode<unknown>[]): TreeNode[] {
  return nodes
    .filter((n) => n.totalQuestions > 0 || n.totalCross > 0)
    .map((n) => ({
      id: n.topic.id,
      label: n.topic.heading_text,
      questionCount: n.totalQuestions,
      crossCount: n.totalCross,
      children: toTreeNodes(n.children),
    }));
}

/**
 * 側邊欄 Ch 列表的一列。
 *
 * 跟 ChapterGroup 分開是因為 Map 與完整的 Chapter 物件都不適合直接餵給
 * client component：這裡只留渲染要用的欄位，且是純陣列。
 */
export interface SidebarChapter {
  id: number;
  chapterNo: string;
  title: string;
  questionCount: number;
}

export interface SidebarChapterGroup {
  label?: string;
  chapters: SidebarChapter[];
}

export function buildSidebarChapters(
  groups: ChapterGroup[],
  questionCounts: Map<number, number>,
): SidebarChapterGroup[] {
  return groups.map((g) => ({
    label: g.label,
    chapters: g.chapters.map((c) => ({
      id: c.id,
      chapterNo: c.chapter_no,
      title: c.title,
      questionCount: questionCounts.get(c.id) ?? 0,
    })),
  }));
}

/**
 * 直接從「題目 -> topic」的精簡參照建出側邊樹。
 *
 * 與 buildChapterContent + toTreeNodes 同一套規則(後序累計、只留有內容的分支)，
 * 差別只在不需要 Question 全文 —— 側邊樹是獨立的平行路由 slot，每次換章都會
 * 重跑，沒必要把整章的題幹與詳解再抓一遍。
 */
export function buildTreeNodesFromRefs(
  topics: Topic[],
  refs: QuestionRef[],
  cross: Map<number, string[]> = new Map(),
): TreeNode[] {
  const byTopic = new Map([...cross].map(([topic_id, ids]) =>
    [topic_id, ids.map(id => ({ id, topic_id }))] as const));
  return toTreeNodes(buildChapterContent(topics, refs, byTopic).tree);
}
