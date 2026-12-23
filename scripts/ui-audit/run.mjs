#!/usr/bin/env node
/**
 * 按鍵與跳轉的操作測試（點了之後驗證網址、捲動位置、焦點、開合狀態）。只當訪客，不送留言、回報。
 *
 *   node scripts/ui-audit/run.mjs --base https://<預覽站> [--suite toc,overlays] [--size mobile,desktop]
 *                                 [--case 文字] [--theme dark] [--out <截圖資料夾>] [--jobs 3]
 *
 * 每個案例一行結果；失敗時截圖。有失敗時結束碼為 1。
 */
import path from "node:path";
import { parseArgs } from "node:util";
import { launch } from "./driver.mjs";

const { values: opt } = parseArgs({ options: {
  base: { type: "string", default: "http://localhost:3200" },
  suite: { type: "string", default: "toc,overlays,pages,quiz,account,errors,back" },
  size: { type: "string", default: "mobile,desktop" },
  case: { type: "string", default: "" },
  theme: { type: "string", default: "light" },
  out: { type: "string", default: ".review/ui-audit" },
  jobs: { type: "string", default: "3" },
} });

// next dev 才有的雜訊：本機 D1 沒有 comments 表（留言數回 500）；目錄錨點先展開 <details> 造成的 hydration 提醒
const DEV_NOISE = /status of 500 .*localhost|A tree hydrated but some attributes/;
const local = new URL(opt.base).hostname === "localhost";
// /favicon.ico 是瀏覽器自己要的，網站用 icon.png（低，已記錄）
const realProblems = (page) => page.problems.filter((p) => !/\/favicon\.ico$/.test(p) && !(local && DEV_NOISE.test(p)));

const queue = [];
for (const suite of opt.suite.split(",")) {
  const { cases } = await import(`./${suite}.mjs`);
  for (const item of cases) for (const size of opt.size.split(",")) {
    if (item.sizes && !item.sizes.includes(size)) continue;
    const name = `${suite}｜${item.name}｜${size}`;
    if (opt.case && !name.includes(opt.case)) continue;
    queue.push({ ...item, name, size });
  }
}

// 連結檢查要等每一頁都看完才有名單
const last = queue.filter((item) => item.last);
if (last.length) queue.splice(0, queue.length, ...queue.filter((item) => !item.last));

const browser = await launch();
const total = queue.length + last.length, failures = [];
const started = Date.now();
async function worker(list) {
  for (let item; (item = list.shift());) {
    const from = Date.now();
    const page = await browser.newPage(opt.base, { size: item.size, theme: opt.theme, init: item.init });
    const notes = [];
    // check 記錄不符但繼續，一個案例可以列出多個問題
    const bad = [];
    const check = (ok, message) => { if (!ok) bad.push(message); return ok; };
    try {
      await item.run(page, { check, note: (text) => notes.push(text), browser });
      if (!item.allowErrors) check(!realProblems(page).length, "console 錯誤：" + [...new Set(realProblems(page))].join("；").slice(0, 600));
    } catch (error) {
      bad.push(error.message);
    }
    const seconds = ((Date.now() - from) / 1000).toFixed(1);
    console.log(`${bad.length ? "✗" : "✓"} ${item.name}（${seconds} 秒）${notes.length ? " " + notes.join("；") : ""}`);
    for (const line of bad) console.log("    " + line);
    if (bad.length) {
      failures.push(item.name);
      const file = path.join(opt.out, item.name.replace(/[^\p{L}\p{N}-]+/gu, "-") + ".png");
      await page.shot(file).then(() => console.log("    截圖 " + file)).catch(() => {});
    }
    await page.close();
  }
}
try {
  await Promise.all(Array.from({ length: Number(opt.jobs) }, () => worker(queue)));
  await worker(last);
} finally {
  await browser.close();
}
console.log(`\n${total - failures.length}／${total} 通過，${((Date.now() - started) / 1000).toFixed(0)} 秒`);
process.exit(failures.length || !total ? 1 : 0);
