export type Limits = { quota: number; max: number };
export type Usage = Limits & { bytes: number; count: number };
export function estimate(u: Usage, questions?: number) {
  const items = questions ?? u.count;
  // 短筆記壓縮樣本（見 test-notes-d1），有足夠資料後改採個人平均
  const average = items && (questions !== undefined || items >= 10) ? u.bytes / items : SHORT_BYTES;
  return {
    percent: u.quota ? Math.floor(100 * u.bytes / u.quota) : 100,
    remaining: Math.max(0, Math.floor((u.quota - u.bytes) / average)),
  };
}
const SHORT_BYTES = Math.ceil(512 * 397 / 469);
