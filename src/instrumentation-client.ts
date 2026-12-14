import { handleQuizPop } from "./lib/quiz-history";

// Chrome 對 window 的原生 popstate 按註冊順序呼叫，光用 capture 仍會晚於
// App Router。提前註冊，在沒有練習頁掛載時直接放行。
window.addEventListener("popstate", handleQuizPop, true);
