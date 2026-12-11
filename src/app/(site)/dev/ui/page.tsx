import { notFound } from "next/navigation";
import { SelectLibrary } from "@/components/dev/SelectLibrary";
import { UiGallery } from "@/components/dev/UiGallery";
import { SELECT_STYLES } from "@/lib/ui-library";

export const metadata = { title: "UI 對照庫" };

// /dev/ui：UI system 展示頁(docs/網站/UI/設計規範.md)。?style= 保留舊的下拉選單對照；
// ?frame=1 給「淺／深並排」「390px 並排」的 iframe 用；?theme=light|dark 強制該預覽框的外觀模式。
export default async function UILibraryPage({
  searchParams,
}: {
  searchParams: Promise<{ style?: string; frame?: string; theme?: string }>;
}) {
  if (process.env.NODE_ENV !== "development") notFound();
  const params = await searchParams;
  if (params.style) {
    const style = SELECT_STYLES.find((entry) => entry.id === params.style)?.id ?? "outlined";
    return <SelectLibrary key={style} style={style} />;
  }
  const previewTheme = params.theme === "light" || params.theme === "dark" ? params.theme : undefined;
  return <UiGallery frame={params.frame === "1"} previewTheme={previewTheme} />;
}
