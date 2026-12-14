// 先開 3400，執行 node scripts/test-fix-core-1.mjs。使用 shot.mjs 的獨立 Chrome、假帳號及訪客。
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";

const dir = "public/content-data/papers";
const scans = readdirSync(dir).flatMap((file) => JSON.parse(readFileSync(`${dir}/${file}`, "utf8")).questions)
  .filter((q) => q.images.length && ![q.option_a, q.option_b, q.option_c, q.option_d].some(Boolean));
assert.equal(scans.length, 10);
assert.ok(scans.some((q) => q.id === "115-1_OP_013"));

const preview = "/dev/quiz?chapter=435&demo-login=1";
const countWrites = `
  const originalFetch = window.fetch;
  window.fetch = (url, init) => {
    if (init?.method === "POST" && String(init.body).includes("selectedOption")) {
      sessionStorage.writes = String(Number(sessionStorage.writes || 0) + 1);
    }
    return originalFetch(url, init);
  };
`;
const helpers = `
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  const check = (ok, msg) => { if (!ok) throw new Error(msg) };
  const snapshot = () => JSON.parse(localStorage.getItem("quiz:resume:v2:dev-demo"));
  const events = () => Object.keys(localStorage).filter(k => k.startsWith("answers:outbox:v3:dev-demo:"));
  const button = (text, parent = document) => [...parent.querySelectorAll("button")].find(b => b.innerText.trim() === text);
`;

// 模擬已傳送、佇列清空後重新進入，不能靠 outbox 還在才擋掉重送。
const back = {
  name: "fix-core-1-back", url: preview, clearLs: true, wait: 8000,
  evalOnLoad: countWrites + `window.addEventListener("load", async () => {
    ${helpers}
    await wait(1400);
    if (location.search.includes("resume=")) {
      history.back();
      return;
    }
    if (sessionStorage.originalEvent) return;
    document.querySelector('[role="radio"]').click();
    await wait(500);
    document.querySelector('[aria-label="錯題原因標記"] button').click();
    await wait(900);
    const [key] = events();
    check(key && events().length === 1, "應只有一個作答事件");
    sessionStorage.originalEvent = key;
    localStorage.removeItem(key);
    location.reload();
  }, {once: true})`,
  evalAfter: `(async () => {
    ${helpers}
    const dialog = () => document.querySelector("dialog[open]");
    check(dialog()?.innerText.includes("要離開這次練習嗎"), "重整返回後應停在離開確認");
    button("繼續作答", dialog()).click();
    await wait(400);
    document.dispatchEvent(new KeyboardEvent("keydown", {key:"D", bubbles:true}));
    await wait(300);
    const saved = snapshot();
    const row = saved.answers[saved.questionIds[0]];
    check(row.rec && row.f === "A" && row.m && sessionStorage.originalEvent.endsWith(":" + row.at), "答案、時間或錯因改變");
    check(location.search.includes("resume=" + saved.roundId) && !events().length && sessionStorage.writes === "1", "同輪重送");
    check(document.querySelector('[aria-label="錯題原因標記"] [aria-pressed=true]'), "錯因未還原");
    history.back();
    await wait(700);
    check(dialog()?.innerText.includes("要離開這次練習嗎"), "第二次返回失效");
    return "重整、返回、取消、再按鍵與再次返回通過";
  })()`,
};

const submit = {
  name: "fix-core-1-submit", url: preview, clearLs: true, ls: { "prefs:v1": { feedback: "end" } },
  evalBefore: 'sessionStorage.removeItem("writes")',
  evalOnLoad: countWrites,
  evalAfter: `(async () => {
    ${helpers}
    document.querySelector('[role="radio"]').click();
    await wait(300);
    check(!events().length, "尚未交卷卻已送出");
    document.querySelector('[aria-label="瀏覽作答情形"]').click();
    await wait(300);
    button("交卷", document.querySelector("dialog[open]")).click();
    await wait(500);
    const confirm = button("交卷", document.querySelector("dialog[open]"));
    confirm.click();
    confirm.click();
    await wait(800);
    check(snapshot().complete && events().length === 1 && sessionStorage.writes === "1", "雙擊交卷重複或未寫入");
    return "連點交卷只保留一筆事件";
  })()`,
};

const print = {
  name: "fix-core-1-print", url: "/print/questions?source=ids&ans=none&ids=" + scans.map(q => q.id).join(","),
  evalAfter: `(() => {
    const cards = [...document.querySelectorAll("article")];
    if (cards.length !== 10 || cards.some(card =>
      !card.querySelector("img")?.naturalWidth ||
      [...card.querySelectorAll("li")].map(li => li.innerText.trim()).join("") !== "(A)(B)(C)(D)"
    )) throw new Error("列印缺圖或缺選項");
    return "10 題列印均有圖和四個字母";
  })()`,
};

const scan = {
  name: "fix-core-1-key", url: "/dev/quiz?chapter=435&q=24", clearLs: true,
  ls: { "prefs:v1": { feedback: "end", shuffleOptions: true, timer: true } },
  evalAfter: `(async () => {
    ${helpers}
    const card = document.querySelector('[data-chain-id="115-1_OP_013"]');
    const radios = [...card.querySelectorAll('[role="radio"]')];
    check(radios.length === 4 && card.querySelector("img")?.naturalWidth, "掃描圖或選項缺漏");
    for (const [i, key] of [..."1234ABCD"].entries()) {
      window.dispatchEvent(new KeyboardEvent("keydown", {key}));
      await wait(100);
      const row = radios[i % 4];
      check(row.innerText.startsWith("(" + "ABCD"[i % 4] + ")") && row.ariaChecked === "true", "快捷鍵 " + key);
    }
    radios[0].click();
    await wait(200);
    check(radios[0].ariaChecked === "true", "無法點選");
    card.querySelector("img").scrollIntoView({block:"start"});
    return "掃描圖點選及 8 個快捷鍵通過";
  })()`,
};

const refresh = {
  name: "fix-core-1-refresh", url: "/?demo-dashboard=1&demo-plan=active", clearLs: true,
  evalOnLoad: `const originalFetch = window.fetch;
    window.fetch = async (...args) => {
      if (String(args[0]?.url ?? args[0]).includes("_rsc")) await new Promise(r => setTimeout(r, 600));
      return originalFetch(...args);
    };`,
  evalAfter: `(async () => {
    ${helpers}
    const ring = () => document.querySelector('[aria-label="國考目標完成進度"]');
    const channel = new BroadcastChannel("rnhighpass:answers-dirty:v1");
    for (const cross of [false, true]) {
      const ts = Date.now();
      if (cross) channel.postMessage({ ts, senderId: "test" });
      else {
        sessionStorage.setItem("answers:dirty-at", String(ts));
        window.dispatchEvent(new Event("answers:saved"));
      }
      await wait(200);
      check(!ring() && document.querySelector('main [class*="animate-pulse"]'), "刷新時未顯示骨架");
      for (let i = 0; i < 100 && !ring(); i++) await wait(100);
      check(ring()?.textContent === "<1%" && Number(sessionStorage["answers:seen:/"]) === ts, "刷新未完成");
    }
    channel.close();
    return "同頁與跨分頁刷新通過";
  })()`,
};

const result = execFileSync(process.execPath, [
  "scripts/shot.mjs", "--base", "http://127.0.0.1:3400", "--out", "docs/specs/reports", "--shots", "-",
], { input: JSON.stringify([back, submit, scan, print, refresh]), encoding: "utf8" });
for (const shot of JSON.parse(result).shots) console.log(shot.evalOutput);
