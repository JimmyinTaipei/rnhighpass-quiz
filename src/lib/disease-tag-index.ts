// 疾病索引搜尋與看全部用的小清單：public/content-data/disease-tags.json，格式 [[疾病名, 題數], ...]，
// 由 database/scripts/export_static_content.py 產生。按「看全部疾病」或使用搜尋時才下載，同一瀏覽工作階段只抓一次。

export type DiseaseTagRow = readonly [tag: string, questionCount: number];

/** 結果最多先顯示幾筆，超過請使用者輸入更多字 */
export const DISEASE_SEARCH_LIMIT = 50;

let pending: Promise<DiseaseTagRow[]> | null = null;

export function loadDiseaseTags(): Promise<DiseaseTagRow[]> {
  pending ??= fetch("/content-data/disease-tags.json")
    .then((res) => {
      if (!res.ok) throw new Error(`disease-tags.json ${res.status}`);
      return res.json() as Promise<DiseaseTagRow[]>;
    })
    .then((rows) => {
      // 防禦性去重：確保相同疾病名稱只保留一筆（Muse #14）
      const seen = new Set<string>();
      return rows.filter(([tag]) => {
        const key = tag.trim();
        if (!key || seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    })
    .catch((err) => {
      pending = null; // 失敗不要卡住，下次再試
      throw err;
    });
  return pending;
}

type DiseaseArticleRow = readonly [slug: string, title: string, tags: readonly string[]];
let pendingArticles: Promise<DiseaseArticleRow[]> | null = null;

export function loadDiseaseTagArticles(): Promise<DiseaseArticleRow[]> {
  pendingArticles ??= fetch("/knowledge-data/disease-tag-articles.json")
    .then((res) => {
      if (!res.ok) throw new Error(`disease-tag-articles.json ${res.status}`);
      return res.json() as Promise<DiseaseArticleRow[]>;
    })
    .catch((err) => {
      pendingArticles = null;
      throw err;
    });
  return pendingArticles;
}

/** 中文包含比對、英文不分大小寫；沿用清單原本的順序（題數多的在前） */
export function filterDiseaseTags(rows: readonly DiseaseTagRow[], query: string) {
  const q = query.trim().toLowerCase();
  if (!q) return { shown: [] as DiseaseTagRow[], more: 0 };
  const hits = rows.filter(([tag]) => tag.toLowerCase().includes(q));
  return { shown: hits.slice(0, DISEASE_SEARCH_LIMIT), more: Math.max(0, hits.length - DISEASE_SEARCH_LIMIT) };
}
