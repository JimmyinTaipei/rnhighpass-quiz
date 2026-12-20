import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import { toJsxRuntime, type Components } from "hast-util-to-jsx-runtime";
import type { Root } from "hast";

// 只轉換 HAST，文章與章節分別注入連結、表格和工具。
export function renderContent(root: Root, components: Components) {
  return toJsxRuntime(root, { Fragment, jsx, jsxs, components });
}
