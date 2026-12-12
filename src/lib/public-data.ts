import { getCloudflareContext } from "@opennextjs/cloudflare";

type ReadResult<T> = { ok: true; data: T } | { ok: false };

function normalizeBase(base: string): string {
  const withLeading = base.startsWith("/") ? base : `/${base}`;
  return withLeading.endsWith("/") ? withLeading : `${withLeading}/`;
}

async function readFromAssets<T>(base: string, rel: string): Promise<ReadResult<T> | null> {
  if (process.env.NODE_ENV === "development") return null;
  let assets: ReturnType<typeof getCloudflareContext>["env"]["ASSETS"];
  try {
    assets = getCloudflareContext().env.ASSETS;
  } catch {
    return null; // 不在 Cloudflare 執行環境(next dev / next build / 獨立腳本)
  }
  if (!assets) return null;
  const res = await assets.fetch(new Request(`https://assets.local${base}${rel}`));
  if (!res.ok) return { ok: false };
  return { ok: true, data: (await res.json()) as T };
}

async function readFromDisk<T>(base: string, rel: string): Promise<ReadResult<T>> {
  try {
    const { readFile } = await import("node:fs/promises");
    const { join } = await import("node:path");
    // 路徑在執行時才組出來,避免建置時被檔案追蹤整包帶進伺服器輸出
    const trimmed = base.replace(/^\/+/, "");
    const file = join(process.cwd(), "public", trimmed, rel);
    return { ok: true, data: JSON.parse(await readFile(file, "utf8")) as T };
  } catch {
    return { ok: false };
  }
}

/**
 * 讀 public/<base>/<rel> 底下的靜態 JSON；找不到回傳 null。
 * Cloudflare Workers 上走 ASSETS binding，本機 next dev／建置期走磁碟。
 */
export async function readPublicData<T>(base: string, rel: string): Promise<T | null> {
  const normBase = normalizeBase(base);
  const result = (await readFromAssets<T>(normBase, rel)) ?? (await readFromDisk<T>(normBase, rel));
  return result.ok ? result.data : null;
}
