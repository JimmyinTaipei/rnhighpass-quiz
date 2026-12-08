"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, Library } from "lucide-react";
import { SoonBadge } from "@/components/learn/SoonBadge";
import { BackButton } from "@/components/shell/TitleBack";
import { FOCUS } from "@/components/ui/primitives";
import type { LearnNavGroup } from "@/lib/knowledge/nav";
import { cn } from "@/lib/utils";

const under = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`);

function Group({ group, pathname }: { group: LearnNavGroup; pathname: string }) {
  return (
    <div className="mb-3">
      <p className="px-2 py-1 text-meta font-semibold tracking-wide text-ink-muted">{group.label}</p>
      <ul>
        {group.entries.map((e) => {
          const active = under(pathname, e.href);
          return (
            <li key={e.href}>
              <Link
                href={e.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-2 rounded-btn px-2 py-1.5 text-ui transition-colors duration-(--dur-fast) motion-reduce:transition-none",
                  FOCUS,
                  active
                    ? "bg-blue-light font-semibold text-blue-ink"
                    : e.soon
                      ? "text-ink-muted hover:bg-hover"
                      : "text-ink hover:bg-hover",
                )}
              >
                <span className="min-w-0 flex-1 truncate">{e.name}</span>
                {e.soon ? (
                  <SoonBadge />
                ) : (
                  e.pages > 0 && <span className="shrink-0 text-meta font-normal text-ink-muted tabular-nums">{e.pages} 篇</span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/**
 * 知識庫的分類側欄,四組依序為:系統 / 跨系統 / 速查 / 護理專業(資料來自 learnNavGroups)。
 * 手機上收成一個可展開的區塊,避免把內容推到很下面。
 */
export function LearnSidebar({ groups }: { groups: LearnNavGroup[] }) {
  const pathname = usePathname();
  const currentName = groups.flatMap((g) => g.entries).find((e) => under(pathname, e.href))?.name;

  const header = (
    <Link
      href="/learn"
      aria-current={pathname === "/learn" ? "page" : undefined}
      className={cn(
        "mb-2 flex items-center gap-1.5 rounded-btn px-2 py-1.5 text-ui font-semibold text-blue-deep",
        FOCUS,
        pathname !== "/learn" && "hover:bg-hover",
      )}
    >
      <Library size={16} className="text-blue-accent" aria-hidden /> 知識庫
    </Link>
  );

  const list = groups.map((g) => <Group key={g.label} group={g} pathname={pathname} />);

  return (
    <>
      <details className="group rounded-card border border-line bg-card p-2 lg:hidden">
        <summary
          className={cn(
            "flex min-h-(--tap) cursor-pointer list-none items-center justify-between rounded-btn px-2 py-1 text-ui font-semibold text-blue-deep [&::-webkit-details-marker]:hidden",
            FOCUS,
          )}
        >
          瀏覽分類{currentName && `:${currentName}`}
          <ChevronDown size={16} aria-hidden className="transition-transform duration-(--dur-fast) group-open:rotate-180" />
        </summary>
        <div className="mt-2">
          {header}
          {list}
        </div>
      </details>

      <aside className="hidden lg:block xl:col-start-1 xl:w-[240px] xl:justify-self-end">
        <div className="sticky top-[calc(var(--desk-bar)+1rem)] flex max-h-[calc(100dvh-2rem-var(--desk-bar))] flex-col">
          <BackButton show="block" className="mb-2" />
          <nav aria-label="知識庫分類" className="min-h-0 flex-1 overflow-y-auto pb-10 pr-1">
            {header}
            {list}
          </nav>
        </div>
      </aside>
    </>
  );
}
