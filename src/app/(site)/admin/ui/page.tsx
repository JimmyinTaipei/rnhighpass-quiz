import { notFound } from "next/navigation";
import { SelectLibrary } from "@/components/dev/SelectLibrary";
import { UiGallery } from "@/components/dev/UiGallery";
import { getDevMode } from "@/lib/dev-mode";
import { SELECT_STYLES } from "@/lib/ui-library";

// 刻意不設 metadata 標題：非 admin 拿到的 404 頁不應透露這裡有管理頁

/**
 * /admin/ui：正式站上的 UI 對照庫（內容同本機 /dev/ui，12-11 使用者要在 DEV 模式下也看得到）。
 * /dev/* 在正式站由 proxy 直接回 404，所以另開這個管理頁；只有管理者且開著 DEV 模式才看得到。
 * 純展示元件，不讀寫資料庫。
 */
export default async function AdminUiPage(props: PageProps<"/admin/ui">) {
  if (!(await getDevMode())) notFound();
  const params = await props.searchParams;
  const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);
  const styleParam = one(params.style);
  if (styleParam) {
    const style = SELECT_STYLES.find((entry) => entry.id === styleParam)?.id ?? "outlined";
    return <SelectLibrary key={style} style={style} />;
  }
  const theme = one(params.theme);
  const previewTheme = theme === "light" || theme === "dark" ? theme : undefined;
  return <UiGallery frame={one(params.frame) === "1"} previewTheme={previewTheme} />;
}
