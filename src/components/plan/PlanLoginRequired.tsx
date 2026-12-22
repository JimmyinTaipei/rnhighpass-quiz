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
      description="看倒數天數、各科進度與弱點章節。沒登入也能做題，只是不會記錄"
      next={next}
    />
  );
}
