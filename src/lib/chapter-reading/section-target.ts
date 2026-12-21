import { parseChapterSectionTarget } from "../knowledge-favorites";
import { getPublicChapterReadingAccess, readPublicChapterManifest } from "./access";
import type { Manuscript } from "./types";

// 與公開讀本同一個放行判定，絕不回退至 DEV 稿。manifest 按請求快取。
export async function resolveChapterSection(target: string) {
  const parsed = parseChapterSectionTarget(target);
  if (!parsed) return null;
  const { chapterId, key } = parsed;
  const access = await getPublicChapterReadingAccess(chapterId);
  if (!access.publicAvailable || !access.approvedEntry) return null;
  const manifest = await readPublicChapterManifest(chapterId, access.approvedEntry.revision) as Manuscript;
  const section = manifest.sections?.find(s => s.key === key);
  return section ? { chapterId, title: section.title, href: `/chapters/${chapterId}#${section.id}` } : null;
}
