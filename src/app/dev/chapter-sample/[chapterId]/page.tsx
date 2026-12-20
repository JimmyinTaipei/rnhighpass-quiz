import { notFound, redirect } from "next/navigation";
import { getDevMode } from "@/lib/dev-mode";
import { isMockOnly } from "@/lib/site-mode";

// 保留已分享的管理員書籤，不再維護第二份取材或呈現。
export default async function OldSample(props: PageProps<"/dev/chapter-sample/[chapterId]">) {
  const { chapterId } = await props.params;
  if (isMockOnly() || !["390", "403"].includes(chapterId) ||
      !await getDevMode("read-only").catch(() => false)) notFound();
  redirect("/chapters/" + chapterId);
}
