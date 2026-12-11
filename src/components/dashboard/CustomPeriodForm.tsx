import { Button, TextField } from "@/components/ui/primitives";

/**
 * 自訂期間的日期表單（做題統計與站長使用統計共用，批次 D 42-8）。
 * 一般的 GET 表單，不用 JS；超出範圍的日期由各頁的 parse 函式收回。
 */
export function CustomPeriodForm({
  action,
  hidden = {},
  from,
  to,
  min,
  max,
  note,
}: {
  action: string;
  /** 一起送出的固定參數（range=custom、tab、subject…） */
  hidden?: Record<string, string>;
  /** YYYY-MM-DD */
  from: string;
  to: string;
  min: string;
  max: string;
  note?: React.ReactNode;
}) {
  return (
    <form action={action} method="get" className="flex flex-wrap items-end gap-3 rounded-card bg-inset p-3">
      {Object.entries(hidden).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <TextField type="date" name="from" label="從" defaultValue={from} min={min} max={max} className="w-44" />
      <TextField type="date" name="to" label="到" defaultValue={to} min={min} max={max} className="w-44" />
      <Button type="submit" variant="primary">
        套用
      </Button>
      {note && <p className="w-full text-meta text-ink-muted">{note}</p>}
    </form>
  );
}
