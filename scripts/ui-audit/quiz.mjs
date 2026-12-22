// 作答：章節刷題（訪客）與模擬考。只在本機作答，不送出留言、回報，不登入。
const QUIZ = "/chapters/390/quiz";
const option = (letter) => `__ui.all('button,[role=radio]').find(n=>new RegExp("^${letter} 選項").test(__ui.text(n)))`;
const place = "__ui.text(__ui.find('select::跳到第幾題')??document.body).match(/第 (\\d+)\\/(\\d+)/)?.slice(1).map(Number)";
const next = (page) => page.click("button::=下一題");
const answered = "__ui.all('button').some(n=>/^詳解$/.test(__ui.text(n)))";

/** 點主要換頁鈕；手機與電腦的位置不同 */
async function goLast(page) {
  const total = (await page.js(place))[1];
  await page.js(`(()=>{const s=__ui.find("select::跳到第幾題");Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,"value").set.call(s,s.options[s.options.length-1].value);s.dispatchEvent(new Event("change",{bubbles:true}))})()`);
  await page.until(`(${place})[0]===${total}`, "跳到最後一題");
  return total;
}

/** 選考科 → 確定 → 訪客提示選不登入 → 等候頁直接開始 */
async function startExam(page, group) {
  await page.goto("/mock-exam/select");
  await page.clickJs(`__ui.all('a[href*="/mock-exam/"]').find(a=>a.pathname.endsWith("/${group}"))`, "考科 " + group);
  await page.until(`location.pathname.endsWith("/${group}")`, "進考場");
  await page.ready();
  await page.waitFor("button::=確定");
  await page.click("button::=確定");
  await page.settle();
  const guest = "[...document.querySelectorAll('dialog[open] button')].find(n=>/不登入|直接|先不|繼續/.test(__ui.text(n)))";
  if (await page.js(`Boolean(${guest})`)) await page.clickJs(guest, "不登入繼續");
  await page.settle();
  if (await page.exists("button::直接開始作答")) await page.click("button::直接開始作答");
  await page.until("/下一題/.test(document.body.innerText)&&/\\d{1,2}:\\d{2}/.test(document.body.innerText)", "開始計時");
  await page.settle();
}

