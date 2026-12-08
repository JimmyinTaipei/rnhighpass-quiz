import {
  MAX_ACTIVE_SCHOOL_PLANS,
  MAX_SCHOOL_PLAN_TITLE_LEN,
  isExamDatePast,
  isValidIsoDate,
  normalizeSchoolScope,
  validateSchoolPlanScope,
  type SchoolPlanScope,
} from "./plans";

export type GuestSchoolSyncItemStatus =
  | "imported"
  | "duplicate"
  | "skipped_quota"
  | "invalid"
  | "invalid_scope";

export interface GuestSchoolSyncItemResult {
  id: string;
  status: GuestSchoolSyncItemStatus;
}

export interface GuestSchoolSyncInputItem {
  id: string;
  title: string;
  examDate: string | null;
  scope: SchoolPlanScope;
  status: "active" | "archived";
}

export interface ExistingSchoolPlanLike {
  title: string;
  exam_date: string | null;
  scope: unknown;
  status: string;
}

export interface PlannedSchoolInsertRow {
  id: string;
  title: string;
  examDate: string;
  scope: SchoolPlanScope;
  status: "active" | "archived";
}

export interface PlannedSchoolSyncBatch {
  results: GuestSchoolSyncItemResult[];
  toInsert: PlannedSchoolInsertRow[];
  importedCount: number;
  skippedCount: number;
}

/**
 * 學校考試去重鍵（16b #15）：
 * 納入名稱、考試日期、科目、章節與出題梯次（from／to），
 * 同名同章節但出題梯次不同不會被誤判為重複。
 */
export function schoolPlanDedupeKey(
  title: string,
  examDate: string,
  scope: Pick<SchoolPlanScope, "subjectId" | "chapterIds" | "from" | "to">,
): string {
  const from = scope.from ?? "";
  const to = scope.to ?? "";
  return `${title.trim()}\0${examDate.trim()}\0${scope.subjectId.trim()}\0${scope.chapterIds.join(",")}\0${from}\0${to}`;
}

/**
 * 逐筆評估訪客學校考試目標的匯入結果（imported / duplicate / skipped_quota / invalid），
 * 供 server action 與單元測試共用，確保邏輯 100% 一致。
 */
export function planGuestSchoolSyncBatch(
  existingRows: readonly ExistingSchoolPlanLike[],
  incomingPlans: readonly GuestSchoolSyncInputItem[],
  todayIso: string,
  options?: {
    maxActive?: number;
    maxBatch?: number;
    /** 科目 ID → 該科現行有效章節 ID 集合；提供時與一般建立共用科目／章節驗證（18c #14） */
    validChaptersBySubject?: ReadonlyMap<string, ReadonlySet<number>>;
  },
): PlannedSchoolSyncBatch {
  const maxActive = options?.maxActive ?? MAX_ACTIVE_SCHOOL_PLANS;
  const maxBatch = options?.maxBatch ?? 30;

  const existingSigs = new Set<string>();
  let activeCount = 0;
  for (const row of existingRows) {
    const sc = normalizeSchoolScope(row.scope);
    if (row.exam_date) {
      existingSigs.add(schoolPlanDedupeKey(row.title.trim(), row.exam_date, sc));
    }
    if (row.status === "active" && !isExamDatePast(row.exam_date, todayIso)) {
      activeCount++;
    }
  }

  const results: GuestSchoolSyncItemResult[] = [];
  const toInsert: PlannedSchoolInsertRow[] = [];
  let skippedCount = 0;

  for (const raw of incomingPlans.slice(0, maxBatch)) {
    const id = typeof raw.id === "string" ? raw.id.trim() : "";
    const title =
      typeof raw.title === "string"
        ? raw.title.trim().slice(0, MAX_SCHOOL_PLAN_TITLE_LEN)
        : "";
    const examDate = typeof raw.examDate === "string" ? raw.examDate.trim() : "";
    const scopeCheck = validateSchoolPlanScope(raw.scope, options?.validChaptersBySubject);

    if (!id || !title || !isValidIsoDate(examDate)) {
      results.push({ id, status: "invalid" });
      skippedCount++;
      continue;
    }

    if (!scopeCheck.ok) {
      const status: GuestSchoolSyncItemStatus =
        scopeCheck.code === "invalid_subject" || scopeCheck.code === "invalid_chapters"
          ? "invalid_scope"
          : "invalid";
      results.push({ id, status });
      skippedCount++;
      continue;
    }

    const scope = scopeCheck.scope;

    const sig = schoolPlanDedupeKey(title, examDate, scope);
    if (existingSigs.has(sig)) {
      results.push({ id, status: "duplicate" });
      skippedCount++;
      continue;
    }

    const status =
      raw.status === "archived" || isExamDatePast(examDate, todayIso)
        ? "archived"
        : "active";
    if (status === "active") {
      if (activeCount >= maxActive) {
        results.push({ id, status: "skipped_quota" });
        skippedCount++;
        continue;
      }
      activeCount++;
    }

    existingSigs.add(sig);
    toInsert.push({ id, title, examDate, scope, status });
    results.push({ id, status: "imported" });
  }

  return {
    results,
    toInsert,
    importedCount: toInsert.length,
    skippedCount,
  };
}

/**
 * 決定前端在匯入成功後可以從本機移除的學校考試目標 ID：
 * 僅移除 imported 與 duplicate；skipped_quota 與 invalid 一律保留在 localStorage。
 */
export function selectRemovableGuestSchoolIds(
  results: readonly GuestSchoolSyncItemResult[],
): string[] {
  return results
    .filter((item) => item.id && (item.status === "imported" || item.status === "duplicate"))
    .map((item) => item.id);
}
