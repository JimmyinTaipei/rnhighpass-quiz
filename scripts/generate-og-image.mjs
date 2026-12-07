#!/usr/bin/env node
/**
 * 產生靜態 Open Graph 分享圖 src/app/opengraph-image.png（1200×630）。
 * 僅使用本機 Google Chrome（headless screenshot）與專案內 src/app/icon.png，
 * 不依賴任何外部圖片或字型網路請求。
 * 執行方式：node scripts/generate-og-image.mjs
 */

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ICON_PATH = path.join(ROOT, "src/app/icon.png");
const OUTPUT_PATH = path.join(ROOT, "src/app/opengraph-image.png");

const WIDTH = 1200;
const HEIGHT = 630;

const DEFAULT_CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Chromium.app/Contents/MacOS/Chromium",
].filter(Boolean);

function findChrome() {
  for (const candidate of DEFAULT_CHROME_CANDIDATES) {
    if (fs.existsSync(candidate)) return candidate;
  }
  return "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
}

function buildSeigaihaSvg() {
  const r = 56;
  const dx = 112;
  const dy = 28;
  const rows = 4;
  const uses = [];
  for (let row = 0; row < rows; row++) {
    const y = r * 0.65 + row * dy;
    const off = row % 2 ? dx / 2 : 0;
    for (let x = -dx + off; x <= WIDTH + dx; x += dx) {
      uses.push(`<use href="#og-scale" x="${x}" y="${y}" />`);
    }
  }
  return `
    <svg class="waves" width="${WIDTH}" height="150" viewBox="0 0 ${WIDTH} 150" aria-hidden="true">
      <defs>
        <g id="og-scale">
          <circle r="${r}" fill="#E6EEF9" stroke="#D8B767" stroke-width="2" />
          <circle r="${r * 0.77}" fill="#F7F8FB" stroke="#B6CCF0" stroke-width="1.8" />
          <circle r="${r * 0.55}" fill="#E6EEF9" stroke="#B6CCF0" stroke-width="1.8" />
          <circle r="${r * 0.33}" fill="#F7F8FB" stroke="#B6CCF0" stroke-width="1.6" />
        </g>
      </defs>
      ${uses.join("")}
    </svg>
  `;
}

