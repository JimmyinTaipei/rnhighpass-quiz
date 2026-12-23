// 考題頁點「讀本章」等連結後返回：要回到考題頁、展開的小節與答案還在、剛點的連結停在原來的位置。
// 還有作答列與刷題設定底部列的位置。
const card = `[...document.querySelectorAll('[data-chain-id]')].filter(n=>n.getClientRects().length)`;
const kinds = {
  小節的讀本章: `a.innerText.includes('讀本章：')`,
  頁首的讀本章: `a.innerText.trim()==='讀本章'`,
  相關知識頁: `/^\\/k\\//.test(a.getAttribute('href'))&&a.closest('[data-chain-id]')`,
  其他章節: `/^\\/chapters\\//.test(a.getAttribute('href'))&&a.closest('[data-chain-id]')`,
};
const links = (kind) => `[...document.querySelectorAll('main a[href]')].filter(a=>a.getClientRects().length&&(${kinds[kind]}))`;
const state = (kind, i) => `(()=>{const a=${links(kind)}[${i}];return{key:location.pathname+location.search+location.hash,
  top:a?Math.round(a.getBoundingClientRect().top):null,height:document.documentElement.scrollHeight,open:document.querySelectorAll('details[data-topic][open]').length,
  answered:${card}.filter(n=>n.querySelector('button[aria-pressed="true"],[aria-checked="true"]')||!n.innerText.includes('看這一題的答案與詳解')).length}})()`;
const topicButton = "看這一題的答案與詳解";

function returnCase(url, kind, how) {
  return {
    name: `考題頁返回：${kind}，${how} ${url}`,
    async run(page, { check, note }) {
      await page.goto(url);
      await page.js("document.querySelectorAll('details[data-topic]').forEach(d=>d.open=true)");
      await page.settle();
      // 從中段開始看答案，直到出現要點的連結
      const total = await page.js(card + ".length");
      const start = Math.floor(total / 2);
      for (let n = 0; n < 25 && (n === 0 || !(await page.js(links(kind) + ".length"))); n++) {
        await page.js(`(()=>{const c=${card}[${start + n}];const b=c&&[...c.querySelectorAll('button')].find(b=>b.innerText.includes('${topicButton}'));b?.click()})()`);
        await page.sleep(120);
      }
      const count = await page.js(links(kind) + ".length");
      if (!count) return note("這一章沒有這種連結");
      const i = Math.floor(count / 2);
      const at = `${links(kind)}[${i}]`;
      // 詳解展開後版面還會變，等位置連續兩次相同才算離開前的位置
      let before;
      for (let n = 0; n < 12; n++) {
        await page.js(`${at}.scrollIntoView({block:'center',behavior:'instant'})`);
        await page.sleep(500);
        const now = await page.js(state(kind, i));
        if (before && now.top === before.top && now.answered === before.answered && now.height === before.height) break;
        before = now;
      }
      await page.clickJs(at, kind);
      await page.until(`location.pathname+location.search+location.hash!==${JSON.stringify(before.key)}`, "換頁", 30000);
      await page.ready();
      await page.sleep(500);
      if (how === "網站返回鍵") await page.clickJs("[...document.querySelectorAll('a,button')].find(n=>n.getClientRects().length&&/^(返回|回到)/.test(__ui.text(n)))", "返回鍵");
      else await page.js("history.back()");
      await page.until(`location.pathname+location.search+location.hash===${JSON.stringify(before.key)}`, "回到考題頁 " + before.key, 15000);
      await page.ready();
      await page.sleep(1200);
      const after = await page.js(state(kind, i));
      check(after.open === before.open, `展開的小節 ${before.open} → ${after.open}`);
      check(after.answered === before.answered && before.answered > 0, `看過答案的題 ${before.answered} → ${after.answered}`);
      check(after.top !== null && Math.abs(after.top - before.top) <= 60, `連結位置 ${before.top} → ${after.top}（頁高 ${before.height} → ${after.height}）`);
      // 使用者一捲就要放手
      const from = await page.js("scrollY"), by = from > 900 ? -500 : 500;
      if (page.view.touch) await page.swipe(by); else await page.wheel(by);
      await page.sleep(500);
      check(Math.abs((await page.js("scrollY")) - from) > 150, "返回後捲動被拉回去");
    },
  };
}

