"use client";

import { useState, useSyncExternalStore, type ReactNode } from "react";
import { Tabs } from "@/components/ui/controls";

export type GuideDevice = "iphone" | "ipad" | "android";

const DEVICES: GuideDevice[] = ["iphone", "ipad", "android"];
const PARAM = "d";

const subscribeNothing = () => () => {};

/** 網址（?d= 或 #iphone）指定的優先；沒有就依裝置判斷；電腦或判斷不出來先給 iPhone */
function detectDevice(): GuideDevice {
  const fromUrl = new URLSearchParams(window.location.search).get(PARAM) ?? window.location.hash.slice(1);
  if ((DEVICES as string[]).includes(fromUrl)) return fromUrl as GuideDevice;
  const ua = navigator.userAgent;
  // iPadOS 的 Safari 預設是「電腦版網站」，UA 寫成 Macintosh，要靠觸控點數分辨
  if (/iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return "ipad";
  if (/iPhone|iPod/.test(ua)) return "iphone";
  if (/Android/.test(ua)) return "android";
  return "iphone";
}

/**
 * 「加到主畫面」說明的裝置分頁籤：iPhone／iPad／Android 三套步驟一次只顯示一套（長清單規則）。
 * 預設依使用者裝置選；手動切換後用 replaceState 把 `?d=` 寫進網址，重新整理或返回會回到同一套。
 */
export function DeviceGuideTabs({ panels }: { panels: Record<GuideDevice, ReactNode> }) {
  // 伺服器與第一次 hydrate 都是 iPhone，hydrate 之後才換成偵測結果，不會有 hydration 不一致
  const detected = useSyncExternalStore(subscribeNothing, detectDevice, () => "iphone" as GuideDevice);
  const [chosen, setChosen] = useState<GuideDevice | null>(null);
  const value = chosen ?? detected;

  const select = (next: GuideDevice) => {
    setChosen(next);
    const url = new URL(window.location.href);
    url.searchParams.set(PARAM, next);
    url.hash = "";
    window.history.replaceState(window.history.state, "", url);
  };

  return (
    <div>
      <Tabs
        label="裝置"
        idPrefix="guide-device"
        value={value}
        onChange={select}
        className="mb-4"
        tabs={[
          { value: "iphone", label: "iPhone（Safari）" },
          { value: "ipad", label: "iPad（Safari）" },
          { value: "android", label: "Android（Chrome）" },
        ]}
      />
      <div role="tabpanel" aria-labelledby={`guide-device-${value}`}>
        {panels[value]}
      </div>
    </div>
  );
}
