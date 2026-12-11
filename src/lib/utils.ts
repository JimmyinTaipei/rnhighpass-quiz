import { clsx, type ClassValue } from "clsx"
import { extendTailwindMerge } from "tailwind-merge"

// tailwind-merge 預設不認得自訂 token：text-meta 會被當成文字色，和 text-ink 互相覆蓋而被刪掉。
// 這裡登記 globals.css @theme 裡的字級、圓角、陰影名稱(docs/網站/UI/設計規範.md)
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ["caption", "meta", "ui", "body", "title", "display", "hero"],
      radius: ["card", "btn", "chip"],
      shadow: ["pop"],
    },
  },
})

// shadcn 慣例的 class 合併工具：clsx 處理條件式，twMerge 讓後面的 Tailwind class 覆蓋前面衝突的
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