export const cases = [
  {
    name: "選答案、連點、下一題、上一題、跳題",
    async run(page, { check }) {
      await page.goto(QUIZ);
      const stem = "document.querySelector('main').innerText.match(/\\d{3}-\\d-[^\\n]+/)?.[0]";
      const first = await page.js(stem);
      await page.clickJs(option("A"), "選項 A", 2);
      await page.until(answered, "答案揭曉");
      check(await page.js("/正解|答對|答錯/.test(document.querySelector('main').innerText)"), "沒有顯示對錯");
      const state = () => page.js("__ui.all('main button').filter(n=>/^[A-D] 選項/.test(__ui.text(n))).map(n=>(n.dataset.state??'')+(n.getAttribute('aria-pressed')??n.getAttribute('aria-checked')??'')+n.disabled+/正解|你的/.test(n.innerText)).join()");
      const s1 = await state();
      await page.clickJs(option("B"), "揭曉後點 B").catch(() => {});
      await page.sleep(300);
      check((await state()) === s1, "揭曉後還能改答案");
      await next(page);
      await page.until(`(${place})[0]===2`, "到第 2 題");
      check((await page.js(stem)) !== first, "題目沒有換");
      check(!(await page.js(answered)), "第 2 題一開始就顯示答案");
      await page.click("button::=上一題");
      await page.until(`(${place})[0]===1`, "回第 1 題");
      check((await state()) === s1, "回到第 1 題後作答狀態不見了");
      // 連點兩次下一題要到第 3 題，不能跳過或卡住
      await page.click("button::=下一題", { times: 2 });
      await page.sleep(500);
      check([2, 3].includes((await page.js(place))[0]), "連點下一題到了第 " + (await page.js(place))[0] + " 題");
      await goLast(page);
      check((await page.js(stem)) !== first, "跳到最後一題內容沒變");
    },
  },
  {
    name: "不會看答案、作答情形跳題、設定切換",
    async run(page, { check }) {
      await page.goto(QUIZ);
      await page.click("button::不會，看答案");
      await page.until(answered, "看答案");
      await page.click("button::瀏覽作答情形");
      await page.waitFor("dialog[open]");
      await page.settle();
      const cell = "[...document.querySelectorAll('dialog[open] button')].find(n=>/^(第 ?)?7( 題|，|$)/.test(__ui.text(n)))";
      if (check(await page.js(`Boolean(${cell})`), "作答情形沒有第 7 題")) {
        await page.clickJs(cell, "第 7 題");
        await page.until(`(${place})[0]===7`, "跳到第 7 題");
        await page.until("!document.querySelector('dialog[open]')", "作答情形關閉");
        await page.settle();
        const top = await page.js("(()=>{const n=__ui.all('button').find(n=>/^A 選項/.test(__ui.text(n)));return n.getBoundingClientRect().top})()");
        check(top > 60 && top < page.view.height, "跳題後選項不在畫面裡，在 " + Math.round(top));
      }
      await page.click("button::作答設定");
      await page.waitFor("dialog[open]");
      await page.settle();
      await page.clickJs("[...document.querySelectorAll('dialog[open] button,dialog[open] [role=radio]')].find(n=>__ui.text(n)==='交卷後顯示')", "交卷後顯示");
      await page.sleep(500);
      // 有確認框就確認
      await page.js("[...document.querySelectorAll('dialog[open] button')].find(n=>/^(確定|切換|確定切換)$/.test(__ui.text(n)))?.click()");
      await page.sleep(400);
      for (let i = 0; i < 2 && await page.js("Boolean(document.querySelector('dialog[open]'))"); i++) { await page.key("Escape"); await page.sleep(400); }
      await page.clickJs(option("B"), "選項 B");
      await page.sleep(300);
      check(!(await page.js(answered)), "改成交卷後顯示，選完卻揭曉了");
      await page.clickJs(option("C"), "改選 C");
      await page.sleep(300);
      check(!(await page.js(answered)), "交卷前改答案卻揭曉了");
    },
  },
  {
    name: "鍵盤作答", sizes: ["desktop"],
    async run(page, { check }) {
      await page.goto(QUIZ);
      await page.js("document.activeElement?.blur()");
      await page.key("2");
      await page.until(answered, "按 2 選答");
      await page.key("ArrowRight");
      await page.until(`(${place})[0]===2`, "右鍵到第 2 題");
      await page.key("ArrowLeft");
      await page.until(`(${place})[0]===1`, "左鍵回第 1 題");
      await page.key("Enter");
      await page.until(`(${place})[0]===2`, "Enter 到第 2 題");
      await page.key("d");
      await page.until(answered, "按 D 選答");
      await page.key("?", 8);
      await page.waitFor("dialog[open]");
      await page.settle();
      await page.key("ArrowRight");
      await page.sleep(300);
      check((await page.js(place))[0] === 2, "快捷鍵表開著時方向鍵還會換題");
      await page.key("Escape");
      await page.until("!document.querySelector('dialog[open]')", "關閉快捷鍵表");
    },
  },
  {
    name: "交卷、連點交卷、結果頁、離開",
    async run(page, { check }) {
      await page.goto("/chapters/390/quiz?topic=7298");
      const total = (await page.js(place))[1];
      check(total > 0 && total < 30, "只練本節的題數是 " + total);
      await page.clickJs(option("A"), "選項 A");
      await page.until(answered, "揭曉");
      await goLast(page);
      const submit = "__ui.all('button').filter(n=>/交卷|看結果|完成/.test(__ui.text(n))).at(-1)";
      if (!check(await page.js(`Boolean(${submit})`), "最後一題沒有交卷鈕")) return;
      await page.clickJs(submit, "交卷", 2);
      await page.sleep(600);
      const confirm = "[...document.querySelectorAll('dialog[open] button')].find(n=>/^(交卷|確定交卷|仍要交卷|直接交卷|確定)/.test(__ui.text(n)))";
      if (await page.js(`Boolean(${confirm})`)) await page.clickJs(confirm, "確認交卷");
      await page.until("/正確率|答對|結果/.test(document.querySelector('main').innerText)&&!__ui.find('select::跳到第幾題')", "結果頁");
      await page.settle();
      check(!(await page.js("Boolean(document.querySelector('dialog[open]'))")), "結果頁上還有對話框");
      check((await page.js("scrollY")) < 40, "結果頁沒有從最上面開始，scrollY=" + await page.js("scrollY"));
    },
  },
  {
    name: "離開確認：取消留在原題、離開回來源、瀏覽器上一頁也問",
    async run(page, { check }) {
      await page.goto("/chapters/390?view=quiz");
      await page.js("(()=>{const a=__ui.find('a::刷本章');a.scrollIntoView({block:'center'})})()");
      await page.click("a::刷本章");
      await page.until("location.pathname.endsWith('/quiz')", "進作答頁");
      await page.ready();
      await page.clickJs(option("A"), "選項 A");
      await page.until(answered, "揭曉");
      await next(page);
      await page.click("button::=離開");
      await page.waitFor("dialog[open]");
      await page.settle();
      await page.key("Escape");
      await page.until("!document.querySelector('dialog[open]')", "取消離開");
      check((await page.js(place))?.[0] === 2, "取消離開後不在第 2 題");
      await page.js("history.back()");
      await page.sleep(900);
      const asked = await page.js("Boolean(document.querySelector('dialog[open]'))");
      check(asked && await page.js("location.pathname.endsWith('/quiz')"), "瀏覽器上一頁沒有詢問就離開（已作答的內容會不見）");
      if (asked) {
        await page.clickJs("[...document.querySelectorAll('dialog[open] button')].filter(n=>/離開/.test(__ui.text(n))).at(-1)", "確定離開");
        await page.until("location.pathname==='/chapters/390'", "回到章節頁");
        await page.ready();
      }
    },
  },
  {
    name: "模擬考：作答、註記、重新整理續答、提前交卷、結果",
    async run(page, { check }) {
      await startExam(page, "BM");
      const clock = "document.body.innerText.match(/(\\d{1,2}):(\\d{2})/)?.[0]";
      const choice = "__ui.all('input[type=radio][name^=q-]')[0]";
      if (!check(await page.js(`Boolean(${choice})`), "找不到選項：" + await page.js("document.body.innerText.slice(0,300)"))) return;
      await page.clickJs(choice, "選項 A");
      await page.sleep(300);
      const key = await page.js("Object.keys(localStorage).filter(k=>/mock-exam/.test(k)&&/BM/.test(k)&&!/lock|recorded/.test(k))[0]");
      check(key, "作答沒有存在這台裝置");
      const saved = () => page.js(`Object.values(JSON.parse(localStorage.getItem(${JSON.stringify(key)})??"{}").answers??{}).filter(Boolean).length`);
      check((await saved()) === 1, "存下的作答數是 " + await saved());
      await page.clickJs("__ui.all('button').find(n=>__ui.text(n)==='下一題')", "下一題");
      await page.sleep(300);
      await page.reload();
      await page.sleep(600);
      const resume = "__ui.all('button').find(n=>/繼續(作答|先前|考試)?/.test(__ui.text(n)))";
      if (await page.js(`Boolean(${resume})`)) await page.clickJs(resume, "繼續作答");
      await page.until("/下一題/.test(document.body.innerText)", "重新整理後續答");
      check((await saved()) === 1, "重新整理後作答不見");
      check(await page.js(clock), "重新整理後沒有倒數");
      await page.clickJs("__ui.all('button').find(n=>/提前交卷/.test(__ui.text(n)))", "提前交卷");
      await page.waitFor("dialog[open]");
      await page.settle();
      await page.clickJs("[...document.querySelectorAll('dialog[open] button')].find(n=>/確定交卷/.test(__ui.text(n)))", "確定交卷", 2);
      await page.until("/分/.test(document.body.innerText)&&/檢討|成績|及格/.test(document.body.innerText)", "成績頁");
      await page.settle();
      check(!(await page.js("document.querySelector('dialog[open]')?.innerText.includes('交卷')??false")), "成績頁還有交卷框");
      await page.reload();
      check(await page.js("/檢討|成績|及格/.test(document.body.innerText)"), "重新整理後成績不見：" + await page.js("document.body.innerText.slice(0,150)"));
    },
  },
  {
    name: "模擬考：時間到自動交卷", sizes: ["mobile", "desktop"],
    async run(page, { check }) {
      await startExam(page, "FA");
      // 時鐘直接跳到剩 4 秒，和電腦睡眠後醒來一樣（計時器不會跟著跳）
      await page.js("(()=>{const now=Date.now;const jump=60*60*1000-4000;Date.now=()=>now()+jump})()");
      await page.until("/檢討|成績|及格/.test(document.body.innerText)&&!/下一題/.test(document.querySelector('main')?.innerText??'')", "時間到自動交卷", 15000);
      check(!(await page.js("Boolean(document.querySelector('dialog[open]')?.innerText.includes('結束本次應考'))")), "時間到還停在確認框");
    },
  },
];