function buildHtml(iconDataUrl) {
  return `<!doctype html>
<html lang="zh-Hant">
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: ${WIDTH}px;
    height: ${HEIGHT}px;
    overflow: hidden;
    font-family: "PingFang TC", "Hiragino Sans CNS", "Noto Sans TC", -apple-system, BlinkMacSystemFont, sans-serif;
    -webkit-font-smoothing: antialiased;
  }
  body {
    position: relative;
    background: linear-gradient(155deg, #F7F8FB 0%, #EEF3FB 58%, #E3ECF9 100%);
    color: #26262B;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 44px 52px 64px;
  }
  .waves {
    position: absolute;
    left: 0;
    bottom: -18px;
    opacity: 0.72;
    pointer-events: none;
  }
  .top-bar {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 8px;
    background: linear-gradient(90deg, #EE8B9C 0%, #EB986A 25%, #72B68B 50%, #6592CD 75%, #B481BB 100%);
  }
  .card {
    position: relative;
    z-index: 1;
    width: 100%;
    height: 100%;
    background: rgba(255, 255, 255, 0.94);
    border: 1.5px solid #E3E6EC;
    border-radius: 28px;
    padding: 48px 54px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 44px;
  }
  .left {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    height: 100%;
  }
  .eyebrow {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    align-self: flex-start;
    background: #D7E1F2;
    color: #0E2240;
    font-size: 21px;
    font-weight: 600;
    padding: 8px 18px;
    border-radius: 999px;
    letter-spacing: 0.02em;
  }
  .eyebrow-dot {
    width: 10px;
    height: 10px;
    border-radius: 999px;
    background: #2C5A96;
  }
  .headline {
    margin-top: 22px;
    font-size: 62px;
    font-weight: 700;
    line-height: 1.15;
    letter-spacing: -0.02em;
    color: #2C5A96;
  }
  .subtitle {
    margin-top: 18px;
    font-size: 26px;
    font-weight: 400;
    line-height: 1.5;
    color: #444441;
  }
  .pills {
    margin-top: 26px;
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
  }
  .pill {
    font-size: 19px;
    font-weight: 600;
    padding: 7px 16px;
    border-radius: 10px;
  }
  .pill-bm { background: #FDE8EC; color: #5A1A28; }
  .pill-fa { background: #F9EBE3; color: #5A2A0C; }
  .pill-ms { background: #DAF0E5; color: #1E3F2B; }
  .pill-op { background: #D7E1F2; color: #0E2240; }
  .pill-pc { background: #EADEF4; color: #3C1F45; }
  .footer {
    margin-top: auto;
    padding-top: 22px;
    border-top: 1px solid #E3E6EC;
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 21px;
    color: #6B6B70;
  }
  .domain {
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, monospace;
    font-weight: 600;
    color: #2C5A96;
    letter-spacing: 0.01em;
  }
  .right {
    width: 280px;
    flex-shrink: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
  }
  .emblem-frame {
    width: 268px;
    height: 268px;
    border-radius: 36px;
    background: linear-gradient(180deg, #F1F5FC 0%, #E4EDF9 100%);
    border: 1.5px solid #D7E1F2;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 18px;
  }
  .emblem-frame img {
    width: 100%;
    height: 100%;
    object-fit: contain;
    border-radius: 20px;
  }
</style>
</head>
<body>
  <div class="top-bar"></div>
  ${buildSeigaihaSvg()}
  <div class="card">
    <div class="left">
      <div>
        <div class="eyebrow">
          <span class="eyebrow-dot"></span>
          <span>護理師國考線上刷題與整理</span>
        </div>
        <h1 class="headline">多保命 護理國考題庫</h1>
        <p class="subtitle">分章歷屆考題・知識庫重點整理・比較表與線上測驗</p>
        <div class="pills">
          <span class="pill pill-bm">基礎醫學</span>
          <span class="pill pill-fa">基本護理</span>
          <span class="pill pill-ms">內外科護理</span>
          <span class="pill pill-op">產兒科護理</span>
          <span class="pill pill-pc">精神與社區</span>
        </div>
      </div>
      <div class="footer">
        <span class="domain">quiz.rnhighpass.com</span>
        <span>自動記錄錯題・各章正確率統計</span>
      </div>
    </div>
    <div class="right">
      <div class="emblem-frame">
        <img src="${iconDataUrl}" alt="多保命御守標誌" />
      </div>
    </div>
  </div>
</body>
</html>`;
}

function main() {
  const iconBase64 = fs.readFileSync(ICON_PATH).toString("base64");
  const html = buildHtml(`data:image/png;base64,${iconBase64}`);
  const htmlFile = path.join(os.tmpdir(), `rnhighpass-og-${process.pid}.html`);
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "rnhighpass-og-chrome-"));
  fs.writeFileSync(htmlFile, html, "utf8");

  try {
    execFileSync(
      findChrome(),
      [
        "--headless=new",
        "--no-sandbox",
        "--disable-gpu",
        "--hide-scrollbars",
        "--force-device-scale-factor=1",
        `--window-size=${WIDTH},${HEIGHT}`,
        `--user-data-dir=${userDataDir}`,
        `--screenshot=${OUTPUT_PATH}`,
        `file://${htmlFile}`,
      ],
      { stdio: "pipe", timeout: 30000 },
    );
    const stat = fs.statSync(OUTPUT_PATH);
    console.log(`Generated ${OUTPUT_PATH} (${WIDTH}x${HEIGHT}, ${stat.size} bytes)`);
  } finally {
    try {
      fs.rmSync(htmlFile, { force: true });
      fs.rmSync(userDataDir, { recursive: true, force: true });
    } catch {
      // 忽略暫存清理錯誤
    }
  }
}

main();
