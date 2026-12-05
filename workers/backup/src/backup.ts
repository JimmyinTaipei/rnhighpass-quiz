// 每日使用者資料備份（規格 docs/specs/s1-static-content.md 第五節 P4）
//
// 流程：
// 1. 透過 Supabase REST（service role key）逐表分頁（每頁 1,000 列、依主鍵排序）讀取使用者與管理資料表；
//    遇到尚未建表的 404 / PGRST205 時記錄為略過並繼續，不中斷整份備份。
// 2. 透過 Supabase Auth Admin API 分頁讀取帳號清單（id、email、created_at、last_sign_in_at、登入方式）。
// 3. 邊讀邊以 CompressionStream("gzip") 串流壓縮資料列，全部讀完後將第一行 meta 壓成前置 gzip member
//    （RFC 1952 concatenated gzip stream，gzip / gunzip / Python gzip.open 皆原生支援），
//    寫入私有 R2 bucket 的 backup/YYYY-MM-DD.ndjson.gz。
// 4. 任何非預期的失敗皆寫入 backup/FAILED-YYYY-MM-DD.txt（已清除金鑰與個人資料）並 console.error。

export const BACKUP_FORMAT_VERSION = 1;
export const PAGE_SIZE = 1000;
export const AUTH_PAGE_SIZE = 1000;

export interface BackupTableSpec {
  readonly name: string;
  /** PostgREST order 參數：使用主鍵遞增排序，確保分頁不漏列、不重複。 */
  readonly order: string;
}

/**
 * 要備份的 Supabase public 資料表清單。
 * 尚未套用 migration 的表（例如 user_last_visit、D 線 0018 的 user_plans、P2 0019 的 content_edits）
 * 遇到 404 / PGRST205 時會記進 meta.skipped 並繼續。
 */
export const BACKUP_TABLES: readonly BackupTableSpec[] = [
  { name: "user_paper_state", order: "user_id.asc,paper.asc" },
  { name: "user_activity", order: "user_id.asc" },
  { name: "user_favorites", order: "user_id.asc,question_id.asc" },
  { name: "user_knowledge_favorites", order: "user_id.asc,target.asc" },
  { name: "user_table_favorites", order: "user_id.asc,table_id.asc" },
  { name: "user_last_visit", order: "user_id.asc" },
  { name: "error_reports", order: "id.asc" },
  { name: "admins", order: "user_id.asc" },
  { name: "admin_edit_log", order: "id.asc" },
  { name: "user_plans", order: "id.asc" },
  { name: "content_edits", order: "id.asc" },
] as const;

export interface BackupMeta {
  type: "meta";
  version: number;
  date: string;
  generated_at: string;
  counts: Record<string, number>;
  skipped: string[];
}

export interface BackupResult {
  key: string;
  date: string;
  bytes: number;
  totalRows: number;
  counts: Record<string, number>;
  skipped: string[];
}

interface AuthAdminUser {
  id?: string;
  email?: string | null;
  created_at?: string | null;
  last_sign_in_at?: string | null;
  app_metadata?: {
    provider?: string;
    providers?: unknown;
  } | null;
  identities?: Array<{ provider?: string }> | null;
}

interface AuthAdminUsersResponse {
  users?: AuthAdminUser[];
  nextPage?: number | null;
  lastPage?: number;
  total?: number;
}

class BackupError extends Error {
  readonly stage: string;

  constructor(stage: string, message: string) {
    super(message);
    this.name = "BackupError";
    this.stage = stage;
  }
}

const encoder = new TextEncoder();

/** 台北時間（UTC+8）日期字串 YYYY-MM-DD。 */
export function taipeiDate(ms: number): string {
  return new Date(ms + 8 * 3600_000).toISOString().slice(0, 10);
}

/** 清除錯誤訊息中可能出現的金鑰、JWT、email 或過長內容，確保 FAILED 檔與 log 不外洩機密與個資。 */
export function sanitizeErrorMessage(raw: string, secrets: readonly string[]): string {
  let out = raw;
  for (const secret of secrets) {
    if (secret && secret.length >= 4) {
      out = out.split(secret).join("[REDACTED_SECRET]");
    }
  }
  // JWT
  out = out.replace(/eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/g, "[REDACTED_JWT]");
  // Bearer / apikey 片段
  out = out.replace(/(Bearer\s+)[A-Za-z0-9._~+/-]+=*/gi, "$1[REDACTED]");
  out = out.replace(/(apikey["':=\s]+)[A-Za-z0-9._~+/-]{8,}/gi, "$1[REDACTED]");
  // Email
  out = out.replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, "[REDACTED_EMAIL]");
  // UUID（避免使用者 ID 出現在錯誤檔）
  out = out.replace(
    /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi,
    "[REDACTED_UUID]",
  );
  // 單行化並截斷長度
  out = out.replace(/[\r\n]+/g, " ").trim();
  if (out.length > 500) {
    out = out.slice(0, 500) + "...";
  }
  return out || "unknown error";
}

async function gzipSingleText(text: string): Promise<Uint8Array> {
  const cs = new CompressionStream("gzip");
  const writer = cs.writable.getWriter();
  const chunksPromise = collectStreamChunks(cs.readable);
  await writer.write(encoder.encode(text));
  await writer.close();
  const chunks = await chunksPromise;
  return concatChunks(chunks);
}

async function collectStreamChunks(readable: ReadableStream<Uint8Array>): Promise<Uint8Array[]> {
  const reader = readable.getReader();
  const chunks: Uint8Array[] = [];
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value && value.byteLength > 0) {
      chunks.push(value);
    }
  }
  return chunks;
}

