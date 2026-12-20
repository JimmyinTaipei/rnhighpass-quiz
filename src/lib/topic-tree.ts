import type { Question, Topic } from "./types";

export interface TopicNode<T = Question> {
  references: string[];
  topic: Topic;
  children: TopicNode<T>[];
  questions: T[];
  /** 跨章收錄題(主章在別處、這一節也收的題；規格 A 的 S3)，只放本節自己的 */
  crossQuestions: T[];
  /** 含所有子孫的累計數量，用於標題旁的計數與「是否整個隱藏」判斷 */
  totalQuestions: number;
  totalCross: number;
}

export interface ChapterContent<T = Question> {
  tree: TopicNode<T>[];
  questionTotal: number;
}

/**
 * 用 parent_topic_id 把 topics 建成真正的樹，並把題目掛上去。
 *
 * 原本的章節頁只靠 level === 2 二分、parent_topic_id 完全沒用到，所以
 * level 3 只是縮排的文字，沒有真正包在 level 2 底下。閱讀頁的巢狀內容與
 * 左側大綱吃的是同一棵樹，所以這裡只建一次。
 */
export function buildChapterContent<T extends { id: string; topic_id?: number | null }>(
  topics: Topic[],
  questions: T[],
  /** topic id → 跨章收錄題；不傳就不顯示跨章區塊 */
  crossByTopic: Map<number, T[]> = new Map(),
): ChapterContent<T> {
  const questionsByTopic = new Map<number, T[]>();
  for (const q of questions) {
    if (q.topic_id == null) continue;
    const list = questionsByTopic.get(q.topic_id) ?? [];
    list.push(q);
    questionsByTopic.set(q.topic_id, list);
  }

  const nodeById = new Map<number, TopicNode<T>>();
  for (const topic of topics) {
    nodeById.set(topic.id, {
      topic, references: [],
      children: [],
      questions: questionsByTopic.get(topic.id) ?? [],
      crossQuestions: crossByTopic.get(topic.id) ?? [],
      totalQuestions: 0,
      totalCross: 0,
    });
  }

  const roots: TopicNode<T>[] = [];
  for (const topic of topics) {
    const node = nodeById.get(topic.id)!;
    const parent = topic.parent_topic_id != null ? nodeById.get(topic.parent_topic_id) : undefined;
    // parent_topic_id 指到別章(理論上不會發生)時當成根節點，不要整個掉掉
    if (parent) parent.children.push(node);
    else roots.push(node);
  }

  const byOrder = (a: TopicNode<T>, b: TopicNode<T>) =>
    a.topic.order_index - b.topic.order_index;

  // 計數保留各節收錄，渲染只保留全章第一次出現的卡。主章優先於跨章。
  const allMain = new Set(questions.map(q => q.id));
  const placed = new Set<string>();
  const rollUp = (node: TopicNode<T>) => {
    node.children.sort(byOrder);
    const main = new Set<string>();
    const cross = new Set<string>();
    function place(q: T, ids: Set<string>) {
      if (ids.has(q.id)) return false;
      ids.add(q.id);
      if (placed.has(q.id)) {
        node.references.push(q.id);
        return false;
      }
      placed.add(q.id);
      return true;
    }
    node.questions = node.questions.filter(q => place(q, main));
    node.crossQuestions = node.crossQuestions.filter(q => !allMain.has(q.id) && place(q, cross));
    for (const child of node.children) {
      const ids = rollUp(child);
      ids.main.forEach(id => main.add(id));
      ids.cross.forEach(id => cross.add(id));
    }
    node.totalQuestions = main.size;
    node.totalCross = cross.size;
    return { main, cross };
  };
  roots.sort(byOrder);
  roots.forEach(rollUp);
  return { tree: roots, questionTotal: allMain.size };
}

/** 有題目才值得顯示 */
export function hasContent(node: TopicNode): boolean {
  return node.totalQuestions > 0 || node.totalCross > 0;
}

/** 供 <details id> 與大綱的 anchor 共用，兩邊一定要一致 */
export function topicAnchorId(topicId: number): string {
  return `topic-${topicId}`;
}
