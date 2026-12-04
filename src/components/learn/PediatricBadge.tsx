import { Badge } from "@/components/ui/primitives";
import type { ArticleSummary } from "@/lib/knowledge/types";

type PediatricMetadata = Pick<ArticleSummary, "peds" | "pedsSections">;

export function hasPediatricContent(article: PediatricMetadata): boolean {
  return !!article.peds || (article.pedsSections?.length ?? 0) > 0;
}

/** 列右側的對象標記，與題數或引用段落控制並排 */
export function PediatricBadge({ article }: { article: PediatricMetadata }) {
  if (!hasPediatricContent(article)) return null;
  return (
    <span title="小兒專屬或含小兒段落" className="shrink-0">
      <Badge tone="blue">小兒</Badge>
    </span>
  );
}
