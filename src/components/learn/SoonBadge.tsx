import { Badge } from "@/components/ui/primitives";

/** 「即將推出」小標示:分類已規劃、還沒有頁面 */
export function SoonBadge() {
  return (
    <Badge tone="outline" className="shrink-0 font-normal">
      即將推出
    </Badge>
  );
}
