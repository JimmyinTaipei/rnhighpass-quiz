export const PREVIEW_CACHE = "private, no-store";
// 章節閱讀存取判定的純邏輯層（無 Next.js／React 依賴，便於可重跑測試腳本直接驗證）。
// 規格依據：docs/specs/chapter-reading-foundation.md 第三節、第五節、第六節 F2。

export interface ChapterReadingConfig {
  publicEnabled: boolean;
  devEnabled: boolean;
  rendererReady: boolean;
  devRendererReady?: boolean;
}

export interface ApprovedChapterEntry {
  version: number;
  revision: string;
  sourceDigest?: string;
}

export type ChapterReadingPublicReason =
  | "mock_only"
  | "chapter_not_found"
  | "public_disabled"
  | "not_approved"
  | "artifact_invalid"
  | "renderer_not_ready"
  | "public_open";

export type ChapterReadingPreviewReason =
  | "mock_only"
  | "chapter_not_found"
  | "dev_disabled"
  | "not_dev_admin"
  | "no_preview_artifact"
  | "preview_ready";

export interface ChapterReadingPublicEvaluation {
  mockOnly: boolean;
  chapterExists: boolean;
  publicAvailable: boolean;
  publicArtifactValid: boolean;
  publicReason: ChapterReadingPublicReason;
  approvedEntry: ApprovedChapterEntry | null;
}

export interface ChapterReadingAccess extends ChapterReadingPublicEvaluation {
  chapterId: number;
  /** 管理者在 DEV 模式是否可看到「預看本章」入口（模擬考站與不存在的章一律為 false） */
  canShowPreviewEntry: boolean;
  /** 是否已有打包好的私有預覽稿可渲染 */
  hasPreviewArtifact: boolean;
  previewReason: ChapterReadingPreviewReason;
}

export type ChapterReadingRenderMode =
  | "legacy"
  | "public_reading"
  | "dev_preview_empty"
  | "dev_preview_ready";

export interface ChapterReadingRouteParams {
  view?: string | string[];
  legacy?: string | string[];
  reveal?: string | string[];
  previewReading?: string | string[];
}

export interface ChapterReadingRouteDecision {
  mode: ChapterReadingRenderMode;
  previewRequested: boolean;
  isPreviewActive: boolean;
  /** DATA-2：預覽模式一律停用續讀、作答、收藏、筆記、留言與 AI 寫入 */
  disablePersonalWrites: boolean;
  /** 預覽模式專用私有快取標頭 */
  cacheControl: "private, no-store" | null;
}

export interface EvaluatePublicChapterReadingOptions {
  chapterId: number;
  chapterExists: boolean;
  mockOnly: boolean;
  config: ChapterReadingConfig;
  approvedList: unknown;
  /** 僅在非模擬考站、章存在、總開關開且清單命中時才會呼叫 */
  readPublicManifest: (chapterId: number, revision: string) => Promise<unknown>;
}

export interface EvaluateChapterReadingOptions extends EvaluatePublicChapterReadingOptions {
  /** 僅在非模擬考站、章存在且 devEnabled 為真時才會呼叫（對應 getDevMode） */
  resolveDevAdmin: () => Promise<boolean>;
  hasDraft?: (id: number) => boolean;
}

const REVISION_RE = /^[\w.-]+$/;
const DOTS_ONLY_RE = /^\.+$/;
const UNSAFE_TEXT_RE = /[<>\r\n]/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isPositiveInt(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}

function isValidRevision(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.trim().length > 0 &&
    !UNSAFE_TEXT_RE.test(value) &&
    REVISION_RE.test(value) &&
    !DOTS_ONLY_RE.test(value)
  );
}

function isValidDigest(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0 && !UNSAFE_TEXT_RE.test(value);
}

function firstParam(value: string | string[] | undefined): string | undefined {
  return typeof value === "string" ? value : Array.isArray(value) ? value[0] : undefined;
}

/** 檢驗靜態清單 approved.json 中指定章的放行條目，不合法一律回傳 null（fail-closed） */
export function parseApprovedEntry(
  approvedList: unknown,
  chapterId: number,
): ApprovedChapterEntry | null {
  if (!isPositiveInt(chapterId)) return null;
  if (!isRecord(approvedList) || approvedList.schemaVersion !== 1 || !isRecord(approvedList.chapters)) {
    return null;
  }
  const key = String(chapterId);
  if (!Object.prototype.hasOwnProperty.call(approvedList.chapters, key)) return null;

  const raw = approvedList.chapters[key];
  if (!isRecord(raw)) return null;
  if (!isPositiveInt(raw.version) || !isValidRevision(raw.revision)) return null;
  if (raw.sourceDigest !== undefined && !isValidDigest(raw.sourceDigest)) return null;

  return {
    version: raw.version,
    revision: raw.revision,
    ...(raw.sourceDigest !== undefined ? { sourceDigest: raw.sourceDigest } : {}),
  };
}

