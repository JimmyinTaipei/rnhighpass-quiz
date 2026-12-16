import { notFound } from "next/navigation";
import { PageHeader } from "@/components/ui/page";
import { ListCard, ListRow } from "@/components/ui/primitives";
import { canModerate } from "@/lib/comments/access";
import { pendingCount } from "@/lib/comments/repo";
import { notesDb } from "@/lib/notes/db";

export default async function AdminPage() {
  if (!(await canModerate())) notFound();
  let pending: number | null = null;
  try {
    pending = await pendingCount(notesDb());
  } catch {
    // D1 暫時無法連線時仍保留其他管理入口。
  }
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8">
      <PageHeader title="管理首頁" meta={pending === null ? "讀不到待審數，請稍後重新整理" : `留言待審 ${pending} 則`} />
      <ListCard label="管理工具">
        <ListRow href="/admin/comments" title="留言管理" trailing={pending !== null && `待審 ${pending} 則`} />
        <ListRow href="/admin/reports" title="回報管理" />
        <ListRow href="/admin/analytics" title="使用統計" />
        <ListRow href="/admin/ui" title="UI 對照庫" />
      </ListCard>
    </main>
  );
}
