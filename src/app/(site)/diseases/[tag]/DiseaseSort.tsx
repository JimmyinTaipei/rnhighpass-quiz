"use client";

import { useRouter } from "next/navigation";
import { Select } from "@/components/ui/primitives";

export function DiseaseSort({ newest, oldestHref, newestHref }: {
  newest: boolean;
  oldestHref: string;
  newestHref: string;
}) {
  const router = useRouter();
  return (
    <Select
      label="題目排序"
      hideLabel
      value={newest ? "new" : "old"}
      onChange={(event) => router.replace(event.target.value === "new" ? newestHref : oldestHref, { scroll: false })}
      className="shrink-0 max-sm:[&_select]:pl-2 max-sm:[&_select]:pr-7 max-sm:[&_svg]:right-2"
      options={[
        { value: "old", label: "舊到新" },
        { value: "new", label: "新到舊" },
      ]}
    />
  );
}
