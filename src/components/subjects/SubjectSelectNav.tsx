"use client";

import { useRouter } from "next/navigation";
import { Select } from "@/components/ui/primitives";

export interface SubjectSelectGroup {
  label: string;
  options: { value: string; label: string; href?: string }[];
}

/**
 * 科目下拉選單（單選、選項多 → 下拉，批次 B 共通原則 1）。選了就用網址切換，和 SubjectPicker 的膠囊同一套連結。
 * 由 SubjectPicker 的 asSelect 使用；分組標題用 optgroup。
 */
export function SubjectSelectNav({
  groups,
  value,
  label = "科目",
  className,
  onChange,
}: {
  groups: SubjectSelectGroup[];
  value: string | null;
  label?: string;
  onChange?: (id: string) => void;
  className?: string;
}) {
  const router = useRouter();
  const hrefOf = new Map(groups.flatMap((g) => g.options.map((o) => [o.value, o.href] as const)));
  return (
    <Select
      label={label}
      hideLabel
      value={value ?? ""}
      className={className}
      onChange={(e) => {
        if (onChange) return onChange(e.target.value);
        const href = hrefOf.get(e.target.value);
        if (href) router.push(href, { scroll: false });
      }}
    >
      {value === null && (
        <option value="" disabled>
          選擇科目
        </option>
      )}
      {groups.map((g) => (
        <optgroup key={g.label} label={g.label}>
          {g.options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </optgroup>
      ))}
    </Select>
  );
}
