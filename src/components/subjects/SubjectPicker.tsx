import { useId } from "react";
import Link from "next/link";
import { FOCUS } from "@/components/ui/primitives";
import { groupSubjects } from "@/lib/subject-groups";
import { UNCATEGORIZED } from "@/lib/notebook";
import type { Subject } from "@/lib/types";
import { cn } from "@/lib/utils";
import { SubjectSelectNav } from "@/components/subjects/SubjectSelectNav";

type SubjectPickerProps = (
  | { hrefFor: (id: string) => string; onChange?: never }
  | { hrefFor?: never; onChange: (id: string) => void }
) & {
  subjects: Subject[];
  /** 每科的數字(錯題數、作答數…)；沒有的科目視為 0 並淡化 */
  counts: Map<string, number>;
  selected: string | null;
  chapterCounts?: Map<string, number>;
  unit?: string;
  /** 膠囊（全圓角）；預設是小方塊。比較表用，和全站搜尋的科目篩選同形 */
  pill?: boolean;
  /** 改成下拉選單（單選、科目多時用；批次 B 35-10 比較表頁）。選項後面帶數字 */
  asSelect?: boolean;
  /** 手機用分組下拉，sm 起用分組膠囊。 */
  responsive?: boolean;
  className?: string;
};

/**
 * 分組選科。伺服器頁面傳 hrefFor，客戶端本地單選傳 onChange。
 * 同名 radio 跨五組提供單一 Tab 停靠點與原生方向鍵操作。
 */
export function SubjectPicker({ subjects, counts, selected, hrefFor, onChange, chapterCounts, unit = "題", pill = false, asSelect = false, responsive = false, className }: SubjectPickerProps) {
  const radioName = useId();
  const display = (id: string) => {
    const prefix = chapterCounts ? `${chapterCounts.get(id) ?? 0} 章・` : "";
    return `${prefix}${counts.get(id) ?? 0} ${unit}`;
  };
  const groups = groupSubjects(subjects);
  const uncategorized = counts.get(UNCATEGORIZED) ?? 0;

  let select;
  if (asSelect || responsive) {
    const opt = (id: string, name: string) => ({ value: id, label: `${name}（${display(id)}）`, href: hrefFor?.(id) });
    select = (
      <SubjectSelectNav
        value={selected}
        onChange={onChange}
        className={cn(className, responsive && "sm:hidden")}
        groups={[
          ...groups.map((g) => ({ label: g.label, options: g.subjects.map((s) => opt(s.id, s.name)) })),
          ...(uncategorized > 0 ? [{ label: "其他", options: [opt(UNCATEGORIZED, "未分類")] }] : []),
        ]}
      />
    );
  }

  if (asSelect && !responsive) return select;

  const chip = (id: string, name: string, group?: string) => {
    const count = counts.get(id) ?? 0;
    const active = selected === id;
    const styles = cn(
      "flex items-center gap-1.5 border text-ui transition-colors duration-(--dur-fast)",
      pill || responsive ? "min-h-(--tap) rounded-full px-3.5 py-1" : "rounded-btn px-2.5 py-1.5",
      FOCUS,
      active
        ? "border-subj-accent bg-subj-light font-bold text-subj-ink"
        : count === 0
          ? "border-line bg-card text-ink-muted opacity-60 hover:opacity-100"
          : "border-line bg-card text-ink hover:bg-hover",
    );
    const body = (
      <>
        <span>{name}</span>
        <span className={cn("text-meta tabular-nums", active ? "text-subj-ink" : "text-ink-muted")}>
          {display(id)}
        </span>
      </>
    );
    if (onChange) {
      return (
        <label key={id} data-group={group} className={cn(styles, "cursor-pointer has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-blue-deep")}>
          <input type="radio" name={radioName} value={id} checked={active} onChange={() => onChange(id)} className="sr-only" />
          {body}
        </label>
      );
    }
    return (
      <Link key={id} href={hrefFor(id)} prefetch={responsive ? false : undefined} scroll={false}
        data-group={group} aria-current={active ? "page" : undefined} className={styles}>
        {body}
      </Link>
    );
  };

  const Group = onChange ? "div" : "nav";
  return (
    <>
      {select}
      <Group role={onChange ? "radiogroup" : undefined} aria-label="選擇科目" className={cn("flex-col gap-2", responsive ? "hidden sm:flex" : "flex")}>
        {groups.map((g) => (
          <div key={g.id} className="flex flex-wrap items-center gap-1.5">
            <span className="w-18 shrink-0 text-meta text-ink-muted">{g.label}</span>
            {g.subjects.map((s) => chip(s.id, s.name, g.id))}
          </div>
        ))}
        {uncategorized > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="w-18 shrink-0 text-meta text-ink-muted">其他</span>
            {chip(UNCATEGORIZED, "未分類")}
          </div>
        )}
      </Group>
    </>
  );
}
