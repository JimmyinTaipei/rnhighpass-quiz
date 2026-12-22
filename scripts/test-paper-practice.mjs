// node --test scripts/test-paper-practice.mjs。使用假帳號與本機考卷索引，不連線。
import assert from "node:assert/strict";
import { globSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

const require = createRequire(import.meta.url);
const { build } = require("../" + globSync("node_modules/.pnpm/esbuild@*/node_modules/esbuild")[0]);
const stubs = {
  "@/lib/data": `export const getCurrentUser = async () => fixture.user,
    getQuestionsByIds = async ids => ids.map(id => ({ id })).reverse(),
    getAnswerData = async () => ({ states: [{questionId:"115-3_FA_001", lastCorrect:true}] });`,
  "@/lib/quiz-index-server": "export const getServerQuizIndex = async () => fixture.index;",
  "@/lib/dev-mode": "export const getDevMode = async () => false;",
  "@/lib/knowledge/exam": "export const knowledgeForQuestions = () => ({});",
  "@/components/auth/LoginRequired": "export const LoginRequired = () => '登入';",
  "@/components/quiz/ChapterQuizRunner": "export const ChapterQuizRunner = () => null;",
  "@/components/ui/overlays": "export const Dialog = ({children}) => children, Sheet = Dialog;",
  "@/components/ui/primitives": "export const Button = () => null, FOCUS = '', Card = Button, EmptyState = Button, LinkButton = Button;",
};
const { outputFiles } = await build({
  stdin: {
    contents: `export { default as page, generateMetadata } from "./src/app/(site)/quiz/paper/[paper]/[group]/page";
      export { PaperAttemptDialog } from "./src/components/plan/PaperAttemptDialog";`,
    resolveDir: process.cwd(),
  },
  bundle: true, platform: "node", packages: "external", write: false, jsx: "automatic",
  plugins: [{
    name: "isolated-paper",
    setup(builder) {
      builder.onResolve({ filter: /^@\// }, ({ path }) =>
        Object.hasOwn(stubs, path) ? { path, namespace: "fixture" } : undefined);
      builder.onLoad({ filter: /.*/, namespace: "fixture" }, ({ path }) => ({ contents: stubs[path] }));
    },
  }],
});

function load(user) {
  const mod = { exports: {} };
  new Function("require", "module", "fixture", outputFiles[0].text)(require, mod, {
    user, index: require("../public/quiz-index.json"),
  });
  return mod.exports;
}
const params = { paper: "115-3", group: "FA" };
const full = { params, searchParams: { all: "1" } };

test("寫整卷依登入分流，已有紀錄才提醒重寫，仿真規則不變", () => {
  const { PaperAttemptDialog } = load(null);
  const render = (isLoggedIn, answered) => renderToStaticMarkup(createElement(PaperAttemptDialog, {
    sitting: params.paper, group: params.group, total: 50, isLoggedIn, answered, open: true,
  }));
  const guest = render(false, 0);
  assert.match(guest, /登入後可用/);
  assert.match(guest, /href="\/\?next=%2Fquiz%2Fpaper%2F115-3%2FFA%3Fall%3D1"/);
  assert.doesNotMatch(render(true, 0), /整卷重寫|登入後可用/);
  assert.doesNotMatch(guest, /整卷重寫/);
  const member = render(true, 1);
  assert.match(member, /href="\/quiz\/paper\/115-3\/FA\?all=1"/);
  assert.match(member, /會從第 1 題整卷重寫，作答照常記錄/);
  for (const html of [member, guest]) {
    assert.match(html, /整卷練習/);
    assert.match(html, /仿真國考/);
    assert.match(html, /href="\/mock-exam\/115-3\/FA"/);
    assert.doesNotMatch(html, /不計入作答紀錄|一般作答|可選立即對答/);
    assert.match(html, /計時、考場介面，交卷後才看答案/);
  }
});

test("整卷練習驗登入、標題、原題序與設定，未答題維持分流", async () => {
  assert.equal(renderToStaticMarkup(await load(null).page(full)), "登入");
  const { page, generateMetadata } = load({ id: "local" });
  assert.match((await generateMetadata(full)).title, /整卷練習$/);
  const runner = (await page(full)).props.children.props;
  assert.match(runner.scopeLabel, /整卷練習/);
  assert.equal(runner.forceOriginalOptionOrder, true);
  assert.equal(runner.hideTimer, true);
  assert.equal(runner.questions.length, 50);
  assert.equal(runner.questions[0].id, "115-3_FA_001");
  const other = (await page({ params, searchParams: {} })).props.children.props;
  assert.equal(other.questions.length, 49);
  assert.equal(other.hideTimer, false);
  assert.equal(other.forceOriginalOptionOrder, false);
  assert.doesNotMatch(other.scopeLabel, /整卷練習/);
});
