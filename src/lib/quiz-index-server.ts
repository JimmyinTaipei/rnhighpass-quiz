// Server 端讀取 public/quiz-index.json（不把 216 KB 靜態索引打包進 Worker bundle）。
// 共用 src/lib/public-data.ts：Cloudflare Workers 走 ASSETS binding，本機 next dev 讀磁碟。

import { cache } from "react";
import { readPublicData } from "./public-data";
import type { QuizIndex } from "./quiz-index";

/** 同一請求內快取一次讀取 public/quiz-index.json（找不到回 null） */
export const getServerQuizIndex = cache(async (): Promise<QuizIndex | null> => {
  return readPublicData<QuizIndex>("/", "quiz-index.json");
});
