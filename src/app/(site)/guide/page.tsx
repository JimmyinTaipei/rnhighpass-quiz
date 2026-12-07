import type { Metadata } from "next";
import { Smartphone } from "lucide-react";
import { PageHeader } from "@/components/ui/page";
import { ListCard, ListRow, SectionTitle } from "@/components/ui/primitives";

export const dynamic = "force-static";

export const metadata: Metadata = {
  title: "使用說明",
  description: "多保命護理測驗的操作教學與裝置設定說明",
  alternates: { canonical: "/guide" },
};

const GUIDES = [
  {
    href: "/guide/home-screen",
    title: "把網站加入主畫面",
    meta: "iPhone、iPad 與 Android 步驟教學，全螢幕開啟且不易遺失本機資料",
    icon: Smartphone,
  },
];

export default function GuideIndexPage() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
      <PageHeader
        title="使用說明"
        description="常見操作與裝置設定教學"
        className="mb-6"
      />

      <section>
        <SectionTitle className="px-1">裝置與環境</SectionTitle>
        <ListCard label="使用說明列表">
          {GUIDES.map((g) => {
            const Icon = g.icon;
            return (
              <ListRow
                key={g.href}
                href={g.href}
                title={g.title}
                meta={g.meta}
                leading={
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-btn bg-blue-light text-blue-ink">
                    <Icon size={18} aria-hidden />
                  </span>
                }
              />
            );
          })}
        </ListCard>
      </section>
    </main>
  );
}
