"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BookmarkCheck } from "lucide-react";
import { Dialog, useToast } from "@/components/ui/overlays";
import { Badge, Button, Card, Checkbox, Notice } from "@/components/ui/primitives";
import { useViewer } from "@/components/viewer/ViewerProvider";
import { scopeRangeLabel } from "@/lib/global-scope";
import {
  clearGuestPlan,
  clearGuestSchoolPlans,
  deleteGuestSchoolPlan,
  removeGuestSchoolPlansByIds,
  useGuestPlan,
  useGuestSchoolPlans,
} from "@/lib/guest-plan";
import { selectRemovableGuestSchoolIds } from "@/lib/guest-plan-sync";
import { syncGuestNationalPlan, syncGuestSchoolPlans } from "@/lib/plan-actions";
import { isSchoolScopeFollowGlobal, type SchoolPlan } from "@/lib/plans";
import { useIsClient } from "@/lib/use-is-client";
import { cn } from "@/lib/utils";

type DeleteTarget = { kind: "all" } | { kind: "national" } | { kind: "school"; id: string };

interface GuestPlanAdoptCardProps {
  className?: string;
}

function schoolMetaLabel(plan: SchoolPlan): string {
  const parts: string[] = [];
  if (plan.examDate) parts.push(plan.examDate);
  if (!isSchoolScopeFollowGlobal(plan.scope)) {
    parts.push(scopeRangeLabel({ from: plan.scope.from, to: plan.scope.to }));
  }
  if (plan.status === "archived") parts.push("已結束");
  return parts.join("・");
}

/**
 * 登入後偵測本機未登入訪客目標時的確認承接卡片（16b #4、#15）：
 * - 不再自動匯入，每筆目標獨立勾選框且預設不勾
 * - 帳號已有進行中國考目標時，顯示提示並提供單獨刪除本機那筆
 * - 學校考試僅移除 imported／duplicate；skipped_quota 保留並提示最多 12 場
 */
