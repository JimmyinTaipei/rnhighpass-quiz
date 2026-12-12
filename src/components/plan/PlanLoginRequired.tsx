import { Target } from "lucide-react";
import { LoginRequiredPage } from "@/components/auth/LoginRequired";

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
    <LoginRequiredPage
      title={title}
      icon={Target}
      heading="登入後設定考試目標"
      description="設定國考或學校考試的日期與範圍後，可以看到倒數天數、各科完成進度與章節弱點；目標與作答紀錄會存在你的帳號，換裝置也能接著用。未登入仍可以瀏覽題目、知識頁與試答，只是不會記錄"
      next={next}
    />
  );
}
