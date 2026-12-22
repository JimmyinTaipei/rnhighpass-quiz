import type { MetadataRoute } from "next";
import { ARTICLE_SLUGS } from "@/data/knowledge/article-slugs";
import { staticSource } from "@/lib/content/static-source";
import { examPaperBrowseHref } from "@/lib/plans";
import { isMockOnly } from "@/lib/site-mode";

const SITE_ORIGIN = "https://quiz.rnhighpass.com";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (isMockOnly()) {
    return [];
  }

  // 直接讀靜態內容（public/content-data/meta.json 與 tables.json），建置期與執行期皆不碰 Supabase。
  const [subjects, chapters, tables, examPapers] = await Promise.all([
    staticSource.getSubjects(),
    staticSource.getAllChapters(),
    staticSource.getAllTables(),
    staticSource.getExamPapers(),
  ]);

  const entries: MetadataRoute.Sitemap = [
    { url: `${SITE_ORIGIN}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_ORIGIN}/learn`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_ORIGIN}/subjects`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_ORIGIN}/tables`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE_ORIGIN}/exams`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE_ORIGIN}/mock-exam`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE_ORIGIN}/guide`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE_ORIGIN}/guide/start`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE_ORIGIN}/guide/home-screen`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${SITE_ORIGIN}/privacy`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${SITE_ORIGIN}/changelog`, changeFrequency: "weekly", priority: 0.4 },
  ];

  for (const slug of ARTICLE_SLUGS) {
    entries.push({
      url: `${SITE_ORIGIN}/learn/${encodeURIComponent(slug)}`,
      changeFrequency: "monthly",
      priority: 0.8,
    });
  }

  for (const subject of subjects) {
    entries.push({
      url: `${SITE_ORIGIN}/subjects/${encodeURIComponent(subject.id)}`,
      changeFrequency: "monthly",
      priority: 0.8,
    });
  }

  for (const chapter of chapters) {
    entries.push({
      url: `${SITE_ORIGIN}/chapters/${chapter.id}`,
      changeFrequency: "monthly",
      priority: 0.7,
    });
  }

  for (const table of tables) {
    entries.push({
      url: `${SITE_ORIGIN}/tables/${encodeURIComponent(table.id)}`,
      changeFrequency: "monthly",
      priority: 0.6,
    });
  }

  for (const paper of examPapers) {
    const sittingKey = paper.isMakeup ? `${paper.sitting}m` : paper.sitting;
    entries.push({
      url: `${SITE_ORIGIN}${examPaperBrowseHref(sittingKey, paper.groupId)}`,
      changeFrequency: "yearly",
      priority: 0.6,
    });
  }

  return entries;
}
