// 登入相關：訪客按需要登入的功能時的提示、登入網址帶回原頁、兩個分頁換帳號時私人頁重載。
// 不真的登入：帳號切換用改寫 /api/me 模擬，伺服器畫面仍是訪客，只驗證「有沒有重載、有沒有通知」。
const A = "11111111-1111-4111-8111-111111111111", B = "22222222-2222-4222-8222-222222222222";
const fakeMe = `(()=>{const f=window.fetch;window.fetch=(u,o)=>{const p=new URL(typeof u==="string"?u:u.url,location.href).pathname;
  if(p==="/api/me"){const uid=localStorage.getItem("audit:uid");return Promise.resolve(Response.json(uid?{authStatus:"authenticated",loggedIn:true,userId:uid,displayName:"測試",admin:false,devMode:false,activePlan:null,activeSchoolPlans:[],hasExpiredSchoolPlans:false,hasAnyPlan:false}:{authStatus:"unauthenticated",loggedIn:false,userId:null}))}
  return f(u,o)}})();`;
const loginDialog = "[...document.querySelectorAll('dialog[open],[role=dialog],[role=status],[role=alert],section,main')].find(n=>n.checkVisibility()&&/登入/.test(n.innerText)&&[...n.querySelectorAll('button,a')].some(b=>/登入/.test(b.textContent)))";

export const cases = [
  ...[
    ["收藏這一頁", "/learn/heart-failure", "button::收藏這一頁"],
    ["收藏這一題", "/chapters/390?view=quiz", "button::收藏這一題"],
    ["文章筆記", "/learn/heart-failure", "button::文章筆記"],
    ["章節筆記", "/chapters/390", "button::本章筆記"],
    ["留言", "/chapters/390?view=quiz", "button::=留言"], // 題卡內的頁籤，登入提示在頁籤裡
  ].map(([name, url, spec]) => ({
    name: "訪客按「" + name + "」有登入提示，位置不跑",
    async run(page, { check }) {
      await page.goto(url);
      if (name === "留言") { await page.clickJs("__ui.all('main [data-chain-id] button').find(n=>/^A 選項/.test(__ui.text(n)))", "選項 A"); await page.waitFor(spec); }
      else await page.waitFor(spec); // 登入狀態確認後按鈕才出現
      await page.js(`(()=>{const n=${page.q(spec)};if(__ui.point(n).covered)n.scrollIntoView({block:"center",behavior:"instant"})})()`);
      await page.settle();
      const y = await page.js("scrollY");
      await page.click(spec);
      await page.sleep(900);
      check(await page.js(name === "留言" ? "/登入後可以留言/.test(document.querySelector('main').innerText)" : `Boolean(${loginDialog})`), "沒有看到登入提示");
      check((await page.js("location.pathname")) === url.split("?")[0], "離開了原本的頁面");
      const at = await page.js("scrollY");
      check(Math.abs(at - y) < 3, `捲動位置 ${y} → ${at}`);
      // 登入鈕要帶回原頁（不真的送出）
      const next = await page.js(`(()=>{const b=[...document.querySelectorAll('dialog[open] a,[role=dialog] a')].find(n=>/登入/.test(n.textContent));return b?.href??null})()`);
      if (next) check(decodeURIComponent(next).includes(url.split("?")[0]), "登入連結沒有帶回原頁：" + next);
    },
  })),
  ...[["/exams/114-2/MS", true], ["/diseases/乳癌", true], ["/diseases/乳癌/quiz", true], ["/exams/trends", false], ["/learn/heart-failure", false]].map(([url, reload]) => ({
    name: `兩個分頁：另一頁登出、換帳號 ${url}`, init: fakeMe, sizes: ["desktop"],
    async run(page, { check, browser }) {
      await page.goto("/changelog");
      for (const [how, next] of [["登出", ""], ["換帳號", B]]) {
        await page.js(`localStorage.setItem("audit:uid",${JSON.stringify(A)})`);
        await page.goto(url);
        await page.sleep(500);
        await page.js("window.__same=1");
        const other = await browser.newPage(page.base, { size: "desktop", context: page.context, init: fakeMe });
        await other.goto("/privacy");
        await other.sleep(400);
        await other.js(`localStorage.setItem("audit:uid",${JSON.stringify(next)})`);
        // 和 auth-sync.ts 登出、換帳號時送的訊息相同
        await other.js(`(()=>{const c=new BroadcastChannel("rnhighpass:auth-sync:v1");c.postMessage({type:"uid-changed",prevUserId:${JSON.stringify(A)},nextUserId:${JSON.stringify(next || null)},senderId:"ui-audit",at:Date.now()*1000})})()`);
        await page.sleep(1800);
        const stayed = await page.js("window.__same===1");
        check(stayed !== reload, `${how}：${reload ? "應該整頁重載，畫面還留著前一位的作答狀態" : "不該重載"}`);
        await other.close();
      }
    },
  })),
];
