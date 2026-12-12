"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ANSWER_OUTBOX_LOCK_TTL_MS,
  nextLockOwner,
  readStorageLock,
  releaseStorageLock,
  renewStorageLock,
} from "../answer-outbox";

export function useMockExamLock(key: string | null, onAcquired: () => void) {
  const [state, setState] = useState<{ key: string; owns: boolean } | null>(null);
  const ownershipRef = useRef<{ key: string; check: () => boolean; takeOver: () => void } | null>(null);
  const canWrite = useCallback(() => ownershipRef.current?.key === key && ownershipRef.current.check(), [key]);
  const takeOver = () => ownershipRef.current?.takeOver();

  useEffect(() => {
    if (!key) return;
    const owner = nextLockOwner(Date.now());
    let store: Storage | null = null;
    let locks: LockManager | undefined;
    try {
      store = window.localStorage;
    } catch {
      // 保留只有記憶體的考場模式。
    }
    try {
      locks = navigator.locks;
    } catch {
      // 受限環境改用短鎖。
    }

    let stopped = false;
    let owns = false;
    let marked = false;
    let native = false;
    let generation = 0;
    let releaseNative: (() => void) | undefined;

    const lose = () => {
      owns = false;
      releaseNative?.();
      releaseNative = undefined;
      if (!stopped) setState({ key, owns: false });
    };
    const check = () => {
      if (!owns || stopped) return false;
      if (!marked || !store) return true;
      const held = readStorageLock(store, key);
      if (held?.owner === owner && (native || held.expiresAt > Date.now())) return true;
      lose();
      return false;
    };
    const enter = (withWebLock: boolean) => {
      native = withWebLock;
      if (store) {
        try {
          const expiresAt = native ? Number.MAX_SAFE_INTEGER : Date.now() + ANSWER_OUTBOX_LOCK_TTL_MS;
          store.setItem(key, JSON.stringify({ owner, expiresAt }));
          marked = true;
        } catch {
          // 存檔無法落盤時，保留可在本頁完成的作答。
          marked = false;
        }
      }
      owns = true;
      if (!check()) return false;
      onAcquired(); // 接手必須先載入前一個分頁存好的答案。
      setState({ key, owns: true });
      return true;
    };

    const request = (force: boolean) => {
      const ticket = ++generation;
      const shortLock = () => {
        if (stopped || ticket !== generation) return;
        const held = store ? readStorageLock(store, key) : null;
        if (!force && held && held.owner !== owner && held.expiresAt > Date.now()) lose();
        else enter(false);
      };

      if (!locks) {
        shortLock();
        return;
      }
      void locks.request(key, force ? { steal: true } : { ifAvailable: true }, (lock) => {
        if (stopped || ticket !== generation) return;
        if (!lock) {
          lose();
          return;
        }
        if (enter(true)) return new Promise<void>((resolve) => { releaseNative = resolve; });
      }).catch((error: unknown) => {
        if (stopped || ticket !== generation) return;
        if (error instanceof DOMException && error.name === "AbortError") lose();
        else shortLock();
      });
    };

    const release = () => {
      generation += 1;
      lose();
      if (marked && store) releaseStorageLock(store, key, owner);
    };
    const storageChanged = (event: StorageEvent) => {
      if (event.key === key || event.key === null) check();
    };
    const pageShown = (event: PageTransitionEvent) => {
      if (event.persisted) request(false);
    };
    const renew = () => {
      if (!native && marked && store && check()) {
        renewStorageLock(store, key, owner, Date.now() + ANSWER_OUTBOX_LOCK_TTL_MS);
      }
    };

    ownershipRef.current = { key, check, takeOver: () => request(true) };
    request(false);
    window.addEventListener("storage", storageChanged);
    window.addEventListener("pagehide", release);
    window.addEventListener("pageshow", pageShown);
    const heartbeat = window.setInterval(renew, ANSWER_OUTBOX_LOCK_TTL_MS / 3);
    return () => {
      stopped = true;
      ownershipRef.current = null;
      release();
      window.removeEventListener("storage", storageChanged);
      window.removeEventListener("pagehide", release);
      window.removeEventListener("pageshow", pageShown);
      window.clearInterval(heartbeat);
    };
  }, [key, onAcquired]);

  return { ownsLock: state !== null && state.key === key && state.owns, canWrite,
    blocked: state !== null && state.key === key && !state.owns, takeOver };
}
