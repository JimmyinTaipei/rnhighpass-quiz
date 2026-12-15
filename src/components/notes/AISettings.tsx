"use client";

import { permissions } from "@/lib/notes/permissions";
import { useRef, useState, useSyncExternalStore } from "react";
import { useViewer } from "@/components/viewer/ViewerProvider";
import { Badge, Button, Card, Checkbox, LinkButton, Notice, ProgressBar, SectionTitle, TextField } from "@/components/ui/primitives";
import { Segmented } from "@/components/ui/controls";
import { Dialog } from "@/components/ui/overlays";
import { AI_MODELS, price, type Mode } from "@/lib/ai/config";
import { clearKey, keyStatus, storeKey, subscribeKey } from "@/lib/ai/key-store";
import { MAX_BUDGET, validBudget } from "@/lib/ai/usage";
import { useAiUsage } from "@/lib/ai/usage-sync";

export function AISettings() {
  const viewer = useViewer();
  if (viewer.loading || !viewer.userId || !permissions(viewer).canUseAnyAi) return null;
  return <Settings key={viewer.userId} uid={viewer.userId} />;
}

function Settings({ uid }: { uid: string }) {
  const status = useSyncExternalStore(
    subscribeKey,
    () => keyStatus(uid),
    () => "",
  );
  const { data, notice, updateUsage } = useAiUsage(uid);
  const input = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState("");
  const [open, setOpen] = useState<"save" | "read" | null>(null);
  const [accepted, setAccepted] = useState(false);

  function confirm() {
    if (open !== "save" || !accepted || !input.current) return;
    const ok = storeKey(uid, input.current.value);
    input.current.value = "";
    setMessage(ok ? "已儲存金鑰" : "無法儲存，請確認金鑰格式與瀏覽器儲存權限");
    setOpen(null);
  }
  return (
    <section id="ai" className="mb-6 scroll-mt-20">
      <SectionTitle className="px-1">AI 問答（用你自己的 Google 金鑰）</SectionTitle>
      <Card as="div" padding="sm" className="divide-y divide-line text-ui">
        {/* 1. 金鑰狀態與操作 */}
        <div className="space-y-3 pb-4">
          <Notice tone="warning">
            Google AI Studio 限年滿 18 歲使用。未滿 18 歲（例如五專低年級同學）請勿申請或啟用此功能
          </Notice>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <strong className="text-ink-strong">Google AI Studio 金鑰</strong>
            <Badge tone={status ? "correct" : "neutral"} className="tabular-nums">
              {status ? `已設定 · ••••${status.slice(-4)}` : "未設定"}
            </Badge>
          </div>
          <TextField
            ref={input}
            type="password"
            label="Google AI Studio 金鑰"
            hideLabel
            autoComplete="off"
            spellCheck={false}
            placeholder={status ? "貼上新金鑰以更換" : "貼上金鑰"}
          />
          <div className="flex flex-wrap items-center justify-between gap-3 pt-0.5">
            <Button
              variant="danger"
              disabled={!status}
              onClick={() => {
                if (input.current) input.current.value = "";
                setMessage(clearKey() ? "已清除金鑰" : "清除失敗，請檢查瀏覽器設定");
              }}
            >
              清除金鑰
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                if (!input.current?.value.trim()) return setMessage("請先貼上金鑰");
                setAccepted(false);
                setOpen("save");
              }}
            >
              儲存金鑰
            </Button>
          </div>
          {message && (
            <p role="status" className="text-meta font-medium text-blue-deep">
              {message}
            </p>
          )}
          <ul className="list-disc space-y-1 pl-5 text-meta text-ink-muted">
            <li>金鑰只存在這台裝置，換裝置要重貼，登出會自動清除</li>
            <li>金鑰等於你的 Google AI 帳戶鑰匙，請勿貼到群組或截圖分享；懷疑外流請到 Google 刪掉重建</li>
            <li>綁定信用卡並啟用付費後，快速模式也可能收費；免費額度與價格以 Google 公告為準</li>
          </ul>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <LinkButton variant="plain" href="/guide/ai-key">
              怎麼申請金鑰
            </LinkButton>
            <Button variant="plain" onClick={() => setOpen("read")}>
              查看 AI 進階功能使用須知
            </Button>
          </div>
        </div>

        {data ? (
          <UsageSettings data={data} notice={notice} updateUsage={updateUsage} />
        ) : (
          <p role="status" className="pt-4 text-meta text-ink-muted">{notice || "讀取帳號用量中…"}</p>
        )}
      </Card>
      <Dialog
        open={!!open}
        size="lg"
        title="AI 進階功能使用須知"
        onClose={() => setOpen(null)}
        actions={
          <>
            <Button variant="plain" onClick={() => setOpen(null)}>
              {open === "save" ? "暫不使用" : "關閉"}
            </Button>
            {open === "save" && (
              <Button variant="primary" disabled={!accepted} onClick={confirm}>
                同意並啟用
              </Button>
            )}
          </>
        }
      >
        <div className="max-h-[55dvh] space-y-3 overflow-y-auto pr-1">
          <LinkButton variant="plain" href="/guide/ai-key">
            怎麼申請金鑰
          </LinkButton>
          <ul className="list-disc space-y-2.5 pl-5 leading-relaxed">
            <li>
              <strong className="text-ink-strong">使用資格與定位：</strong>
              這是選用的進階工具。未滿 18 歲（例如五專低年級同學）請勿申請或啟用。不啟用也能做題、看詳解和寫筆記
            </li>
            <li>
              <strong className="text-ink-strong">金鑰管理與計費：</strong>
              請自行管理金鑰、額度和付款。Google 按專案與用量計費，估價可能低於實付金額。多保命不另收費，也無法個別處理 Google 帳戶設定、金鑰申請、付款或退款。網站異常仍可回報，請勿附上金鑰
            </li>
            <li>
              <strong className="text-ink-strong">隱私與資料傳送：</strong>
              金鑰只存在這台裝置。題目、詳解和提問由瀏覽器直接傳給 Google，免費服務的內容可能用於產品改善及人工審閱。請勿輸入病人資料、個資或機密。只有你選擇儲存的問答內容會存入網站帳號
            </li>
            <li>
              <strong className="text-ink-strong">免責與服務變動：</strong>
              AI 可能答錯，請以考選部公布答案為準並核對教材。僅供考試學習，不可用於臨床照護或醫療決策。Google 可能調整模型、價格或服務
            </li>
          </ul>
        </div>
        {open === "save" && (
          <div className="mt-3">
            <Checkbox
              checked={accepted}
              onChange={(e) => setAccepted(e.target.checked)}
              label="我已年滿 18 歲，了解上述事項並自行管理金鑰與費用"
            />
          </div>
        )}
      </Dialog>
    </section>
  );
}

