// 404、斷網、伺服器錯誤、載入中、空狀態。錯誤用改寫請求模擬，不影響伺服器。
const text = (page) => page.js("document.body.innerText.replace(/\\s+/g,' ')");

export const cases = [
  ...["/chapters/99999", "/learn/not-a-page", "/tables/not-a-table", "/exams/999-1/MS", "/exams/114-2/XX", "/diseases/不存在的疾病", "/subjects/99_x", "/k/not-a-page", "/nope", "/chapters/390/quiz?topic=1", "/learn/%E0%A4%A"].map((url) => ({
    name: "找不到 " + url, allowErrors: true,
    async run(page, { check, note }) {
      if (url.includes("%E0%A4%A") && page.base.includes("localhost")) return note("next dev 自己回 400，請在預覽站測");
      await page.cdp("Page.navigate", { url: page.base.replace(/\/$/, "") + url });
      await page.sleep(300);
      await page.until("document.readyState==='complete'&&document.body.innerText.length>10", "頁面", 20000);
      await page.settle();
      const body = await text(page);
      note(body.slice(0, 60));
      check(!/Application error|Internal Server Error|digest/i.test(body), "顯示系統錯誤：" + body.slice(0, 120));
      check(/找不到|沒有|無法|錯誤|不正確/.test(body), "沒有說明找不到：" + body.slice(0, 120));
      check(await page.js("__ui.all('a[href],button').length>0"), "沒有可以離開的按鈕");
    },
  })),
  {
    name: "作答中斷網再恢復", allowErrors: true,
    async run(page, { check }) {
      await page.goto("/chapters/390/quiz");
      await page.offline(true);
      const A = "__ui.all('button').find(n=>/^A 選項/.test(__ui.text(n)))";
      await page.clickJs(A, "選項 A");
      await page.until("__ui.all('button').some(n=>__ui.text(n)==='詳解')", "斷網時還能揭曉", 5000);
      await page.click("button::=下一題");
      await page.sleep(400);
      check(await page.js(`Boolean(${A})`), "斷網時不能換題");
      await page.offline(false);
      await page.click("button::=上一題");
      await page.sleep(300);
      check(await page.js("__ui.all('button').some(n=>__ui.text(n)==='詳解')"), "恢復後第 1 題作答不見");
    },
  },
  {
    name: "斷網時換頁有說明，恢復後可用", allowErrors: true,
    async run(page, { check, note }) {
      await page.goto("/subjects");
      await page.offline(true);
      await page.clickJs("__ui.all('main a[href^=\"/subjects/\"]')[4]", "科目");
      await page.sleep(3500);
      const body = await text(page).catch(() => "");
      note(body.slice(0, 70));
      await page.offline(false);
      const retry = "__ui.all('button,a').find(n=>/重試|重新(整理|載入)|再試/.test(__ui.text(n)))";
      if (await page.js(`Boolean(${retry})`).catch(() => false)) await page.clickJs(retry, "重試"); else await page.goto("/subjects");
      await page.sleep(2500);
      check((await text(page)).includes("科"), "恢復後畫面是空的");
    },
  },
  {
    name: "讀本章後段載入失敗，可以重試", allowErrors: true,
    async run(page, { check }) {
      await page.cdp("Network.setBlockedURLs", { urls: ["*chapter-reading*", "*/api/chapter*"] });
      await page.goto("/chapters/465");
      for (let i = 0; i < 6; i++) { await page.js("scrollTo(0,document.documentElement.scrollHeight)"); await page.sleep(300); }
      await page.sleep(1500);
      const retry = "__ui.all('main button').find(n=>/重試|重新|再試/.test(__ui.text(n)))";
      if (!check(await page.js(`Boolean(${retry})`), "載入失敗沒有重試鈕")) return;
      const before = await page.js("document.querySelectorAll('[data-cr-section]').length");
      await page.cdp("Network.setBlockedURLs", { urls: [] });
      await page.clickJs(retry, "重試");
      await page.until(`document.querySelectorAll('[data-cr-section]').length>${before}`, "重試後載入", 15000);
    },
  },
  // 按了才載入的區塊：斷網時只能那一區失敗，已經作答的頁面要留著，恢復後在原地重試
  ...[
    ["留言", "button::=留言", "還沒有留言|登入後可以留言|讀不到留言"],
    ["回報", "button::回報", "回報"],
  ].map(([name, button, ok]) => ({
    name: `斷網時開${name}，不會弄丟作答`, allowErrors: true,
    async run(page, { check }) {
      await page.goto("/chapters/390?view=quiz");
      await page.clickJs("__ui.all('main [data-chain-id] button').find(n=>/^A 選項/.test(__ui.text(n)))", "選項 A");
      const answered = "__ui.all('main [data-chain-id] button').some(n=>/^留言/.test(__ui.text(n)))";
      await page.waitFor("button::=留言");
      await page.offline(true);
      await page.click(button);
      await page.sleep(2500);
      check(await page.js(answered), `斷網時按${name}，整頁換成錯誤畫面：` + (await text(page)).slice(0, 80));
      const failed = await page.js("__ui.all('[role=alert]').some(n=>/載入失敗/.test(__ui.text(n)))");
      await page.offline(false);
      if (failed) {
        await page.click("button::=再試一次");
        await page.sleep(2500);
        check(!(await page.js("__ui.all('[role=alert]').some(n=>/載入失敗/.test(__ui.text(n)))")), "恢復網路後按再試一次還是失敗");
      }
      check(new RegExp(ok).test(await text(page)), `恢復後沒有看到${name}內容`);
      check(await page.js(answered), "恢復後作答不見");
    },
  })),
  ...["/mistakes", "/favorites", "/stats", "/plan", "/quiz/review", "/report", "/quiz/paper/114-2/MS"].map((url) => ({
    name: "訪客看到的說明 " + url,
    async run(page, { check }) {
      await page.goto(url);
      const body = await page.js("document.querySelector('main').innerText");
      check(/登入/.test(body), "沒有說明需要登入：" + body.slice(0, 100));
      check(body.trim().length > 20, "頁面是空的");
    },
  })),
];
