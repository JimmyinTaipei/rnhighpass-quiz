"use client";

import { permissions } from "@/lib/notes/permissions";
import { useRef, useState, useSyncExternalStore } from "react";
import { useViewer } from "@/components/viewer/ViewerProvider";
import { Button, Card, Checkbox, LinkButton, SectionTitle, TextField } from "@/components/ui/primitives";
import { Segmented } from "@/components/ui/controls";
import { Dialog } from "@/components/ui/overlays";
import { AI_MODELS, price, type Mode } from "@/lib/ai/config";
import { clearKey, keyStatus, storeKey, subscribeKey } from "@/lib/ai/key-store";
import { snapshot, subscribeUsage, summary, updateUsage } from "@/lib/ai/usage";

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
  const data = summary(
    useSyncExternalStore(
      subscribeUsage,
      () => snapshot(uid),
      () => "",
    ),
  );
  const input = useRef<HTMLInputElement>(null);
  const budget = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState("");
  const [notice, setNotice] = useState("");
  const [open, setOpen] = useState<"save" | "read" | null>(null);
  const [accepted, setAccepted] = useState(false);
  const modes: Mode[] = ["fast", "careful"];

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
      <Card as="div" padding="sm" className="space-y-4 text-ui">
        <div className="space-y-2">
          <p className="font-medium text-warning-ink">Google AI Studio 限年滿 18 歲使用。未滿 18 歲（例如五專低年級同學）請勿申請或啟用此功能</p>
          <div className="flex flex-wrap justify-between gap-1">
            <strong>Google AI Studio 金鑰</strong>
            <span className="text-ink-muted">{status ? "••••" + status.slice(-4) : "未設定"}</span>
          </div>
          <LinkButton variant="plain" href="/guide/ai-key">怎麼申請金鑰</LinkButton>
          <TextField
            ref={input}
            type="password"
            label="Google AI Studio 金鑰"
            hideLabel
            autoComplete="off"
            spellCheck={false}
            placeholder={status ? "貼上新金鑰以更換" : "貼上金鑰"}
          />
          <div className="flex flex-wrap items-center justify-between gap-y-3 pt-1">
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
          <p role="status" className="text-blue-deep">
            {message}
          </p>
          <ul className="list-disc space-y-1 pl-5 text-meta text-ink-muted">
            <li>金鑰只存在這台裝置，換裝置要重貼，登出會自動清除。</li>
            <li>金鑰等於你的 Google AI 帳戶鑰匙，請勿貼到群組或截圖分享。懷疑外流請到 Google 刪掉重建。</li>
            <li>綁定信用卡並啟用付費後，快速模式也可能收費。免費額度與價格以 Google 公告為準。</li>
          </ul>
          <Button variant="plain" onClick={() => setOpen("read")}>
            查看 AI 進階功能使用須知
          </Button>
        </div>
        <div className="space-y-2 border-t border-line pt-3">
          <strong>預設回答模式</strong>
          <Segmented
            label="預設回答模式"
            options={modes.map((value) => ({ value, label: AI_MODELS[value].label }))}
            value={data.mode}
            onChange={(mode) => setNotice(updateUsage(uid, { mode }))}
          />
          {modes.map((mode) => (
            <p key={mode} className="text-meta text-ink-muted">
              {AI_MODELS[mode].label} · {AI_MODELS[mode].name}　每問一題大約 NT${price(mode)}
              {mode === "careful" ? "（需啟用付費）" : ""}
            </p>
          ))}
        </div>
        <div className="space-y-2 border-t border-line pt-3">
          <div className="flex flex-wrap justify-between gap-1">
            <strong>本月估價 · {data.month}</strong>
            <strong className="tabular-nums">NT${(data.micro / 1e6).toFixed(2)}</strong>
          </div>
          <p>
            快速 {data.fast} 次 · 仔細 {data.careful} 次
          </p>
          <p className="text-meta text-ink-muted">
            僅統計此帳號在這台裝置取得用量的提問，按台灣月份累計，未扣免費額度或抵用金。實付金額以 Google
            帳單為準。
          </p>
          <div className="flex items-end gap-2">
            <TextField
              key={data.budget}
              ref={budget}
              type="number"
              min={1}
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
                if (!value || !Number.isSafeInteger(value) || value < 1)
                  return setNotice("請輸入大於零的整數");
                setNotice(updateUsage(uid, { budget: value }) || "已更新預算");
              }}
            >
              更新預算
            </Button>
          </div>
          <p className="text-meta text-ink-muted">達 80% 和 100% 時各提醒一次，不會停止提問或扣款。</p>
          <p role="status" className="text-blue-deep">
            {notice}
          </p>
        </div>
      </Card>
      <Dialog
        open={!!open}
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
        <div className="max-h-[55dvh] space-y-3 overflow-y-auto">
          <LinkButton variant="plain" href="/guide/ai-key">怎麼申請金鑰</LinkButton>
          <p>這是選用的進階工具。未滿 18 歲（例如五專低年級同學）請勿申請或啟用。不啟用也能做題、看詳解和寫筆記</p>
          <p>
            請自行管理金鑰、額度和付款。Google
            按專案與用量計費，估價可能低於實付金額。多保命不另收費，也無法個別處理 Google
            帳戶設定、金鑰申請、付款或退款。網站異常仍可回報，請勿附上金鑰。
          </p>
          <p>
            金鑰只存在這台裝置。題目、詳解和提問由瀏覽器直接傳給
            Google，免費服務的內容可能用於產品改善及人工審閱。請勿輸入病人資料、個資或機密。只有你選擇儲存的問答內容會存入網站帳號。
          </p>
          <p>
            AI 可能答錯，請以考選部公布答案為準並核對教材。僅供考試學習，不可用於臨床照護或醫療決策。Google
            可能調整模型、價格或服務。
          </p>
        </div>
        {open === "save" && (
          <Checkbox
            checked={accepted}
            onChange={(e) => setAccepted(e.target.checked)}
            label="我已年滿 18 歲，了解上述事項並自行管理金鑰與費用"
          />
        )}
      </Dialog>
    </section>
  );
}