function concatChunks(chunks: readonly Uint8Array[]): Uint8Array {
  let total = 0;
  for (const c of chunks) total += c.byteLength;
  const out = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.byteLength;
  }
  return out;
}

class GzipLineWriter {
  private readonly writer: WritableStreamDefaultWriter<Uint8Array>;
  private readonly chunksPromise: Promise<Uint8Array[]>;
  private closed = false;

  constructor() {
    const cs = new CompressionStream("gzip");
    this.writer = cs.writable.getWriter();
    this.chunksPromise = collectStreamChunks(cs.readable);
  }

  async writeLine(line: string): Promise<void> {
    await this.writer.write(encoder.encode(line + "\n"));
  }

  async finish(): Promise<Uint8Array[]> {
    this.closed = true;
    await this.writer.close();
    return this.chunksPromise;
  }

  async abort(reason?: unknown): Promise<void> {
    if (this.closed) return;
    this.closed = true;
    try {
      await this.writer.abort(reason);
    } catch {
      // 忽略清理階段錯誤
    }
    try {
      await this.chunksPromise;
    } catch {
      // 忽略已中止串流的錯誤
    }
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const RETRYABLE_STATUSES = new Set([429, 502, 503, 504]);

async function fetchWithRetry(url: string, init: RequestInit, stage: string): Promise<Response> {
  const maxAttempts = 3;
  let lastNetworkErr: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const res = await fetch(url, init);
      if (RETRYABLE_STATUSES.has(res.status) && attempt < maxAttempts) {
        await res.body?.cancel();
        await sleep(attempt * 500);
        continue;
      }
      return res;
    } catch (err) {
      lastNetworkErr = err;
      if (attempt < maxAttempts) {
        await sleep(attempt * 500);
        continue;
      }
    }
  }
  const msg = lastNetworkErr instanceof Error ? lastNetworkErr.message : String(lastNetworkErr);
  throw new BackupError(stage, `Network error after ${maxAttempts} attempts: ${msg}`);
}

interface ParsedErrorCode {
  code: string | null;
  isJson: boolean;
}

async function readSafeErrorCode(res: Response): Promise<ParsedErrorCode> {
  const contentType = res.headers.get("content-type") ?? "";
  if (!contentType.includes("json")) {
    await res.body?.cancel();
    return { code: null, isJson: false };
  }
  try {
    const data = (await res.json()) as { code?: unknown; error_code?: unknown };
    const code =
      typeof data.code === "string"
        ? data.code
        : typeof data.error_code === "string"
          ? data.error_code
          : null;
    return { code, isJson: true };
  } catch {
    return { code: null, isJson: true };
  }
}

function isTableNotFound(status: number, parsed: ParsedErrorCode): boolean {
  if (parsed.code === "PGRST205" || parsed.code === "42P01") {
    return true;
  }
  // PostgREST 在表不存在時回 404 JSON；避免將 HTML 404（例如打錯網域）誤判為略過
  return status === 404 && parsed.isJson;
}

function supabaseHeaders(serviceKey: string, apikeyOnly = false): HeadersInit {
  // 舊版 service_role（JWT）：apikey＋Authorization 都放
  // 新版 secret key（sb_secret_…）不是 JWT：先試兩個都放，401 時改只放 apikey（見 supabaseGet）
  if (apikeyOnly) return { apikey: serviceKey, Accept: "application/json" };
  return {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    Accept: "application/json",
  };
}

/** GET Supabase：新版 sb_ 金鑰遇到 401 時改用「只放 apikey」再試一次 */
async function supabaseGet(url: string, serviceKey: string, stage: string): Promise<Response> {
  const res = await fetchWithRetry(url, { method: "GET", headers: supabaseHeaders(serviceKey) }, stage);
  if (res.status === 401 && serviceKey.startsWith("sb_")) {
    await res.body?.cancel();
    return fetchWithRetry(url, { method: "GET", headers: supabaseHeaders(serviceKey, true) }, stage);
  }
  return res;
}