export function GuestPlanAdoptCard({ className }: GuestPlanAdoptCardProps) {
  const viewer = useViewer();
  const isClient = useIsClient();
  const router = useRouter();
  const toast = useToast();
  const guestNational = useGuestPlan();
  const guestSchools = useGuestSchoolPlans();

  const [selectedNational, setSelectedNational] = useState(false);
  const [selectedSchoolIds, setSelectedSchoolIds] = useState<string[]>([]);
  const [quotaSkippedIds, setQuotaSkippedIds] = useState<string[]>([]);
  const [invalidIds, setInvalidIds] = useState<string[]>([]);
  const [invalidScopeIds, setInvalidScopeIds] = useState<string[]>([]);
  const [nationalConflict, setNationalConflict] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  // 刪除前確認：內容與開關分開存，關閉動畫期間文字不會消失
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget>({ kind: "all" });
  const [deleteOpen, setDeleteOpen] = useState(false);

  if (!isClient || viewer.loading || !viewer.loggedIn) return null;

  const totalCount = (guestNational ? 1 : 0) + guestSchools.length;
  if (totalCount === 0) return null;

  const hasAccountNationalPlan = Boolean(viewer.activePlan) || nationalConflict;
  const activeSchoolIdSet = new Set(guestSchools.map((s) => s.id));
  const checkedSchoolIds = selectedSchoolIds.filter((id) => activeSchoolIdSet.has(id));
  const willImportNational = Boolean(guestNational && !hasAccountNationalPlan && selectedNational);
  const selectedTotal = (willImportNational ? 1 : 0) + checkedSchoolIds.length;

  const toggleSchool = (id: string, checked: boolean) => {
    setSelectedSchoolIds((prev) =>
      checked ? (prev.includes(id) ? prev : [...prev, id]) : prev.filter((item) => item !== id),
    );
  };

  const handleImport = async () => {
    if (selectedTotal === 0 || submitting) return;
    setSubmitting(true);
    setErrorMessage(null);

    let importedTotal = 0;
    let duplicateTotal = 0;
    let anyChange = false;
    const errors: string[] = [];

    try {
      if (willImportNational && guestNational && guestNational.examDate) {
        const res = await syncGuestNationalPlan({
          examDate: guestNational.examDate,
          scope: guestNational.scope,
        });
        if (res.ok) {
          if (res.outcome === "imported") {
            clearGuestPlan();
            setSelectedNational(false);
            importedTotal += 1;
            anyChange = true;
          } else {
            setNationalConflict(true);
            setSelectedNational(false);
            anyChange = true;
          }
        } else {
          errors.push(res.reason);
        }
      }

      const chosenSchools = guestSchools.filter((s) => checkedSchoolIds.includes(s.id));
      if (chosenSchools.length > 0) {
        const res = await syncGuestSchoolPlans(
          chosenSchools.map((p) => ({
            id: p.id,
            title: p.title,
            examDate: p.examDate,
            scope: p.scope,
            status: p.status,
          })),
        );
        if (res.ok) {
          const removableIds = selectRemovableGuestSchoolIds(res.results);
          if (removableIds.length > 0) {
            removeGuestSchoolPlansByIds(removableIds);
            const removedSet = new Set(removableIds);
            setSelectedSchoolIds((prev) => prev.filter((id) => !removedSet.has(id)));
            anyChange = true;
          }
          const newQuotaIds = res.results
            .filter((r) => r.status === "skipped_quota")
            .map((r) => r.id);
          const newInvalidIds = res.results
            .filter((r) => r.status === "invalid")
            .map((r) => r.id);
          const newInvalidScopeIds = res.results
            .filter((r) => r.status === "invalid_scope")
            .map((r) => r.id);
          if (newQuotaIds.length > 0) {
            setQuotaSkippedIds((prev) => [...new Set([...prev, ...newQuotaIds])]);
            setSelectedSchoolIds((prev) => prev.filter((id) => !newQuotaIds.includes(id)));
          }
          if (newInvalidIds.length > 0) {
            setInvalidIds((prev) => [...new Set([...prev, ...newInvalidIds])]);
            setSelectedSchoolIds((prev) => prev.filter((id) => !newInvalidIds.includes(id)));
          }
          if (newInvalidScopeIds.length > 0) {
            setInvalidScopeIds((prev) => [...new Set([...prev, ...newInvalidScopeIds])]);
            setSelectedSchoolIds((prev) => prev.filter((id) => !newInvalidScopeIds.includes(id)));
          }
          importedTotal += res.results.filter((r) => r.status === "imported").length;
          duplicateTotal += res.results.filter((r) => r.status === "duplicate").length;
        } else {
          errors.push(res.reason);
        }
      }

      if (errors.length > 0) {
        setErrorMessage(errors.join("；"));
      }
      if (importedTotal > 0) {
        toast(`已加入 ${importedTotal} 個考試目標到你的帳號`);
      } else if (duplicateTotal > 0 && errors.length === 0) {
        toast("所選目標已在帳號中，已清除重複的本機暫存");
      }
      if (anyChange) {
        await viewer.refresh();
        router.refresh();
      }
    } catch {
      setErrorMessage("連線異常，無法加入考試目標，請稍後再試");
    } finally {
      setSubmitting(false);
    }
  };

  const askDelete = (target: DeleteTarget) => {
    setDeleteTarget(target);
    setDeleteOpen(true);
  };
  const confirmDelete = () => {
    setDeleteOpen(false);
    if (deleteTarget.kind === "all") handleDeleteAll();
    else if (deleteTarget.kind === "national") handleDeleteGuestNational();
    else handleDeleteSingleSchool(deleteTarget.id);
  };

  const handleDeleteAll = () => {
    if (submitting) return;
    clearGuestPlan();
    clearGuestSchoolPlans();
    setSelectedNational(false);
    setSelectedSchoolIds([]);
    setQuotaSkippedIds([]);
    setInvalidIds([]);
    setInvalidScopeIds([]);
    setNationalConflict(false);
    setErrorMessage(null);
    toast("已刪除這台裝置上未登入建立的考試目標");
  };

  const handleDeleteGuestNational = () => {
    if (submitting) return;
    clearGuestPlan();
    setSelectedNational(false);
    setNationalConflict(false);
  };

  const handleDeleteSingleSchool = (id: string) => {
    if (submitting) return;
    deleteGuestSchoolPlan(id);
    setSelectedSchoolIds((prev) => prev.filter((item) => item !== id));
    setQuotaSkippedIds((prev) => prev.filter((item) => item !== id));
    setInvalidIds((prev) => prev.filter((item) => item !== id));
    setInvalidScopeIds((prev) => prev.filter((item) => item !== id));
  };

  return (
    <Card
      as="section"
      padding="sm"
      className={cn("space-y-3 text-left", className)}
    >
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-btn bg-blue-light text-blue-deep"
        >
          <BookmarkCheck size={18} />
        </span>
        <div className="min-w-0 space-y-0.5">
          <h2 className="text-ui font-semibold text-ink-strong">
            這台裝置有 {totalCount} 個未登入時建立的考試目標
          </h2>
          <p className="text-meta text-ink-muted">
            勾選屬於你的目標再加入目前帳號（{viewer.displayName ?? "目前帳號"}），未確認前不會匯入
          </p>
        </div>
      </div>

      <ul aria-label="未登入時建立的考試目標" className="divide-y divide-line">
        {guestNational && (
          <li className="py-2 first:pt-0 last:pb-0">
            {hasAccountNationalPlan ? (
              <div className="flex flex-wrap items-start justify-between gap-2 py-1">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-ui font-medium text-ink-strong">
                      {guestNational.title}
                    </span>
                    <Badge tone="blue">國考</Badge>
                    {guestNational.examDate && (
                      <span className="text-meta text-ink-muted tabular-nums">
                        {guestNational.examDate}
                      </span>
                    )}
                  </div>
                  <p className="text-meta text-warning-ink">
                    你的帳號已有國考目標，這筆不會加入
                  </p>
                </div>
                <Button
                  variant="plain"
                  disabled={submitting}
                  onClick={() => askDelete({ kind: "national" })}
                >
                  刪除本機這筆
                </Button>
              </div>
            ) : (
              <Checkbox
                checked={selectedNational}
                disabled={submitting}
                onChange={(e) => setSelectedNational(e.target.checked)}
                label={
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span className="font-medium text-ink-strong">{guestNational.title}</span>
                    <Badge tone="blue">國考</Badge>
                    {guestNational.examDate && (
                      <span className="text-meta text-ink-muted tabular-nums">
                        {guestNational.examDate}
                      </span>
                    )}
                  </span>
                }
              />
            )}
          </li>
        )}

        {guestSchools.map((sp) => {
          const isQuotaSkipped = quotaSkippedIds.includes(sp.id);
          const isInvalid = invalidIds.includes(sp.id);
          const isInvalidScope = invalidScopeIds.includes(sp.id);
          const meta = schoolMetaLabel(sp);
          return (
            <li key={sp.id} className="py-2 first:pt-0 last:pb-0">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <Checkbox
                    checked={checkedSchoolIds.includes(sp.id)}
                    disabled={submitting}
                    onChange={(e) => toggleSchool(sp.id, e.target.checked)}
                    label={
                      <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="font-medium text-ink-strong">{sp.title}</span>
                        <Badge tone="outline">學校考試</Badge>
                        {meta && (
                          <span className="text-meta text-ink-muted tabular-nums">{meta}</span>
                        )}
                      </span>
                    }
                  />
                  {isQuotaSkipped && (
                    <p role="status" className="mt-0.5 pl-7 text-meta text-warning-ink">
                      學校考試最多 12 場，這筆沒有加入
                    </p>
                  )}
                  {isInvalidScope && (
                    <p role="status" className="mt-0.5 pl-7 text-meta text-incorrect-ink">
                      範圍已失效，請重新選擇
                    </p>
                  )}
                  {isInvalid && (
                    <p role="status" className="mt-0.5 pl-7 text-meta text-incorrect-ink">
                      這筆目標格式不完整，無法加入
                    </p>
                  )}
                </div>
                {(isQuotaSkipped || isInvalid || isInvalidScope) && (
                  <Button
                    variant="plain"
                    disabled={submitting}
                    onClick={() => askDelete({ kind: "school", id: sp.id })}
                  >
                    刪除本機這筆
                  </Button>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      {errorMessage && <Notice tone="incorrect">{errorMessage}</Notice>}

      <div className="flex flex-wrap gap-2 pt-1">
        <Button variant="danger" disabled={submitting} onClick={() => askDelete({ kind: "all" })}>
          都不是我的，刪除
        </Button>
        <Button
          variant="primary"
          disabled={selectedTotal === 0 || submitting}
          loading={submitting}
          onClick={() => void handleImport()}
        >
          {submitting ? "加入中…" : "加入我的帳號"}
        </Button>
      </div>

      <Dialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title={deleteTarget.kind === "all" ? "刪除這些考試目標？" : "刪除這筆考試目標？"}
        actions={
          <>
            <Button variant="plain" onClick={() => setDeleteOpen(false)}>
              取消
            </Button>
            <Button variant="danger" onClick={confirmDelete}>
              刪除
            </Button>
          </>
        }
      >
        {deleteTarget.kind === "all"
          ? "會刪掉這台裝置上未登入時建立的所有考試目標，無法復原。已經在你帳號裡的目標不受影響。"
          : "會刪掉這台裝置上未登入時建立的這一筆考試目標，無法復原。已經在你帳號裡的目標不受影響。"}
      </Dialog>
    </Card>
  );
}
