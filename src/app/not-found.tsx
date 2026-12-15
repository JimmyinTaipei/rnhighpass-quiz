import { Search } from "lucide-react";
import { LinkButton } from "@/components/ui/primitives";
import { isMockOnly } from "@/lib/site-mode";

// 網址對不到任何頁面時(主站與模擬考站共用；模擬考站沒有搜尋頁，只給回首頁)
export default function NotFound() {
  const showSearch = !isMockOnly();

  return (
    <div data-ui={showSearch ? "apple" : undefined} className="flex flex-1 bg-page text-ink">
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-3 px-4 py-16 text-center">
      <p className="text-5xl font-bold text-muted">404</p>
      <h1 className="text-xl font-bold text-strong">找不到這個頁面</h1>
      <p className="text-sm text-muted">網址可能打錯了，或這一頁已經移除。</p>
      <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
        {showSearch && (
          <LinkButton href="/search" variant="gray" size="lg" icon={Search}>
            搜尋
          </LinkButton>
        )}
        <LinkButton href="/" variant="primary" size="lg">
          回首頁
        </LinkButton>
      </div>
    </main>
    </div>
  );
}
