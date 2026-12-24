import "server-only";
import data from "./generated.json";

/** 一份可直接下載的多保命 PDF */
export interface PdfFile {
  type: "題本" | "詳解";
  href: string;
  size: string;
}

/** 一套年份範圍（105–115 年、110–115 年）的題本與詳解 */
export interface PdfEdition {
  label: string;
  /** PDF 產生日期 YYYY-MM-DD */
  date: string;
  files: PdfFile[];
}

const BASE = "https://rnhighpass.com/api/file/";
const TYPES = ["題本", "詳解"] as const;
const EDITIONS = ["full", "recent"] as const;
type Row = Record<(typeof EDITIONS)[number], [string, number][]>;

/**
 * 這一章的多保命 PDF。對照檔有 162 章，只在伺服器端讀，傳給瀏覽器的只有這一章的 4 個連結。
 * 對照檔由 scripts/build-pdf-downloads.mjs 產生。
 */
export function chapterPdfs(chapterId: number): PdfEdition[] {
  const row = (data.chapters as unknown as Record<string, Row | undefined>)[chapterId];
  if (!row) return [];
  return EDITIONS.map((edition) => ({
    ...data.editions[edition],
    files: row[edition].map(([key, bytes], i) => ({
      type: TYPES[i],
      href: BASE + key,
      size: `${(bytes / 1024 / 1024).toFixed(1)} MB`,
    })),
  }));
}