/** 核對 public/chapter-reading/<id>/<revision>/manifest.json 是否與放行清單完全一致 */
export function isValidPublicManifest(
  manifest: unknown,
  chapterId: number,
  entry: ApprovedChapterEntry,
): boolean {
  if (!isRecord(manifest)) return false;
  if (manifest.chapterId !== chapterId) return false;
  if (manifest.status !== "approved") return false;
  if (manifest.version !== entry.version) return false;
  if (manifest.revision !== entry.revision) return false;
  if (entry.sourceDigest !== undefined) {
    if (manifest.sourceDigest !== entry.sourceDigest) return false;
  } else if (manifest.sourceDigest !== undefined && !isValidDigest(manifest.sourceDigest)) {
    return false;
  }
  return true;
}

/** 一般公開判定：只看總開關、靜態放行清單與公開產物，不碰 cookie 或 admins 表 */
export async function evaluatePublicChapterReading(
  options: EvaluatePublicChapterReadingOptions,
): Promise<ChapterReadingPublicEvaluation> {
  if (options.mockOnly) {
    return {
      mockOnly: true,
      chapterExists: false,
      publicAvailable: false,
      publicArtifactValid: false,
      publicReason: "mock_only",
      approvedEntry: null,
    };
  }

  if (!isPositiveInt(options.chapterId) || !options.chapterExists) {
    return {
      mockOnly: false,
      chapterExists: false,
      publicAvailable: false,
      publicArtifactValid: false,
      publicReason: "chapter_not_found",
      approvedEntry: null,
    };
  }

  if (!options.config.publicEnabled) {
    return {
      mockOnly: false,
      chapterExists: true,
      publicAvailable: false,
      publicArtifactValid: false,
      publicReason: "public_disabled",
      approvedEntry: null,
    };
  }

  const entry = parseApprovedEntry(options.approvedList, options.chapterId);
  if (!entry) {
    return {
      mockOnly: false,
      chapterExists: true,
      publicAvailable: false,
      publicArtifactValid: false,
      publicReason: "not_approved",
      approvedEntry: null,
    };
  }

  let manifest: unknown = null;
  try {
    manifest = await options.readPublicManifest(options.chapterId, entry.revision);
  } catch {
    manifest = null;
  }

  if (!isValidPublicManifest(manifest, options.chapterId, entry)) {
    return {
      mockOnly: false,
      chapterExists: true,
      publicAvailable: false,
      publicArtifactValid: false,
      publicReason: "artifact_invalid",
      approvedEntry: entry,
    };
  }

  if (!options.config.rendererReady) {
    return {
      mockOnly: false,
      chapterExists: true,
      publicAvailable: false,
      publicArtifactValid: true,
      publicReason: "renderer_not_ready",
      approvedEntry: entry,
    };
  }

  return {
    mockOnly: false,
    chapterExists: true,
    publicAvailable: true,
    publicArtifactValid: true,
    publicReason: "public_open",
    approvedEntry: entry,
  };
}

/**
 * 伺服器端單一存取判定（純函式核心）。
 * 狀態表依 docs/specs/chapter-reading-foundation.md 第三節：
 * 1. 模擬考站與不存在的章一律擋下，DEV 不越過，亦不查 admins 表。
 * 2. 公開須總開關、清單、產物、版本、revision（及摘要）與 renderer 全符。
 * 3. DEV 預看須 DEV 開關允許且通過 getDevMode（devmode=1＋isAdmin）。
 */
export async function evaluateChapterReadingAccess(
  options: EvaluateChapterReadingOptions,
): Promise<ChapterReadingAccess> {
  if (options.mockOnly) {
    return {
      chapterId: options.chapterId,
      mockOnly: true,
      chapterExists: false,
      publicAvailable: false,
      publicArtifactValid: false,
      publicReason: "mock_only",
      approvedEntry: null,
      canShowPreviewEntry: false,
      hasPreviewArtifact: false,
      previewReason: "mock_only",
    };
  }

  if (!isPositiveInt(options.chapterId) || !options.chapterExists) {
    return {
      chapterId: options.chapterId,
      mockOnly: false,
      chapterExists: false,
      publicAvailable: false,
      publicArtifactValid: false,
      publicReason: "chapter_not_found",
      approvedEntry: null,
      canShowPreviewEntry: false,
      hasPreviewArtifact: false,
      previewReason: "chapter_not_found",
    };
  }

  const publicEval = await evaluatePublicChapterReading(options);

  if (!options.config.devEnabled) {
    return {
      chapterId: options.chapterId,
      ...publicEval,
      canShowPreviewEntry: false,
      hasPreviewArtifact: false,
      previewReason: "dev_disabled",
    };
  }

  const isDevAdmin = await options.resolveDevAdmin();
  if (!isDevAdmin) {
    return {
      chapterId: options.chapterId,
      ...publicEval,
      canShowPreviewEntry: false,
      hasPreviewArtifact: false,
      previewReason: "not_dev_admin",
    };
  }

  const ready = !!options.config.devRendererReady && !!options.hasDraft?.(options.chapterId);
  return {
    chapterId: options.chapterId,
    ...publicEval,
    canShowPreviewEntry: true,
    hasPreviewArtifact: ready,
    previewReason: ready ? "preview_ready" : "no_preview_artifact",
  };
}

