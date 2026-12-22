import type { Metadata } from "next";
import {
  AlertCircle,
  BarChart3,
  BookOpenText,
  Flag,
  Heart,
  Inbox,
  MessageSquare,
  LineChart,
  Palette,
  Settings,
  ShieldCheck,
  Sparkles,
  Star,
  Target,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { ReplyNotices } from "@/components/comments/ReplyNotices";
import { COMMENTS_PUBLIC } from "@/lib/comments/config";
import { DevToggle } from "@/components/admin/DevToggle";
import { MeScopeRedirect } from "@/components/settings/MeScopeRedirect";
import { GoogleLoginButton } from "@/components/ui/GoogleLoginButton";
import { LogoutButton } from "@/components/ui/LogoutButton";
import { PageHeader } from "@/components/ui/page";
import { Card, ListCard, ListRow, SectionTitle } from "@/components/ui/primitives";
import { isAdmin } from "@/lib/auth";
import { getCurrentUser } from "@/lib/data";
import { getDevMode } from "@/lib/dev-mode";

export const metadata: Metadata = {
  title: "我的",
  description: "管理個人帳號、考試目標、收藏本、作答統計、問題回報與偏好設定",
};

interface Row {
  href: string;
  label: string;
  /** 第二行小字（只有手機版的清單用） */
  meta?: string;
  icon: LucideIcon;
  /** 圖示方塊的底色(iOS 設定 app 的做法：每列一個色塊) */
  tint: string;
}

/**
 * 「我的」：帳號與個人相關的入口，排版仿 iOS 設定 app 的分組清單。
 * 手機上是底部頁籤之一；電腦版側邊欄收合時，底部的人像圖示也連到這裡。
 */
export default async function MePage() {
  const [user, admin, devMode] = await Promise.all([getCurrentUser(), isAdmin(), getDevMode()]);
  const meta = user?.user_metadata as { full_name?: string; name?: string } | undefined;
  const displayName = meta?.full_name ?? meta?.name ?? "已登入";

  const groups: { title: string; rows: Row[] }[] = [
    {
      title: "學習紀錄",
      rows: [
        { href: "/plan", label: "考試目標", icon: Target, tint: "bg-blue-deep" },
        { href: "/favorites", label: "收藏本", icon: Star, tint: "bg-favorite" },
        { href: "/stats", label: "做題統計", icon: BarChart3, tint: "bg-blue-accent" },
        { href: "/mistakes", label: "錯題管理", icon: AlertCircle, tint: "bg-incorrect" },
      ],
    },
    {
      title: "協助",
      rows: [
        { href: "/guide", label: "使用說明", icon: BookOpenText, tint: "bg-blue-deep" },
        { href: "/changelog", label: "更新紀錄", icon: Sparkles, tint: "bg-blue-accent" },
        { href: "/report", label: "問題回報", icon: Flag, tint: "bg-warning" },
        { href: "/privacy", label: "隱私與資料", icon: ShieldCheck, tint: "bg-correct" },
        { href: "/support", label: "贊助我們", icon: Heart, tint: "bg-favorite" },
      ],
    },
  ];
  // 手機（< md）版的順序與說明：學習紀錄（錯題管理在做題統計前面）→ 協助 → 管理 → 帳號卡放最下面（批次 30）
  const mobileGroups: { title: string; rows: Row[] }[] = [
    {
      title: "學習紀錄",
      rows: [
        { href: "/plan", label: "考試目標", meta: "國考或期中期末倒數", icon: Target, tint: "bg-blue-deep" },
        { href: "/favorites", label: "收藏本", meta: "收藏的題目", icon: Star, tint: "bg-favorite" },
        { href: "/mistakes", label: "錯題管理", meta: "重做、標原因", icon: AlertCircle, tint: "bg-incorrect" },
        { href: "/stats", label: "做題統計", meta: "進度、趨勢與弱點", icon: BarChart3, tint: "bg-blue-accent" },
      ],
    },
    groups[1],
  ];
  if (admin) {
    groups.push({
      title: "管理",
      rows: [
        { href: "/admin/analytics", label: "使用統計", icon: LineChart, tint: "bg-blue-deep" },
        { href: "/admin/reports", label: "回報管理", icon: Inbox, tint: "bg-blue-deep" },
        ...(devMode ? [{ href: "/admin/comments", label: "留言管理", icon: MessageSquare, tint: "bg-blue-deep" }] : []),
        // 12-11：UI 對照庫（本機 /dev/ui 的內容）只在 DEV 模式開著時出現，關著時頁面是 404
        ...(devMode ? [{ href: "/admin/ui", label: "UI 對照庫", icon: Palette, tint: "bg-blue-deep" }] : []),
      ],
    });
    mobileGroups.push(groups[2]);
  }

  // 手機（批次 D 42-7）：DEV 開關放在「管理」標題右側，不再獨立一張卡
  const renderMobileGroup = (g: { title: string; rows: Row[] }) =>
    renderGroup(g, g.title === "管理" ? <DevToggle enabled={devMode} /> : undefined);

  const renderGroup = (g: { title: string; rows: Row[] }, titleAction?: React.ReactNode) => (
    <section key={g.title} className="mb-6">
      <SectionTitle className="px-1" action={titleAction}>
        {g.title}
      </SectionTitle>
      <ListCard label={g.title}>
        {g.rows.map((r) => {
          const Icon = r.icon;
          return (
            <ListRow
              key={r.href}
              href={r.href}
              title={r.label}
              meta={r.meta}
              leading={
                <span className={`flex size-7 shrink-0 items-center justify-center rounded-btn text-on-deep ${r.tint}`}>
                  <Icon size={16} aria-hidden />
                </span>
              }
            />
          );
        })}
      </ListCard>
    </section>
  );

  const accountCard = (
    <Card padding="sm" className="mb-6 flex items-center gap-4">
      <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-blue-light text-blue-deep">
        <UserRound size={28} aria-hidden />
      </span>
      {user ? (
        <div className="min-w-0 flex-1">
          <p className="truncate text-title font-semibold text-ink-strong">{displayName}</p>
          <p className="text-meta text-ink-muted">作答紀錄、錯題與收藏會同步到這個帳號</p>
        </div>
      ) : (
        <div className="min-w-0 flex-1">
          <p className="text-title font-semibold text-ink-strong">尚未登入</p>
          <p className="mb-2 text-meta text-ink-muted">登入後可以記錄作答、自動收錄錯題</p>
          <GoogleLoginButton next="/me" />
        </div>
      )}
      {user && <LogoutButton userId={user.id} />}
    </Card>
  );

  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-6">
      <MeScopeRedirect />
      {/* 手機：頂欄已經寫了「我的」，大標題只留給螢幕閱讀器（批次 27a） */}
      <PageHeader title="我的" className="mb-0 md:mb-5 [&_h1]:max-md:sr-only" />

      {user && (COMMENTS_PUBLIC || devMode) && <ReplyNotices key={user.id} owner={user.id} />}

      {/* 手機（< md）：登入卡（未登入才在最上面）→ 學習紀錄 → 協助 → 管理 → 帳號卡。設定在頂欄右上角的「設定」文字按鈕（批次 30） */}
      <div className="md:hidden">
        {!user && accountCard}
        {mobileGroups.map(renderMobileGroup)}
        {user && accountCard}
      </div>

      {/* 平板與電腦（md 以上）：維持原本的排法 */}
      <div className="hidden md:block">
        {accountCard}

        {admin && (
          <Card as="div" padding="none" className="mb-6 px-4 py-3">
            <DevToggle enabled={devMode} />
          </Card>
        )}

        <section className="mb-6">
          <ListCard label="更多＆設定">
            <ListRow
              href="/settings"
              title="更多＆設定"
              meta="外觀、題目範圍與閱讀"
              leading={
                <span className="flex size-7 shrink-0 items-center justify-center rounded-btn bg-blue-deep text-on-deep">
                  <Settings size={16} aria-hidden />
                </span>
              }
            />
          </ListCard>
        </section>

        {groups.map((g) => renderGroup(g))}
      </div>
    </main>
  );
}
