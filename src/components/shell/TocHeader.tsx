import Link from "next/link";
import { ChevronsDownUp, ChevronsUpDown, Search } from "lucide-react";
import { FOCUS, IconButton } from "@/components/ui/primitives";

export function TocHeader({ href, label, preview, onExpand, children }: {
  href: string;
  label: string;
  preview?: boolean;
  onExpand?: (open: boolean) => void;
  children: React.ReactNode;
}) {
  const Anchor = preview ? "a" : Link;
  return (
    <div className="reader-toc-header flex flex-wrap items-start gap-1">
      <Anchor href={href} title={label} aria-label={label}
        className={`flex size-(--tap) shrink-0 items-center justify-center rounded-btn text-ink hover:bg-hover ${FOCUS}`}>
        <Search size={18} aria-hidden />
      </Anchor>
      <div className="min-w-0 flex-1 basis-32">{children}</div>
      {onExpand && (
        <div className="ml-auto flex shrink-0">
          <IconButton label="全部展開" onClick={() => onExpand(true)}><ChevronsUpDown size={18} /></IconButton>
          <IconButton label="全部收合" onClick={() => onExpand(false)}><ChevronsDownUp size={18} /></IconButton>
        </div>
      )}
    </div>
  );
}