const bar = (sel) => page => page.js(`(()=>{const n=document.querySelector(${JSON.stringify(sel)});if(!n)return null;const r=n.getBoundingClientRect();return{top:Math.round(r.top),bottom:Math.round(r.bottom),left:Math.round(r.left),vh:innerHeight}})()`);
const answerBar = bar(".quiz-answer-bar");

export const cases = [
  ...["", "#topic-7300"].flatMap((hash) => ["瀏覽器返回", "網站返回鍵"].flatMap((how) =>
    ["小節的讀本章", "頁首的讀本章"].map((kind) => returnCase("/chapters/390?view=quiz" + hash, kind, how)))),
  // 面板開著時頁面的返回鍵在暗幕底下，只測瀏覽器返回
  ...["", "#topic-7300"].map((hash) => returnCase("/chapters/390?view=quiz" + hash, "相關知識頁", "瀏覽器返回")),
  returnCase("/chapters/411?view=quiz", "其他章節", "網站返回鍵"),
  returnCase("/chapters/411?view=quiz&xchap=1", "小節的讀本章", "網站返回鍵"),
  {
    name: "讀本章與考題之間不繞圈",
    async run(page, { check }) {
      await page.goto("/subjects/" + encodeURIComponent("05_基護"));
      await page.clickJs("[...document.querySelectorAll('main a[href^=\"/chapters/\"]')].find(a=>a.getClientRects().length&&!a.search.includes('quiz'))", "章節卡");
      await page.until("location.pathname.startsWith('/chapters/')", "章節頁", 30000);
      await page.ready();
      await page.clickJs("[...document.querySelectorAll('main a')].find(a=>a.getClientRects().length&&a.innerText.trim()==='看考題')", "看考題");
      await page.until("location.search.includes('view=quiz')", "看考題", 30000);
      await page.ready();
      const back = "[...document.querySelectorAll('a,button')].find(n=>n.getClientRects().length&&/^(返回|回到)/.test(__ui.text(n)))";
      await page.clickJs(back, "返回鍵");
      await page.until("location.pathname.startsWith('/chapters/')&&!location.search.includes('view=quiz')", "先回讀本章", 15000);
      await page.ready();
      await page.clickJs(back, "返回鍵");
      await page.until("location.pathname.startsWith('/subjects')", "再回科目頁", 15000);
      check(true);
    },
  },
  {
    name: "作答列在 iPad、iPhone 固定在最下方", sizes: ["mobile", "tablet", "landscape", "ipadLandscape", "ipad13"],
    async run(page, { check, note }) {
      await page.goto("/learn/infection-control/quiz");
      await page.until("document.querySelector('.quiz-answer-bar')", "作答列", 30000);
      const seen = [];
      const at = async (when) => {
        const r = await answerBar(page);
        seen.push(r.bottom);
        check(r.bottom === r.vh, `${when}：底部在 ${r.bottom}／${r.vh}`);
      };
      await at("未作答");
      await page.js(`(()=>{const c=${card}[0];[...c.querySelectorAll('button')].find(n=>/^\\(?A/.test(__ui.text(n)))?.click()})()`);
      await page.sleep(700);
      await at("作答後");
      await page.js("scrollTo(0,1e6)");
      await page.sleep(400);
      await at("捲到底");
      const last = await page.js("(()=>{const n=document.querySelector('.quiz-run');const c=[...n.children].filter(x=>!x.matches('.quiz-answer-bar,dialog')&&x.getClientRects().length).at(-1);return Math.round(c.getBoundingClientRect().bottom)})()");
      check(last <= (await answerBar(page)).top + 1, `最後一塊內容的底 ${last} 被作答列蓋住`);
      await page.clickJs("[...document.querySelectorAll('.quiz-answer-bar button')].at(-1)", "下一題");
      await page.sleep(500);
      await at("下一題");
      note(seen.join("、"));
    },
  },
];