function normalizeBaseUrl(url: string): string {
  return url.replace(/\/+$/, "");
}

/** 逐頁讀取單張 Supabase 資料表（每頁 PAGE_SIZE 列、依主鍵排序）。表不存在時回傳 skipped=true。 */
async function dumpTable(
  baseUrl: string,
  serviceKey: string,
  table: BackupTableSpec,
  writer: GzipLineWriter,
): Promise<{ skipped: boolean; count: number }> {
  const stage = `table:${table.name}`;
  let offset = 0;
  let count = 0;

  for (;;) {
    const params = new URLSearchParams({
      select: "*",
      order: table.order,
      limit: String(PAGE_SIZE),
      offset: String(offset),
    });
    const url = `${baseUrl}/rest/v1/${encodeURIComponent(table.name)}?${params.toString()}`;
    const res = await supabaseGet(url, serviceKey, stage);

    if (!res.ok) {
      const parsed = await readSafeErrorCode(res);
      if (offset === 0 && isTableNotFound(res.status, parsed)) {
        return { skipped: true, count: 0 };
      }
      const codeSuffix = parsed.code ? ` (code=${parsed.code})` : "";
      throw new BackupError(stage, `Supabase REST HTTP ${res.status}${codeSuffix}`);
    }

    const rows = (await res.json()) as unknown;
    if (!Array.isArray(rows)) {
      throw new BackupError(stage, "Supabase REST returned non-array payload");
    }

    for (const row of rows) {
      await writer.writeLine(JSON.stringify({ table: table.name, row }));
      count += 1;
    }

    if (rows.length < PAGE_SIZE) {
      break;
    }
    offset += rows.length;
  }

  return { skipped: false, count };
}

function extractProviders(user: AuthAdminUser): { provider: string | null; providers: string[] } {
  const seen = new Set<string>();
  const primary =
    typeof user.app_metadata?.provider === "string" && user.app_metadata.provider.trim()
      ? user.app_metadata.provider.trim()
      : null;
  if (primary) seen.add(primary);

  if (Array.isArray(user.app_metadata?.providers)) {
    for (const p of user.app_metadata.providers) {
      if (typeof p === "string" && p.trim()) seen.add(p.trim());
    }
  }
  if (Array.isArray(user.identities)) {
    for (const id of user.identities) {
      if (typeof id?.provider === "string" && id.provider.trim()) {
        seen.add(id.provider.trim());
      }
    }
  }

  const providers = Array.from(seen);
  return {
    provider: primary ?? providers[0] ?? null,
    providers,
  };
}

/** 透過 Auth Admin API 分頁讀取帳號清單（只保留還原對照所需欄位，不含密碼雜湊或權杖）。 */
async function dumpAuthUsers(
  baseUrl: string,
  serviceKey: string,
  writer: GzipLineWriter,
): Promise<number> {
  const stage = "auth_users";
  let page = 1;
  let count = 0;

  for (;;) {
    const params = new URLSearchParams({
      page: String(page),
      per_page: String(AUTH_PAGE_SIZE),
    });
    const url = `${baseUrl}/auth/v1/admin/users?${params.toString()}`;
    const res = await supabaseGet(url, serviceKey, stage);

    if (!res.ok) {
      const parsed = await readSafeErrorCode(res);
      const codeSuffix = parsed.code ? ` (code=${parsed.code})` : "";
      throw new BackupError(stage, `Supabase Auth Admin HTTP ${res.status}${codeSuffix}`);
    }

    const payload = (await res.json()) as AuthAdminUsersResponse | AuthAdminUser[];
    const users = Array.isArray(payload) ? payload : payload.users;
    if (!Array.isArray(users)) {
      throw new BackupError(stage, "Supabase Auth Admin returned unexpected payload");
    }

    if (users.length === 0) {
      break;
    }

    for (const u of users) {
      if (typeof u.id !== "string" || !u.id) continue;
      const { provider, providers } = extractProviders(u);
      const row = {
        id: u.id,
        email: u.email ?? null,
        created_at: u.created_at ?? null,
        last_sign_in_at: u.last_sign_in_at ?? null,
        provider,
        providers,
      };
      await writer.writeLine(JSON.stringify({ table: "auth_users", row }));
      count += 1;
    }

    if (!Array.isArray(payload)) {
      if (payload.nextPage === null) break;
      if (typeof payload.nextPage === "number") {
        if (payload.nextPage <= page) break;
        page = payload.nextPage;
        continue;
      }
    }

    if (users.length < AUTH_PAGE_SIZE) {
      break;
    }
    page += 1;
  }

  return count;
}

