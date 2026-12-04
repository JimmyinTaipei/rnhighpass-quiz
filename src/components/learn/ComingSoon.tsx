import { Clock } from "lucide-react";
import { SoonBadge } from "@/components/learn/SoonBadge";
import { Card, EmptyState, LinkButton } from "@/components/ui/primitives";

/** 分類已規劃、還沒有頁面時的說明(取代 404 與空清單) */
export function ComingSoon({ description }: { description?: string | null }) {
  return (
    <Card padding="none">
      <EmptyState
        icon={Clock}
        title="這個分類即將推出"
        action={
          <LinkButton href="/learn" variant="gray">
            回知識庫首頁
          </LinkButton>
        }
      >
        <span className="mb-2 inline-flex">
          <SoonBadge />
        </span>
        {description && <span className="block">{description}</span>}
      </EmptyState>
    </Card>
  );
}
