import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, Stethoscope } from "lucide-react";
import { DiseaseListBody } from "@/components/reading/DiseaseSidebar";
import { Card, FOCUS } from "@/components/ui/primitives";
import { getTopDiseaseTags } from "@/lib/data";
import { questionCountText } from "@/lib/question-sets";

export const metadata: Metadata = {
  title: "疾病索引",
  description: "依護理師國考常見疾病標籤瀏覽相關歷年考題與知識重點",
  alternates: { canonical: "/diseases" },
};

/**
 * 疾病索引入口頁（R1-02 / UT-2 #7）：
 * - 手機／窄螢幕直接顯示完整可篩選、可展開的疾病清單，不再強制轉跳到第一個疾病；
 * - 桌機左側已有側欄清單，右側同步提供常見疾病卡片總覽，點擊即可進該疾病的歷年考題頁。
 */
export default async function DiseasesPage() {
  const tags = await getTopDiseaseTags();
  if (tags.length === 0) notFound();

  return (
    <div className="min-w-0">
      <div className="mb-4">
        <h1 className="flex items-center gap-2 text-hero font-bold text-subj-deep">
          <Stethoscope className="shrink-0 text-subj-accent" />
          疾病索引
        </h1>
        <p className="mt-1 text-ui text-ink-muted">
          依國考常見疾病標籤瀏覽相關歷年考題，點選任一疾病即可看題或開始刷題
        </p>
      </div>

      {/* 手機／直式平板／窄螢幕：直接顯示可篩選與可展開全部的疾病清單 */}
      <Card padding="sm" className="lg:@3xl:hidden">
        <DiseaseListBody tags={tags} current="" />
      </Card>

      {/* 桌機／寬螢幕：左側側欄已有完整搜尋與展開清單，右側以常見疾病格呈現 */}
      <section aria-label="常見疾病" className="hidden lg:@3xl:block">
        <p className="mb-3 text-meta text-ink-muted">
          常見疾病（左側可依名稱篩選或展開全部疾病標籤）
        </p>
        <ul className="grid gap-2.5 sm:grid-cols-2">
          {tags.map((item) => (
            <li key={item.tag}>
              <Link
                href={`/diseases/${encodeURIComponent(item.tag)}`}
                className={`flex min-h-(--tap) items-center justify-between gap-3 rounded-card border border-line bg-card px-4 py-3 text-ui transition-colors duration-(--dur-fast) hover:bg-hover ${FOCUS}`}
              >
                <span className="min-w-0 flex-1 truncate font-medium text-ink-strong">
                  {item.tag}
                </span>
                <span
                  className="shrink-0 text-meta tabular-nums text-ink-muted"
                  title={questionCountText("S5", item.questionCount)}
                >
                  {item.questionCount.toLocaleString("zh-TW")} 題
                </span>
                <ChevronRight size={16} aria-hidden className="shrink-0 text-ink-muted" />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
