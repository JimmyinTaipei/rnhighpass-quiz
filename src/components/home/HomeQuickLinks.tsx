import Link from "next/link";
import { AlertCircle, BookOpen, FileText, Library, Table2, type LucideIcon } from "lucide-react";
import { DashCard, DashCardTitle } from "@/components/ui/dash-card";
import { FOCUS } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

interface QuickLink {
  href: string;
  label: string;
  icon: LucideIcon;
}

const LINKS: QuickLink[] = [
  { href: "/subjects", label: "科目", icon: BookOpen },
  { href: "/exams", label: "歷年考題", icon: FileText },
  { href: "/learn", label: "知識庫", icon: Library },
  { href: "/mistakes", label: "錯題本", icon: AlertCircle },
];
// 未登入沒有錯題本，換成比較表
const GUEST_LINKS: QuickLink[] = [...LINKS.slice(0, 3), { href: "/tables", label: "比較表", icon: Table2 }];

/** 快速前往：一列小圖示連結，取代原本散在首頁各處的入口。只在手機顯示（md 以上有左側欄，入口重複，批次 30） */
export function HomeQuickLinks({ isLoggedIn }: { isLoggedIn: boolean }) {
  return (
    <DashCard className="h-full text-left md:hidden">
      <DashCardTitle>快速前往</DashCardTitle>
      <ul className="grid grid-cols-4 gap-2">
        {(isLoggedIn ? LINKS : GUEST_LINKS).map(({ href, label, icon: Icon }) => (
          <li key={href}>
            <Link
              href={href}
              className={cn(
                "flex min-h-(--tap) flex-col items-center justify-center gap-1 rounded-btn px-0 py-2 text-center no-underline transition-colors duration-(--dur-fast) hover:bg-hover",
                FOCUS,
              )}
            >
              <span aria-hidden className="flex size-9 items-center justify-center rounded-btn bg-blue-light text-blue-ink">
                <Icon size={18} />
              </span>
              <span className="text-meta font-medium whitespace-nowrap text-ink-strong">{label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </DashCard>
  );
}
