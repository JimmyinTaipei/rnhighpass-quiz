// 只宣告本站使用的 D1 介面，避免全域 Workers runtime 型別與 DOM 重疊
interface D1Statement {
  bind(...values: (string | number | null | ArrayBuffer)[]): D1Statement;
  first<T>(): Promise<T | null>;
  all<T>(): Promise<{ results: T[] }>;
  run(): Promise<{ success: boolean }>;
}
interface D1Database {
  prepare(sql: string): D1Statement;
  batch<T>(statements: D1Statement[]): Promise<{ results: T[]; success: boolean }[]>;
}
interface CloudflareEnv {
  NOTES_DB: D1Database;
}
