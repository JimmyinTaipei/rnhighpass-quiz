import type { LucideIcon } from "lucide-react";
import { GoogleLoginButton } from "@/components/ui/GoogleLoginButton";
import { PageHeader } from "@/components/ui/page";
import { Card, EmptyState, LinkButton } from "@/components/ui/primitives";
import { getCurrentUserStatus } from "@/lib/data";
import { AuthUnavailable } from "./AuthUnavailable";
import { CurrentPageLogin } from "./CurrentPageLogin";

const prompts: Record<"測驗" | "刷題" | "收藏本" | "做題統計", [heading: string, description?: string]> = {
  測驗: ["登入後開始測驗", "不登入也可以先看題目與詳解"],
  刷題: ["登入後開始刷題"],
  收藏本: ["登入後查看收藏本", "換裝置也看得到你的收藏"],
  做題統計: ["登入後查看做題統計"],
};

export function LoginRequired({ title = "測驗" }: { title?: keyof typeof prompts }) {
  const [heading, description] = prompts[title];
  return <LoginRequiredPage title={title} heading={heading} description={description} />;
}

/** 沿用頁面剛查過的登入結果（同一個請求只查一次），登入服務失敗時不顯示登入按鈕 */
export async function LoginRequiredPage({ title, heading, description, icon, next }: {
  title: string;
  heading: string;
  description?: string;
  icon?: LucideIcon;
  next?: string;
}) {
  const unavailable = (await getCurrentUserStatus()).status === "unavailable";
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
      <PageHeader title={title} />
      <Card padding="none">
        {unavailable ? <AuthUnavailable /> : <EmptyState icon={icon} title={heading} action={
          <>
            <LinkButton href="/" variant="gray" size="lg">回首頁</LinkButton>
            {next ? <GoogleLoginButton next={next} /> : <CurrentPageLogin />}
          </>
        }>
          {description}
        </EmptyState>}
      </Card>
    </main>
  );
}
