import assert from "node:assert/strict";
import type * as LoginHintsMod from "../src/lib/login-hints";

const {
  LOGIN_HINT_COPY,
  LOGIN_HINT_MAX_SHOWS,
  claimFirstWrongHintForScope,
  claimLoginHint,
} = (await import(new URL("../src/lib/login-hints.ts", import.meta.url).href)) as typeof LoginHintsMod;

// Mock window.localStorage in Node
const store = new Map<string, string>();
(globalThis as unknown as { window: unknown }).window = {
  localStorage: {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
    clear: () => {
      store.clear();
    },
  },
};

// 1. 結果頁提示最多出現 3 次，第 4 次不再出現
store.clear();
assert.equal(LOGIN_HINT_MAX_SHOWS, 3);
assert.equal(claimLoginHint("result"), true);
assert.equal(claimLoginHint("result"), true);
assert.equal(claimLoginHint("result"), true);
assert.equal(claimLoginHint("result"), false);
assert.deepEqual(JSON.parse(store.get("login_hints:v1")!), { result: 3, wrong: 0 });

// 2. 第一次答錯提示獨立計數，同樣最多 3 次，第 4 次不再出現
assert.equal(claimLoginHint("wrong"), true);
assert.equal(claimLoginHint("wrong"), true);
assert.equal(claimLoginHint("wrong"), true);
assert.equal(claimLoginHint("wrong"), false);
assert.deepEqual(JSON.parse(store.get("login_hints:v1")!), { result: 3, wrong: 3 });

// 3. 同一頁面範圍（scope）內連錯多題只計 1 次，不重複顯示也不耗盡 3 次額度
store.clear();
assert.equal(claimFirstWrongHintForScope("/chapters/412"), true);
assert.equal(claimFirstWrongHintForScope("/chapters/412"), false);
assert.equal(claimFirstWrongHintForScope("/chapters/412"), false);
assert.deepEqual(JSON.parse(store.get("login_hints:v1")!), { result: 0, wrong: 1 });
// 換頁後（scope 2、scope 3）可再各出現 1 次，第 4 個 scope 不再出現
assert.equal(claimFirstWrongHintForScope("/chapters/413"), true);
assert.equal(claimFirstWrongHintForScope("/chapters/414"), true);
assert.equal(claimFirstWrongHintForScope("/chapters/415"), false);
assert.deepEqual(JSON.parse(store.get("login_hints:v1")!), { result: 0, wrong: 3 });

// 4. localStorage 髒資料容錯
store.set("login_hints:v1", "not-json");
assert.equal(claimLoginHint("result"), true);
assert.deepEqual(JSON.parse(store.get("login_hints:v1")!), { result: 1, wrong: 0 });

store.set("login_hints:v1", JSON.stringify({ result: -5, wrong: "bad" }));
assert.equal(claimLoginHint("wrong"), true);
assert.deepEqual(JSON.parse(store.get("login_hints:v1")!), { result: 0, wrong: 1 });

// 5. 文案包含「錯題管理」
assert.ok(LOGIN_HINT_COPY.result.includes("錯題管理"));
assert.ok(LOGIN_HINT_COPY.wrong.includes("錯題管理"));

// 6. H-11：登入狀態未 ready 時不顯示、不消耗額度，也不鎖死同一頁面範圍
store.clear();
assert.equal(claimLoginHint("result", { ready: false }), false);
assert.equal(claimLoginHint("wrong", { ready: false }), false);
assert.equal(claimFirstWrongHintForScope("/learn/heart-failure", { ready: false }), false);
assert.equal(store.get("login_hints:v1"), undefined);
// ready 之後同一頁面範圍仍可正常領取一次
assert.equal(claimFirstWrongHintForScope("/learn/heart-failure", { ready: true }), true);
assert.deepEqual(JSON.parse(store.get("login_hints:v1")!), { result: 0, wrong: 1 });

console.log("ALL login-hints tests passed!");
