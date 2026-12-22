import { estimate, type Usage } from "@/lib/notes/quota";
import { ProgressBar } from "@/components/ui/primitives";

export function Quota({ usage }: { usage: Usage }) {
  const { count } = usage;
  const { percent } = estimate(usage);
  return (
    <div className="space-y-2 text-ui">
      <p>
        已存 {count} 則筆記，用掉 {percent}% 的空間
      </p>
      <ProgressBar
        label="已用筆記空間"
        value={Math.min(percent, 100)}
        max={100}
        className={percent >= 95 ? "[&>div]:bg-incorrect" : percent >= 80 ? "[&>div]:bg-warning" : undefined}
      />
      {percent >= 100 && (
        <p className="text-incorrect-ink">筆記空間已滿：可以看、匯出、刪除，暫時不能新增</p>
      )}
    </div>
  );
}
