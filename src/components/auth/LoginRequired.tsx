import type { LucideIcon } from "lucide-react";
import { GoogleLoginButton } from "@/components/ui/GoogleLoginButton";
import { PageHeader } from "@/components/ui/page";
import { Card, EmptyState, LinkButton } from "@/components/ui/primitives";
import { CurrentPageLogin } from "./CurrentPageLogin";

const prompts = {
  測驗: ["登入後開始測驗", "登入後會記錄作答進度與錯題。也可以先回到公開題卡試答、看詳解"],
  刷題: ["登入後開始刷題", "登入後可以設定出題範圍、記錄作答進度與複習錯題"],
  收藏本: ["登入後查看收藏本", "收藏的題目、知識頁與表格會存在你的帳號，換裝置也能接著看"],
  做題統計: ["登入後查看做題統計", "統計會依你的作答紀錄顯示各章正確率與弱點"],
};

export function LoginRequired({ title = "測驗" }: { title?: keyof typeof prompts }) {
  const [heading, description] = prompts[title];
  return <LoginRequiredPage title={title} heading={heading} description={description} />;
}

export function LoginRequiredPage({ title, heading, description, icon, next }: {
  title: string;
  heading: string;
  description: string;
  icon?: LucideIcon;
  next?: string;
}) {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
      <PageHeader title={title} />
      <Card padding="none">
        <EmptyState icon={icon} title={heading} action={
          <>
            <LinkButton href="/" variant="gray" size="lg">回首頁</LinkButton>
            {next ? <GoogleLoginButton next={next} /> : <CurrentPageLogin />}
          </>
        }>
          {description}
        </EmptyState>
      </Card>
    </main>
  );
}
