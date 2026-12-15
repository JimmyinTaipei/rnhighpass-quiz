"use client";

import { useEffect, useState } from "react";
import { syncAiUsage } from "./usage-actions";
import {
  importKey, legacyKey, legacyUsage, pendingKeys, pendingPrefix,
  type Change, type Increment, type Preference, type Usage,
} from "./usage";

type Update = Preference | Omit<Increment, "id" | "retry">;
type State = { data?: Usage; notice: string };

function prepare(uid: string, update?: Change, saved = false) {
  const changes: { change: Change; key?: string }[] = [];
  try {
    const raw = localStorage.getItem(legacyKey(uid));
    const marker = localStorage.getItem(importKey(uid));
    const data = raw && legacyUsage(raw);
    if (data && marker !== "done") {
      // 先固定這次搬移的識別碼，成功後才標記完成。
      const id = marker || crypto.randomUUID();
      try {
        if (!marker) localStorage.setItem(importKey(uid), id);
        changes.push({ change: { kind: "import", id, data } });
      } catch {
        // 缺少固定識別碼時留到下次搬移，仍要處理既有待送。
      }
    }
    for (const key of pendingKeys(uid)) {
      const id = key.slice(pendingPrefix(uid).length);
      try {
        const { mode, micro } = JSON.parse(localStorage.getItem(key) ?? "");
        const retry = update?.kind !== "add" || id !== update.id;
        changes.push({ key, change: { kind: "add", id, mode, micro, retry } });
      } catch {
        // 損毀項目不影響其他增量
      }
    }
  } catch {
    // 停用儲存也要嘗試直接送出
  }
  if (update && !saved) changes.push({ change: update });
  return changes;
}

async function synchronize(uid: string, update?: Change, saved = false): Promise<State> {
  const changes = prepare(uid, update, saved);
  const warnings: number[] = [];
  const messages: string[] = [];
  let data: Usage | undefined;
  let invalid = false;
  for (const item of changes.length ? changes : [undefined]) {
    const result = await syncAiUsage(uid, item?.change).catch(() => null);
    if (!result?.ok) {
      if (result?.reason === "invalid" && item) {
        invalid = true;
        continue;
      }
      if (update?.kind === "add" && !saved) messages.push("用量未同步，也無法暫存，請檢查瀏覽器儲存權限");
      else if (update && update.kind !== "add") messages.push("設定未儲存，請稍後再試");
      else if (changes.length) messages.push("用量尚未同步，下次開啟或提問時會再試");
      else messages.push("無法讀取帳號的 AI 設定與用量，請稍後再試");
      break;
    }
    data = result.data;
    warnings.push(...result.warnings);
    try {
      if (item?.change.kind === "import") {
        localStorage.setItem(importKey(uid), "done");
        localStorage.removeItem(legacyKey(uid));
      }
      if (item?.key) localStorage.removeItem(item.key);
    } catch {
      messages.push("無法清除本機暫存，請檢查瀏覽器儲存權限");
    }
  }
  if (invalid) messages.push("有一筆用量或設定格式錯誤，未同步");
  if (!data && invalid) {
    const current = await syncAiUsage(uid).catch(() => null);
    if (current?.ok) {
      data = current.data;
      warnings.push(...current.warnings);
    }
  }
  if (warnings.length) messages.unshift("本月估價已達預算的 " + warnings.join("%、") + "%，仍可繼續提問");
  if (!messages.length && update?.kind === "budget") messages.push("已更新預算");
  return { data, notice: messages.join("。") };
}

export function refreshUsage(uid: string, update?: Update) {
  const change = update?.kind === "add" ? { ...update, id: crypto.randomUUID() } : update;
  let saved = false;
  if (change?.kind === "add") {
    // 在等待其他分頁與網路之前先保存，關閉面板仍可補送。
    try {
      localStorage.setItem(pendingPrefix(uid) + change.id, JSON.stringify({ mode: change.mode, micro: change.micro }));
      saved = true;
    } catch {
      // 停用儲存或空間不足，仍嘗試直接寫入
    }
  }
  const run = () => synchronize(uid, change, saved);
  // 同帳號分頁依序搬移及補送；沒有 Web Locks 時由 D1 排除重送。
  return navigator.locks ? navigator.locks.request(pendingPrefix(uid), run) : run();
}

export function useAiUsage(uid: string) {
  const [state, setState] = useState<State>({ notice: "" });
  useEffect(() => {
    let active = true;
    // Strict Mode 首次掛載會立即清理，避免重複搬移或吞掉提醒。
    queueMicrotask(async () => {
      if (active) {
        const result = await refreshUsage(uid);
        if (active) setState(result);
      }
    });
    return () => { active = false; };
  }, [uid]);

  async function updateUsage(change?: Update) {
    if (!change) {
      // 這次回答沒有用量，仍可補送先前的失敗項目。
      try {
        if (!pendingKeys(uid).length) return;
      } catch {
        return;
      }
    }
    const result = await refreshUsage(uid, change);
    setState(prev => ({ data: result.data ?? prev.data, notice: result.notice }));
  }

  return { ...state, updateUsage };
}
