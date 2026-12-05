import { cache } from "react";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { getDevMode } from "../dev-mode";
import { createDevOverlaySource } from "./content-edits";
import { staticSource } from "./static-source";
import { supabaseSource } from "./supabase-source";
import type { ContentSource } from "./types";

const devOverlaySource = createDevOverlaySource(staticSource);

export type {
  ChapterRef,
  ContentSource,
  DiseaseTagSummary,
  ExamPaper,
  ExamPaperRow,
  KnowledgeCardWithBullets,
  MockQuestion,
  QuestionMeta,
  QuestionRef,
  QuizScope,
  TableChapterCount,
} from "./types";

function configuredContentSource(): "static" | "supabase" {
  const fromProcess = process.env.CONTENT_SOURCE;
  if (fromProcess === "supabase" || fromProcess === "static") return fromProcess;
  try {
    const env = getCloudflareContext().env as Record<string, unknown> | undefined;
    const fromCf = env?.CONTENT_SOURCE;
    if (fromCf === "supabase" || fromCf === "static") return fromCf;
  } catch {
    // 非 Cloudflare 環境忽略
  }
  return "static";
}

async function isDevModeSafe(): Promise<boolean> {
  try {
    return await getDevMode();
  } catch {
    // 獨立腳本或沒有請求上下文時退回 false（走靜態檔）
    return false;
  }
}

/**
 * 依設計決定 D4、D5 選擇內容資料來源（同請求內以 React cache() 去重）：
 * - CONTENT_SOURCE=supabase：整站退回讀 Supabase（D4）
 * - 管理者開著 dev mode：讀靜態檔後疊加該題／該表在 content_edits 未套用的修改（D5 新做法，P2）
 * - 其他（預設，含建置期 force-static 與所有學生請求）：讀 public/content-data/ 靜態檔
 */
export const getContentSource = cache(async (): Promise<ContentSource> => {
  if (configuredContentSource() === "supabase") return supabaseSource;
  if (await isDevModeSafe()) return devOverlaySource;
  return staticSource;
});
