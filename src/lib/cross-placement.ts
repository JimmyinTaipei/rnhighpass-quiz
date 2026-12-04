import placementJson from "@/data/cross-placement.json";
import type { Topic } from "@/lib/types";

// 跨章收錄題(規格 A 的 S3)在各章收在哪一節。資料由
// database/scripts/export_cross_placement.py 從分章題本產生，只在 server 端用。

const placement = placementJson as Record<string, Record<string, string[]>>;

/**
 * 某章每個 topic 收了哪些跨章題(topic id → 題號)。
 * 只看本節自己，不含子節；topic 對不到(大綱改過還沒重跑)的題目就不顯示。
 */
export function crossIdsByTopic(chapterFullTitle: string, topics: Topic[]): Map<number, string[]> {
  const byKey = placement[chapterFullTitle] ?? {};
  const result = new Map<number, string[]>();
  for (const t of topics) {
    const ids = byKey[t.natural_key];
    if (ids?.length) result.set(t.id, ids);
  }
  return result;
}

/** 這些 topic 收的跨章題號(去重，依 topics 的順序；getTopics 已照 order_index 排) */
export function crossIdsOfTopics(chapterFullTitle: string, topics: Topic[]): string[] {
  const seen = new Set<string>();
  const byTopic = crossIdsByTopic(chapterFullTitle, topics);
  for (const t of topics) for (const id of byTopic.get(t.id) ?? []) seen.add(id);
  return [...seen];
}
