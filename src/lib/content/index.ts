import { cache } from "react";
import { getDevMode } from "../dev-mode";
import { createDevOverlaySource } from "./content-edits";
import { staticSource } from "./static-source";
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
  PaperBrowseQuestion,
  QuestionMeta,
  QuestionRef,
  QuizScope,
  TableChapterCount,
} from "./types";

async function isDevModeSafe(): Promise<boolean> {
  try {
    return await getDevMode();
  } catch {
    // 獨立腳本或沒有請求上下文時退回 false（走靜態檔）
    return false;
  }
}

/**
 * 選擇內容資料來源（同請求內以 React cache() 去重，S1 P3 起移除 CONTENT_SOURCE 與 supabase-source）：
 * - 管理者開著 dev mode：讀靜態檔後疊加該題／該表在 content_edits 未套用的修改（D5，P2）
 * - 其他（建置期 force-static 與所有學生請求）：讀 public/content-data/ 靜態檔
 */
export const getContentSource = cache(async (): Promise<ContentSource> => {
  if (await isDevModeSafe()) return devOverlaySource;
  return staticSource;
});
