// Server 端讀取 public/quiz-index.json（不把 216 KB 靜態索引打包進 Worker bundle）。
// Cloudflare Workers 上用 ASSETS binding 讀，本機 next dev 改讀磁碟（沿用 src/lib/knowledge/data-files.ts 做法）。
// S1 合併 src/lib/public-data.ts（readPublicData）進 main 後可直接替換成共用函式。

import { cache } from "react";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { QuizIndex } from "./quiz-index";

const QUIZ_INDEX_PATH = "/quiz-index.json";

async function readFromAssets(): Promise<QuizIndex | null> {
  let assets: ReturnType<typeof getCloudflareContext>["env"]["ASSETS"];
  try {
    assets = getCloudflareContext().env.ASSETS;
  } catch {
    return null; // 非 Cloudflare 執行環境（本機 next dev / Node 測試）
  }
  if (!assets) return null;
  const res = await assets.fetch(new Request(`https://assets.local${QUIZ_INDEX_PATH}`));
  if (!res.ok) return null;
  return (await res.json()) as QuizIndex;
}

async function readFromDisk(): Promise<QuizIndex | null> {
  try {
    const { readFile } = await import("node:fs/promises");
    const { join } = await import("node:path");
    // 執行期才組路徑，避免 Next 建置時把 public/quiz-index.json 靜態追蹤進伺服器輸出
    const file = join(process.cwd(), "public", "quiz-index.json");
    return JSON.parse(await readFile(file, "utf8")) as QuizIndex;
  } catch {
    return null;
  }
}

/** 同一請求內快取一次讀取 public/quiz-index.json（找不到回 null） */
export const getServerQuizIndex = cache(async (): Promise<QuizIndex | null> => {
  return (await readFromAssets()) ?? (await readFromDisk());
});
