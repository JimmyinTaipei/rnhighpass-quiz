import { SearchX } from "lucide-react";
import { EmptyState, LinkButton } from "@/components/ui/primitives";

// 主站頁面裡呼叫 notFound()(例如不存在的章節、知識頁)時顯示，保留側邊欄與頁籤
export default function SiteNotFound() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-4 py-16">
      <EmptyState
        icon={SearchX}
        title="找不到這個頁面"
        action={
          <>
            <LinkButton href="/subjects" variant="primary">
              回科目
            </LinkButton>
            <LinkButton href="/search" variant="gray">
              搜尋
            </LinkButton>
          </>
        }
      >
        這個章節或知識頁可能不存在，或已經改名。可以從科目重新找，或直接搜尋
      </EmptyState>
    </main>
  );
}
