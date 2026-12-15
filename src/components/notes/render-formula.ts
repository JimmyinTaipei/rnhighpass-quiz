import { render } from "katex";
import "katex/dist/katex.min.css";
import "./formula.css";

// 先在離線節點排版，語法錯誤保留含分隔符的原文。禁止外部資源與 HTML 指令。
export function renderFormula(el: HTMLElement, tex: string, displayMode: boolean) {
  const output = document.createElement("span");
  render(tex, output, {
    displayMode, throwOnError: false, trust: false, strict: "error",
    errorColor: "currentColor", maxExpand: 500, maxSize: 10,
  });
  if (!output.querySelector('.katex-error, [mathcolor="currentColor"]')) el.replaceChildren(...output.childNodes);
}
