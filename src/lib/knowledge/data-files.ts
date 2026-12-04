import { readPublicData } from "@/lib/public-data";

// 文章全文與搜尋索引放在 public/knowledge-data/(scripts/build-knowledge.mjs 產生),
// 不打包進 Worker:整包 import 會超過 Cloudflare 64 MiB 上限(docs/deploy-size-plan.md)。
// Cloudflare 上用 ASSETS binding 讀;本機 next dev 沒有 binding,改讀磁碟。
const BASE = "/knowledge-data/";

/** 讀 public/knowledge-data/ 底下的 JSON;找不到回傳 null。 */
export async function readKnowledgeData<T>(rel: string): Promise<T | null> {
  return readPublicData<T>(BASE, rel);
}
