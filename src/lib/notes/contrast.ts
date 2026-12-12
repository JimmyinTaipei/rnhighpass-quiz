import type { Hex } from "./format";

// 對應 globals.css 的 --color-card。筆記與編輯區均使用 bg-card
export const card = { light: "#FFFFFF", dark: "#181C24" } as const;

function linear(hex: Hex) {
  return [1, 3, 5].map((i) => {
    const x = parseInt(hex.slice(i, i + 2), 16) / 255;
    return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  });
}

function luminance(hex: Hex) {
  const [r, g, b] = linear(hex);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(fg: Hex, bg: Hex) {
  const a = luminance(fg),
    b = luminance(bg);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

function channel(x: number) {
  const value = x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055;
  return Math.round(Math.max(0, Math.min(1, value)) * 255)
    .toString(16)
    .padStart(2, "0");
}

// OKLab 的 a、b 不變即固定 OKLCH 色度與色相。調整 L 等於同時平移三個 LMS 立方根。
// 每一步以裁切、量化後的實際 sRGB 檢查對比。
export function readable(hex: Hex, theme: keyof typeof card): Hex {
  const bg = card[theme];
  if (contrast(hex, bg) >= 4.5) return hex;
  const [r, g, b] = linear(hex);
  const l = Math.cbrt(0.41222147 * r + 0.53633254 * g + 0.05144599 * b);
  const m = Math.cbrt(0.2119035 * r + 0.68069955 * g + 0.10739696 * b);
  const s = Math.cbrt(0.08830246 * r + 0.28171884 * g + 0.6299787 * b);
  let fail = 0,
    pass = theme === "dark" ? 1 : -1;
  let best: Hex = theme === "dark" ? "#FFFFFF" : "#000000";
  for (let i = 0; i < 12; i++) {
    const delta = (fail + pass) / 2;
    const x = (l + delta) ** 3,
      y = (m + delta) ** 3,
      z = (s + delta) ** 3;
    const candidate = ("#" +
      channel(4.07674166 * x - 3.30771159 * y + 0.23096993 * z) +
      channel(-1.268438 * x + 2.6097574 * y - 0.3413194 * z) +
      channel(-0.00419609 * x - 0.70341861 * y + 1.7076147 * z)) as Hex;
    if (contrast(candidate, bg) >= 4.5) {
      best = candidate;
      pass = delta;
    } else fail = delta;
  }
  return best;
}