/**
 * 結合存取判定與查詢參數決定渲染模式（規格第三節＋第五節路由優先序）。
 * - DEV 管理員進入有稿章節時直接預覽，明確指定考點總覽或考題優先。
 * - 一般人偽造 ?view=map&previewReading=1 一律忽略，退回正常公開／舊版判定。
 * - 預覽模式強制 disablePersonalWrites=true 與 Cache-Control: private, no-store（DATA-2）。
 */
export function resolveChapterReadingRoute(
  access: ChapterReadingAccess,
  params: ChapterReadingRouteParams,
): ChapterReadingRouteDecision {
  const view = firstParam(params.view);
  const legacy = firstParam(params.legacy);
  const reveal = firstParam(params.reveal);
  const previewReading = firstParam(params.previewReading);
  const previewRequested = legacy !== "1" && (
    (view === "map" && previewReading === "1") ||
    (access.hasPreviewArtifact && (view === "map" || (!view && reveal !== "1")))
  );

  if (access.mockOnly || !access.chapterExists) {
    return {
      mode: "legacy",
      previewRequested,
      isPreviewActive: false,
      disablePersonalWrites: false,
      cacheControl: null,
    };
  }

  if (previewRequested && access.canShowPreviewEntry) {
    return {
      mode: access.hasPreviewArtifact ? "dev_preview_ready" : "dev_preview_empty",
      previewRequested: true,
      isPreviewActive: true,
      disablePersonalWrites: true,
      cacheControl: PREVIEW_CACHE,
    };
  }

  if (!access.publicAvailable) {
    return {
      mode: "legacy",
      previewRequested,
      isPreviewActive: false,
      disablePersonalWrites: false,
      cacheControl: null,
    };
  }

  // 第五節路由優先序（未來 R2 啟用公開正文時生效）：
  // ?view=quiz、未指定 view 但有 reveal=1、?view=map&legacy=1 均回既有舊版檢視
  if (view === "quiz" || (view === undefined && reveal === "1") || (view === "map" && legacy === "1")) {
    return {
      mode: "legacy",
      previewRequested,
      isPreviewActive: false,
      disablePersonalWrites: false,
      cacheControl: null,
    };
  }

  if (view === undefined || view === "map") {
    return {
      mode: "public_reading",
      previewRequested,
      isPreviewActive: false,
      disablePersonalWrites: false,
      cacheControl: null,
    };
  }

  return {
    mode: "legacy",
    previewRequested,
    isPreviewActive: false,
    disablePersonalWrites: false,
    cacheControl: null,
  };
}

/** 管理者 DEV 預看入口網址 */
export function chapterPreviewHref(chapterId: number): string {
  return `/chapters/${chapterId}?view=map&previewReading=1`;
}

/**
 * 對應 getDevMode() 的安全契約：沒有 devmode=1 cookie 時直接回傳 false，不呼叫 isAdmin()（不查 admins 表）。
 */
export async function resolveDevAdminWithCookie(
  devModeCookie: string | undefined,
  checkIsAdmin: () => Promise<boolean>,
): Promise<boolean> {
  if (devModeCookie !== "1") return false;
  return checkIsAdmin();
}

/** 只將本次可讀章的連結交給考題頁。預覽沿用讀本章的路由優先序。 */
export function quizReadingLinks(
  access: ChapterReadingAccess,
  index: Record<string, { natural_key: string; key: string; id: string; title: string }[]>,
) {
  const { mode } = resolveChapterReadingRoute(access, {});
  if (mode !== "public_reading" && mode !== "dev_preview_ready") return;
  const path = mode === "dev_preview_ready" ? chapterPreviewHref(access.chapterId) : "/chapters/" + access.chapterId;
  return new Map(index[access.chapterId]?.map(({ natural_key, id, title }) =>
    [natural_key, { href: path + "#" + id, title }]));
}

// 科目卡、續讀和考題切換逐章共用公開判定。預覽只屬於伺服器已驗證的管理者。
export function chapterEntry(
  id: number,
  access?: Pick<ChapterReadingAccess, "publicAvailable" | "hasPreviewArtifact" | "canShowPreviewEntry">,
) {
  const preview = !access?.publicAvailable && !!access?.canShowPreviewEntry && access.hasPreviewArtifact;
  const readable = !!access?.publicAvailable || preview;
  const href = preview ? chapterPreviewHref(id) :
    readable ? `/chapters/${id}` : `/chapters/${id}?view=map&legacy=1`;
  return { href, readable, preview, label: readable ? "讀本章" : "看考點" };
}

export function chapterEntryHref(entry: ReturnType<typeof chapterEntry>, scope: string, anchor?: string) {
  const [path, initial] = entry.href.split("?");
  const params = new URLSearchParams(initial);
  const source = new URLSearchParams(scope);
  for (const key of ["from", "to", "xchap"]) {
    const value = source.get(key);
    if (value) params.set(key, value);
  }
  return path + (params.size ? "?" + params : "") +
    (entry.readable && anchor ? "#" + encodeURIComponent(anchor) : "");
}
