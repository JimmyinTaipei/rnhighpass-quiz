import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export async function linkShots(base, cookie) {
  const evalBefore = cookie.split("; ").map(c => "document.cookie=" + JSON.stringify(c + ";path=/")).join(";");
  const temp = mkdtempSync(join(tmpdir(), "chapter-jumps-"));
  try {
    for (const jump of [false, true]) {
      const jobs = [390, 403].map(id => {
        const key = id === 390 ? "assessment" : "systems";
        const hash = "#cr-" + id + "-section-" + key;
        return {
          url: "/chapters/" + id + "?view=quiz", name: "astra-cr-open-" + id, evalBefore,
          theme: "light", width: 1440, wait: 1500,
          evalAfter: `(async () => {
            const wait = ms => new Promise(r => setTimeout(r, ms));
            const hash = "${hash}";
            const links = [...document.querySelectorAll('details[data-topic] a[href*="#cr-"]')];
            const a = ${jump} ? links.find(el => el.hash === hash) :
              links.find(el => el.parentElement.parentElement.querySelector('details[id$="-knowledge"]'));
            if (!a || !a.textContent.includes("讀本章：")) throw Error("缺章節連結 " + hash + links.map(el=>el.hash));
            for (let el = a; el; el = el.parentElement) if (el.matches("details")) el.open = true;
            const topic = a.closest("details");
            topic.scrollIntoView({block:"start"});
            scrollBy(0, -140);
            await wait(450);
            if (!${jump}) {
              const source = a.parentElement.parentElement.querySelector("details");
              return { closed: !source.open, count: source.querySelectorAll('a[href^="/k/"]').length,
                label: source.querySelector("summary").innerText, top: a.getBoundingClientRect().top };
            }
            a.click();
            for (let i = 0; i < 150 && !document.querySelector(hash); i++) await wait(100);
            await wait(750);
            const target = document.querySelector(hash);
            return { hash: location.hash, top: target?.getBoundingClientRect().top,
              focused: document.activeElement === target, preview: !!document.querySelector("[data-chapter-reading-preview]") };
          })()`,
        };
      });
      const proc = spawn(process.execPath, ["scripts/shot.mjs", "--base", base,
        "--out", jump ? temp : "docs/specs/reports", "--shots", "-"], { stdio: ["pipe", "pipe", "inherit"] });
      let output = "";
      proc.stdout.on("data", chunk => { output += chunk; });
      proc.stdin.end(JSON.stringify(jobs));
      const [code] = await once(proc, "close");
      assert.equal(code, 0);
      const report = JSON.parse(output);
      console.log(report);
      assert.deepEqual(report.exceptions, []);
      for (const { evalOutput: result } of report.shots) {
        console.log(result);
        assert(result.top >= 0 && result.top < 900);
        if (jump) assert(result.focused && result.preview);
        else assert(result.closed && result.count > 0 && result.label.includes("原文出處"));
      }
    }
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}