function UsageSettings({ data, notice, updateUsage }: {
  data: NonNullable<ReturnType<typeof useAiUsage>["data"]>;
  notice: string;
  updateUsage: ReturnType<typeof useAiUsage>["updateUsage"];
}) {
  const budget = useRef<HTMLInputElement>(null);
  const [validation, setValidation] = useState("");
  const modes: Mode[] = ["fast", "careful"];
  const spent = data.micro / 1e6;
  const ratio = data.budget > 0 ? spent / data.budget : 0;
  const percent = Math.round(ratio * 100);
  const budgetTone = ratio >= 1 ? "incorrect" : ratio >= 0.8 ? "warning" : "blue";
  const percentTextClass =
    ratio >= 1 ? "text-incorrect-ink" : ratio >= 0.8 ? "text-warning-ink" : "text-ink-muted";

  return (
    <>
      {/* 2. 預設回答模式與單價／預估時間 */}
      <div className="space-y-3 py-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <strong className="text-ink-strong">預設回答模式</strong>
          <Segmented
            label="預設回答模式"
            options={modes.map((value) => ({ value, label: AI_MODELS[value].label }))}
            value={data.mode}
            onChange={(mode) => {
              setValidation("");
              void updateUsage({ kind: "mode", mode });
            }}
          />
        </div>
        <div className="space-y-1.5 rounded-btn bg-inset p-3 text-meta">
          {modes.map((mode) => {
            const active = data.mode === mode;
            return (
              <p
                key={mode}
                className={
                  active ? "font-medium text-ink-strong" : "text-ink-muted"
                }
              >
                <span>
                  {AI_MODELS[mode].label} · {AI_MODELS[mode].name}
                </span>
                <span className="ml-2 tabular-nums">
                  約 NT${price(mode)}／題 · 約 {AI_MODELS[mode].estimatedSeconds} 秒
                </span>
                {mode === "careful" && (
                  <span className="ml-1 text-ink-muted">（需啟用付費）</span>
                )}
              </p>
            );
          })}
        </div>
      </div>

      {/* 3. 本月估價與提醒預算 */}
      <div className="space-y-3 pt-4">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <div>
            <strong className="text-ink-strong">本月估價 · {data.month}</strong>
            <p className="mt-0.5 text-meta text-ink-muted tabular-nums">
              快速 {data.fast} 次 · 仔細 {data.careful} 次
            </p>
          </div>
          <div className="text-right tabular-nums">
            <strong className="text-title font-semibold text-ink-strong">
              NT${spent.toFixed(2)}
            </strong>
            <span className="ml-1 text-ui text-ink-muted">
              / NT${data.budget}
            </span>
            <span className={`ml-2 text-meta font-medium ${percentTextClass}`}>
              （{percent}%）
            </span>
          </div>
        </div>
        <ProgressBar
          value={spent}
          max={data.budget}
          tone={budgetTone}
          label={`本月估價 NT$${spent.toFixed(2)}，每月提醒預算 NT$${data.budget}`}
        />
        <p className="text-meta text-ink-muted">
          此帳號的用量與預算會跨裝置同步，按台灣月份累計。依牌價估算，非實際帳單，未扣免費額度或抵用金。實付金額以 Google 帳單為準
        </p>
        <div className="flex items-end gap-2">
          <TextField
            key={data.budget}
            ref={budget}
            type="number"
            min={1}
            max={MAX_BUDGET}
            step={1}
            label="每月提醒預算（NT$）"
            defaultValue={data.budget}
            className="min-w-0 flex-1"
          />
          <Button
            variant="gray"
            className="mb-1.5"
            onClick={() => {
              const value = budget.current?.valueAsNumber;
              if (!value || !validBudget(value)) return setValidation("請輸入 1 到 1,000,000 的整數");
              setValidation("");
              void updateUsage({ kind: "budget", budget: value });
            }}
          >
            更新預算
          </Button>
        </div>
        <p className="text-meta text-ink-muted">達 80% 和 100% 時各提醒一次，不會停止提問或扣款</p>
        {(validation || notice) && (
          <p role="status" className="text-meta font-medium text-blue-deep">
            {validation || notice}
          </p>
        )}
      </div>
    </>
  );
}