async function writeFailureMarker(
  env: Env,
  date: string,
  stage: string,
  sanitizedError: string,
  nowMs: number,
): Promise<void> {
  const key = `backup/FAILED-${date}.txt`;
  const body = [
    "backup_failed",
    `date: ${date}`,
    `timestamp_utc: ${new Date(nowMs).toISOString()}`,
    `stage: ${stage}`,
    `error: ${sanitizedError}`,
    "",
  ].join("\n");

  try {
    await env.BACKUP_BUCKET.put(key, body, {
      httpMetadata: { contentType: "text/plain; charset=utf-8" },
      customMetadata: {
        status: "failed",
        date,
        stage,
      },
    });
  } catch (r2Err) {
    const r2Msg = sanitizeErrorMessage(
      r2Err instanceof Error ? r2Err.message : String(r2Err),
      [env.SUPABASE_SERVICE_KEY ?? ""],
    );
    console.error(
      JSON.stringify({
        event: "backup_failure_marker_write_failed",
        date,
        key,
        error: r2Msg,
      }),
    );
  }
}

/** 執行一次完整備份；失敗時寫入 FAILED 標記檔並 console.error，再向上拋出讓排程紀錄失敗。 */
export async function runScheduledBackup(env: Env, nowMs = Date.now()): Promise<BackupResult> {
  const date = taipeiDate(nowMs);
  const secrets = [env.SUPABASE_SERVICE_KEY ?? ""];
  const writer = new GzipLineWriter();

  try {
    if (!env.SUPABASE_URL || !env.SUPABASE_URL.trim()) {
      throw new BackupError("config", "Missing SUPABASE_URL var");
    }
    if (!env.SUPABASE_SERVICE_KEY || !env.SUPABASE_SERVICE_KEY.trim()) {
      throw new BackupError("config", "Missing SUPABASE_SERVICE_KEY secret");
    }

    const baseUrl = normalizeBaseUrl(env.SUPABASE_URL.trim());
    const serviceKey = env.SUPABASE_SERVICE_KEY.trim();

    const counts: Record<string, number> = {};
    const skipped: string[] = [];

    // 1. 帳號清單（Auth Admin API）
    counts.auth_users = await dumpAuthUsers(baseUrl, serviceKey, writer);

    // 2. 各資料表（PostgREST）
    for (const table of BACKUP_TABLES) {
      const res = await dumpTable(baseUrl, serviceKey, table, writer);
      if (res.skipped) {
        skipped.push(table.name);
        console.log(
          JSON.stringify({
            event: "backup_table_skipped",
            date,
            table: table.name,
            reason: "not_found",
          }),
        );
      } else {
        counts[table.name] = res.count;
      }
    }

    const bodyGzChunks = await writer.finish();

    // 3. 第一行 meta（單獨壓縮成前置 gzip member，與資料列串接為合法的 .ndjson.gz）
    const meta: BackupMeta = {
      type: "meta",
      version: BACKUP_FORMAT_VERSION,
      date,
      generated_at: new Date().toISOString(),
      counts,
      skipped,
    };
    const metaGz = await gzipSingleText(JSON.stringify(meta) + "\n");

    const allChunks = [metaGz, ...bodyGzChunks];
    let totalBytes = 0;
    for (const chunk of allChunks) totalBytes += chunk.byteLength;

    let totalRows = 0;
    for (const n of Object.values(counts)) totalRows += n;

    const key = `backup/${date}.ndjson.gz`;
    const blob = new Blob(allChunks, { type: "application/gzip" });

    await env.BACKUP_BUCKET.put(key, blob, {
      httpMetadata: { contentType: "application/gzip" },
      customMetadata: {
        version: String(BACKUP_FORMAT_VERSION),
        date,
        total_rows: String(totalRows),
        skipped: skipped.join(","),
      },
    });

    console.log(
      JSON.stringify({
        event: "backup_succeeded",
        date,
        key,
        bytes: totalBytes,
        total_rows: totalRows,
        counts,
        skipped,
      }),
    );

    return {
      key,
      date,
      bytes: totalBytes,
      totalRows,
      counts,
      skipped,
    };
  } catch (err) {
    await writer.abort(err);
    const stage = err instanceof BackupError ? err.stage : "unknown";
    const rawMsg = err instanceof Error ? err.message : String(err);
    const safeMsg = sanitizeErrorMessage(rawMsg, secrets);

    console.error(
      JSON.stringify({
        event: "backup_failed",
        date,
        stage,
        error: safeMsg,
      }),
    );

    await writeFailureMarker(env, date, stage, safeMsg, Date.now());
    throw new BackupError(stage, safeMsg);
  }
}
