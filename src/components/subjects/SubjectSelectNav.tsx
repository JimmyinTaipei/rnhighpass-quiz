"use client";

import { useRouter } from "next/navigation";
import { Select } from "@/components/ui/primitives";

export interface SubjectSelectGroup {
  label: string;
  options: { value: string; label: string; href?: string }[];
}

/**
 * SubjectPicker 下拉版與膠囊共用選項。刷題與趨勢交給 onChange，導覽使用各選項的 href。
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
