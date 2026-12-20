import { spawn } from "node:child_process";
import { once } from "node:events";
import assert from "node:assert/strict";

export async function answerShots(base, cookie, fixture) {
  const id = "105-2_FA_012";
  const target = "#question-" + id;
  const common = `
    const wait=ms=>new Promise(r=>setTimeout(r,ms));
    const get=s=>document.querySelector(s);
    const need=async fn=>{for(let i=0;i<300;i++){if(fn())return fn();await wait(100)}throw Error(String(fn)+" "+location.href)};
    const card=()=>get("${target}");
    const choose=()=>card()?.querySelectorAll('[role=radio]')[1];
    const check=ok=>{if(!ok)throw Error(location.href+" "+card()?.innerText?.slice(-140))};
  `;
  const end = `
    const ids=Array.from(document.querySelectorAll("[id]"),el=>el.id).filter(Boolean);
    check(ids.length===new Set(ids).size);
    check(document.documentElement.scrollWidth<=innerWidth);
    return {...window.measured,hash:location.hash,cards:document.querySelectorAll("[data-chain-id]").length,
      active:document.activeElement.id,storage:Object.keys(localStorage).filter(k=>k.startsWith("answers:outbox:v3:")).length};
  `;
  const jobs = [];
  function shot(name, url, width, code, theme="light") {
    jobs.push({ name: "cr-r3-"+name, url, width, theme, wait: 900,
      evalBefore: "document.cookie="+JSON.stringify(cookie+";path=/"),
      evalAfter: "(async()=>{"+common+code+end+"})()" });
  }
  const quiz = "/chapters/390?view=quiz";
  if (fixture) {
    shot("practice", "/chapters/390", 1440, `
      check(!get("[data-chain-id]"));
      (await need(()=>get("[data-practice]"))).click();
      await need(()=>choose() && !choose().ariaDisabled);
      const peek=[...card().querySelectorAll('button')].find(b=>b.innerText.includes("看這一題"));
      peek.click();await wait(250);peek.click();await wait(100);
      choose().click();choose().click();
      await need(()=>card()?.querySelector('[data-state=incorrect]'));
      await wait(900);
      get("[data-practice]").click();await wait(200);get("[data-practice]").click();
      await wait(150);
      get("a[href*='readFrom=7297']").click();
      await need(()=>location.search.includes("view=quiz") && get("#topic-7297[open]"));
      check(!!card().querySelector('[data-state=incorrect]'));
      history.back();
      await need(()=>get("[data-practice]") && card()?.querySelector('[data-state=incorrect]'));
      card().scrollIntoView({block:"center"});await wait(400);
    `);
    for (const [name, search] of [["legacy","?view=quiz&xchap=1"],["reading","?xchap=1"]]) {
      shot("long-"+name, "/chapters/397"+search+"#question-115-3_FA_013", 1440, `
        const q=await need(()=>get("#question-115-3_FA_013"));
        await need(()=>q.getBoundingClientRect().height>0 && document.activeElement===q);
        const elapsed=performance.now();
        const y=q.getBoundingClientRect().top;
        await wait(1200);
        const delta=q.getBoundingClientRect().top-y;
        check(Math.abs(delta)<12);
        check(document.querySelectorAll("[data-chain-id]").length===240);
        window.measured={elapsed,y,delta};
      `);
    }
  } else {
    shot("focus", "/chapters/390?from=106-1"+target, 1440, `
      await need(()=>choose() && !choose().ariaDisabled);
      check(location.search.includes("focus=${id}"));
      const radios=card().querySelectorAll('[role=radio]');
      radios[0].focus();
      radios[0].dispatchEvent(new KeyboardEvent("keydown",{key:"ArrowDown",bubbles:true}));
      check(document.activeElement===radios[1]);
      choose().click();choose().click();await wait(1200);
      check(!!card().querySelector('[data-state=incorrect]'));
      const toggle=get('button[aria-label="直接顯示答案"]');
      toggle.click();await need(()=>get('button[aria-label="直接顯示答案"][aria-pressed=true]'));
      get('button[aria-label="直接顯示答案"]').click();
      await need(()=>card()?.querySelector('[data-state=incorrect]'));
      check(location.hash==="${target}");
      scrollTo(0,0);await wait(300);
    `);
  }
  shot("cross-360", quiz+"&xchap=1#topic-7302-cross",360,`
    await need(()=>get('#topic-7302-cross[open] #question-105-1_FA_011'));
    check(get('a[href*="/quiz?xchap=1"]') && get('a[href*="/print/questions"][href*="xchap=1"]'));
    document.documentElement.style.fontSize="120%";await wait(300);
  `,"dark");
  shot("peek-390",quiz+target,390,`
    await need(()=>choose() && !choose().ariaDisabled);
    [...card().querySelectorAll('button')].find(b=>b.innerText.includes("看這一題")).click();
    await wait(400);check(!!card().querySelector('[data-state=missed]'));
    card().scrollIntoView({block:"start"});await wait(150);
  `);
  shot("return-430",quiz+"&from=106-1&focus="+id+target,430,`
    await need(card);
    [...document.querySelectorAll('a')].find(a=>a.innerText.includes('回原範圍')).click();
    await need(()=>!card() && !location.search.includes('focus'));
    check(!location.hash && location.search.includes("from=106-1"));
  `,"dark");
  const proc = spawn(process.execPath, ["scripts/shot.mjs","--base",base,"--out","docs/specs/reports","--shots","-"],
    {stdio:["pipe","pipe","inherit"]});
  let output="";
  proc.stdout.on("data", b=>{output+=b;});
  proc.stdin.end(JSON.stringify(fixture ? jobs.slice(0, 3) : jobs));
  const [code] = await once(proc,"exit");
  console.log(output);
  assert.equal(code,0);
  const report=JSON.parse(output);
  assert.deepEqual(report.exceptions, []);
  assert.deepEqual(report.consoleErrors, []);
  for (const shot of report.shots) assert.equal(shot.evalOutput.storage,0);
}
