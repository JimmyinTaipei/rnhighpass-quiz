import { Target } from "lucide-react";
import { GoogleLoginButton } from "@/components/ui/GoogleLoginButton";
import { PageHeader } from "@/components/ui/page";
import { Card, EmptyState, LinkButton } from "@/components/ui/primitives";

interface PlanLoginRequiredProps {
  /** 登入完成後要回到的站內路徑 */
  next: string;
  title?: string;
}

/**
 * 未登入的 `/plan`、`/plan/new`（批次 26）：
 * 考試目標會存在帳號，未登入不能建立；這裡只放說明與登入按鈕，不讀、不存任何本機目標
 */
export function PlanLoginRequired({ next, title = "考試目標" }: PlanLoginRequiredProps) {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
      <PageHeader title={title} />
      <Card padding="none">
        <EmptyState
          icon={Target}
          title="登入後設定考試目標"
          action={
            <>
              <LinkButton href="/" variant="gray" size="lg">
                回首頁
              </LinkButton>
              <GoogleLoginButton next={next} tone="primary" />
            </>
          }
        >
          設定國考或學校考試的日期與範圍後，可以看到倒數天數、各科完成進度與章節弱點；目標與作答紀錄會存在你的帳號，換裝置也能接著用。未登入仍可以瀏覽題目、知識頁與試答，只是不會記錄
        </EmptyState>
      </Card>
    </main>
  );
}
