import { cache } from "react";
import "server-only";
import approvedListJson from "../../data/chapter-reading/index.json";
import { privateChapters } from "./generated";
import { staticSource } from "../content/static-source";
import { getDevMode } from "../dev-mode";
import { readPublicData } from "../public-data";
import { isMockOnly } from "../site-mode";
import {
  CHAPTER_READING_DEV,
  CHAPTER_READING_DEV_RENDERER_READY,
  CHAPTER_READING_PUBLIC,
  CHAPTER_READING_RENDERER_READY,
} from "./config";
import {
  chapterPreviewHref,
  evaluateChapterReadingAccess,
  evaluatePublicChapterReading,
  resolveChapterReadingRoute,
  type ApprovedChapterEntry,
  type ChapterReadingAccess,
  type ChapterReadingConfig,
  type ChapterReadingPreviewReason,
  type ChapterReadingPublicEvaluation,
  type ChapterReadingPublicReason,
  type ChapterReadingRenderMode,
  type ChapterReadingRouteDecision,
  type ChapterReadingRouteParams,
} from "./policy";

export {
  chapterPreviewHref,
  resolveChapterReadingRoute,
  type ApprovedChapterEntry,
  type ChapterReadingAccess,
  type ChapterReadingConfig,
  type ChapterReadingPreviewReason,
  type ChapterReadingPublicEvaluation,
  type ChapterReadingPublicReason,
  type ChapterReadingRenderMode,
  type ChapterReadingRouteDecision,
  type ChapterReadingRouteParams,
};

const CHAPTER_READING_BASE = "/chapter-reading/";

const DEFAULT_CONFIG: ChapterReadingConfig = {
  publicEnabled: CHAPTER_READING_PUBLIC,
  devEnabled: CHAPTER_READING_DEV,
  rendererReady: CHAPTER_READING_RENDERER_READY,
  devRendererReady: CHAPTER_READING_DEV_RENDERER_READY,
};

/** 每個請求只檢查一次 DEV 管理員身分；沒有 devmode=1 cookie 時 getDevMode() 不會查詢 admins 表 */
const getChapterReadingDevAccess = cache(async (): Promise<boolean> => {
  if (isMockOnly() || !DEFAULT_CONFIG.devEnabled) return false;
  return getDevMode("read-only").catch(() => false);
});

export const readPublicChapterManifest = cache(
  async (chapterId: number, revision: string): Promise<unknown> =>
    readPublicData(CHAPTER_READING_BASE, `${chapterId}/${revision}/manifest.json`),
);

/**
 * 一般公開判定（每個請求依章 id 只算一次）。
 * 只讀靜態章節清單與 content/chapter-reading/approved.json（命中且開關開啟時才讀公開 manifest），
 * 絕不讀 cookie、不呼叫 getDevMode()、不查 admins 表或任何 Supabase／D1 表。
 */
export const getPublicChapterReadingAccess = cache(
  async (chapterId: number): Promise<ChapterReadingPublicEvaluation> => {
    const mockOnly = isMockOnly();
    if (mockOnly) {
      return evaluatePublicChapterReading({
        chapterId,
        chapterExists: false,
        mockOnly: true,
        config: DEFAULT_CONFIG,
        approvedList: approvedListJson,
        readPublicManifest: readPublicChapterManifest,
      });
    }

    const chapterExists =
      Number.isSafeInteger(chapterId) && chapterId > 0
        ? (await staticSource.getChapter(chapterId)) !== null
        : false;

    return evaluatePublicChapterReading({
      chapterId,
      chapterExists,
      mockOnly: false,
      config: DEFAULT_CONFIG,
      approvedList: approvedListJson,
      readPublicManifest: readPublicChapterManifest,
    });
  },
);

/**
 * 伺服器端單一章節閱讀存取判定（每個請求依章 id 只算一次）。
 * 科目卡、章頁、@tree slot 共用此判定；一般使用者沒有 devmode cookie 時不查 admins 表。
 */
export const getChapterReadingAccess = cache(
  async (chapterId: number): Promise<ChapterReadingAccess> => {
    const mockOnly = isMockOnly();
    if (mockOnly) {
      return evaluateChapterReadingAccess({
        chapterId,
        chapterExists: false,
        mockOnly: true,
        config: DEFAULT_CONFIG,
        approvedList: approvedListJson,
        readPublicManifest: readPublicChapterManifest,
        resolveDevAdmin: getChapterReadingDevAccess,
      });
    }

    const chapterExists =
      Number.isSafeInteger(chapterId) && chapterId > 0
        ? (await staticSource.getChapter(chapterId)) !== null
        : false;

    return evaluateChapterReadingAccess({
      chapterId,
      chapterExists,
      mockOnly: false,
      config: DEFAULT_CONFIG,
      approvedList: approvedListJson,
      readPublicManifest: readPublicChapterManifest,
      hasDraft: id => Object.hasOwn(privateChapters, id),
      resolveDevAdmin: getChapterReadingDevAccess,
    });
  },
);

/** 批次取得多章判定（科目總覽 ChapterGrid 用），同請求內共用 getChapterReadingAccess 與 getDevMode 快取 */
export async function getChapterReadingAccessMap(
  chapterIds: number[],
): Promise<Map<number, ChapterReadingAccess>> {
  const uniqueIds = [...new Set(chapterIds)];
  const entries = await Promise.all(
    uniqueIds.map(async (id) => [id, await getChapterReadingAccess(id)] as const),
  );
  return new Map(entries);
}
