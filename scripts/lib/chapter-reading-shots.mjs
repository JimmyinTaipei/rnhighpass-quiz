import { spawn } from "node:child_process";
import { once } from "node:events";
import assert from "node:assert/strict";

const monitor = `window.writes=[]; window.calls=[];
for (const k of ['setItem','clear','removeItem']) {
  const original=Storage.prototype[k];
  Storage.prototype[k]=function(...args){window.writes.push(k+' '+args[0]);return original.apply(this,args)};
}
const originalFetch=window.fetch;
window.fetch=(url,init)=>{const method=init?.method||url?.method||'GET';
 if(method!=='GET'||String(url).includes('/api/'))window.calls.push(method+' '+String(url).split('?')[0]);
 return originalFetch(url,init)};`;
const common = `const wait=ms=>new Promise(r=>setTimeout(r,ms));
const get=s=>document.querySelector(s);
const need=async s=>{for(let i=0;i<100;i++){if(get(s))return get(s);await wait(100)}throw Error(s)};
const visible=n=>n.getBoundingClientRect().top<innerHeight && n.getBoundingClientRect().bottom>0;
const preview=await need('[data-chapter-reading-preview="ready"]');
if(!preview.innerText.includes('預覽不寫入帳號與本機紀錄'))throw Error('missing label');
`;
const results = `const ids=[...document.querySelectorAll('[id]')].map(n=>n.id).filter(Boolean);
return {writes:window.writes,calls:window.calls,duplicate:ids.filter((id,i)=>ids.indexOf(id)!==i),
 overflow:document.documentElement.scrollWidth>innerWidth,
 tables:document.querySelectorAll('table[data-table-id]').length,
 groups:document.querySelectorAll('section[data-reading-topic]').length,hash:location.hash}`;
const answer = `if(get('article[id^=question-]'))throw Error('mounted before open');
get('[data-practice]').click();
const option=await need('article [role=radio]');
option.click();await wait(100);
const det=await need('article details');if(!det.open){det.querySelector('summary').click();await wait(150);}
get('[data-practice]').click();await wait(80);get('[data-practice]').click();await wait(80);
if(get('[data-practice]').getAttribute('aria-expanded')!=='true')throw Error('not reopened');
if(!get('article [role=status]')||!get('article details[open]'))throw Error('trial');
get('article').scrollIntoView({block:innerWidth<500?'start':'center'});
if(innerWidth<500)scrollBy(0,-106);await wait(200);`;

export async function screenshots(base, cookie) {
  const jobs = [];
  const evalBefore = cookie.split("; ").map(c => 'document.cookie=' + JSON.stringify(c + ";path=/")).join(";");
  for (const id of [390,403]) for (const theme of ["light","dark"]) {
    const section = id === 390 ? "features" : "concept";
    const topic = id === 390 ? 7294 : 7432;
    const last = id === 390 ? "forms" : "mixed-quiz";
    const back = "#cr-" + id + "-section-" + section + "-questions";
    function shot(name, actions, opts = {}) {
      jobs.push({ name: "cr-r3-dev-" + id + "-" + theme + "-" + name, url: "/chapters/" + id, theme,
        evalBefore, evalOnLoad: monitor, evalAfter: "(async()=>{" + common + actions + results + "})()", ...opts });
    }
    shot("full", `get('a[href="#cr-${id}-section-${last}"]').click();
await need('#cr-${id}-section-${last}');await wait(250);
scrollTo(0,0);await wait(250);
get('button[aria-haspopup=dialog][class*=inline-flex]')?.blur();
const btn=[...preview.querySelectorAll('button')].find(b=>b.innerText.includes("放大閱讀"));
btn.click();await wait(200);
if(!get('dialog[open] table')||get('dialog[open] [data-note-grid]'))throw Error('table');
const enlarged=[...document.querySelectorAll('[id]')].map(n=>n.id);
if(new Set(enlarged).size!==enlarged.length)throw Error('duplicate while zoomed');
get('dialog[open] button').click();await wait(150);
for(const a of preview.querySelectorAll('a[href^="#cr-"]'))if(!document.getElementById(a.hash.slice(1)))throw Error('broken anchor '+a.hash);
scrollTo(0,0);await wait(200);`, { full: true });
    shot("answer", answer);
    shot("return", `if(!visible(get('${back}'))) throw Error('return position '+location.hash);`, {
      roundTrip: { click: back + ' a', arrived: `document.querySelector('#topic-${topic}[open]') && location.search.includes('view=quiz')`,
        returned: `document.querySelector('${back}') && location.hash==='${back}'` },
    });
    shot("mobile", "", { width: 390 });
    shot("mobile-answer", answer, { width: 390 });
  }
  jobs.push({ name: "cr-r3-dev-empty", url: "/chapters/391?view=map&previewReading=1", evalBefore,
    evalOnLoad: monitor, evalAfter: `(() => {
      if (!document.querySelector('[data-chapter-reading-preview=empty]')) throw Error('empty');
      ${results}
    })()` });
  const proc = spawn(process.execPath, ["scripts/shot.mjs", "--base", base, "--out", "docs/specs/reports", "--shots", "-"],
    { stdio: ["pipe","pipe","inherit"] });
  let output = "";
  proc.stdout.on("data", b => { output += b; });
  proc.stdin.end(JSON.stringify(jobs));
  const [code] = await once(proc, "exit");
  assert.equal(code, 0);
  const report = JSON.parse(output);
  console.log(output);
  assert.deepEqual(report.exceptions, []);
  assert.deepEqual(report.consoleErrors, []);
  for (const shot of report.shots) {
    const r = shot.evalOutput;
    assert.deepEqual(r.duplicate, []);
    assert(!r.overflow);
    assert.deepEqual(r.writes, []);
    assert(!r.calls.some(c => !c.startsWith("GET /api/chapter-reading/")));
    if (shot.file.includes("-full")) assert.equal(r.tables, shot.file.includes("390") ? 10 : 11);
  }
}
