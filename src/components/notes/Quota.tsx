import { estimate, type Usage } from "@/lib/notes/quota";
import { ProgressBar } from "@/components/ui/primitives";

export function Quota({ usage, questions }: { usage: Usage; questions?: number }) {
  const { count } = usage;
  const { percent, remaining } = estimate(usage, questions);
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
      {percent >= 100 ? (
        <p className="text-incorrect-ink">筆記空間已滿：可以看、匯出、刪除，暫時不能新增</p>
      ) : (
        <p className="text-ink-muted">
          {questions !== undefined ? (
            <>
              照你目前每題的筆記長度，大約還能幫 <strong className="whitespace-nowrap text-ink">{remaining} 題</strong> 寫筆記
            </>
          ) : (
            <>
              {count >= 10 ? "照你目前每則平均的長度，大約還能再存" : "短筆記大約還能存"}{" "}
              <strong className="whitespace-nowrap text-ink">{remaining} 則</strong>
            </>
          )}
        </p>
      )}
    </div>
  );
}
