import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { backgrounds, contrast, readable } from "../src/lib/notes/contrast.ts";

const css = readFileSync("src/app/globals.css", "utf8");
function palette(token) {
  const values = Array.from(css.matchAll(new RegExp("--color-" + token + ": *(#[0-9A-Fa-f]{6});", "g")), m => m[1]);
  assert.equal(values.length, token === "ink" ? 4 : 3);
  assert.equal(values.at(-1), values.at(-2), "跟隨系統深色需一致");
  return { light: values.at(-3), dark: values.at(-1) };
}
for (const key of Object.keys(backgrounds)) {
  const bg = palette("note-bg-" + key);
  for (const mode of ["light", "dark"]) {
    assert.equal(bg[mode], backgrounds[key][mode]);
    const ratios = ["ink", "note-red", "note-blue", "note-green"].map(token => contrast(palette(token)[mode], bg[mode]));
    assert(Math.min(...ratios) >= 4.5);
    let min = Infinity;
    for (let n = 0; n < 4096; n++) {
      const hex = "#" + n.toString(16).padStart(3, "0").replace(/./g, "$&$&");
      min = Math.min(min, contrast(readable(hex, mode, key), bg[mode]));
    }
    assert(min >= 4.5);
    console.log(key, mode, ...[...ratios, min].map(r => r.toFixed(5)));
  }
}

for (const key of ["cream", "mint", "mist", "blush"]) {
  const bg = palette("hl-" + key);
  const ink = [...css.matchAll(/--kb-prose-strong: *(#[0-9A-Fa-f]{6});/g)].map(m => m[1]);
  assert.equal(ink.length, 3);
  assert.equal(ink[1], ink[2]);
  for (const mode of ["light", "dark"]) {
    assert.notEqual(bg[mode], backgrounds[key][mode]);
    const ratio = contrast(ink[mode === "light" ? 0 : 1], bg[mode]);
    assert(ratio >= 4.5);
    console.log("highlight", key, mode, ratio.toFixed(2));
  }
}
