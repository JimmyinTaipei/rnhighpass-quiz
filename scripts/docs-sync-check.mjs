import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { posix } from "node:path";
import { fileURLToPath } from "node:url";

const root = new URL("../", import.meta.url);
const git = (args) => execFileSync("git", ["-c", "core.precomposeUnicode=true", ...args], {
  cwd: fileURLToPath(root),
  encoding: "utf8",
  stdio: ["ignore", "pipe", "pipe"],
  maxBuffer: 16 * 1024 * 1024,
});
const normalize = (path) => posix.normalize(path).normalize("NFC");
const local = (path) => fileURLToPath(root) + path;

function markdownFiles(dir) {
  return readdirSync(local(dir), { withFileTypes: true }).flatMap((entry) => {
    const filename = dir + entry.name;
    if (entry.isDirectory()) return markdownFiles(filename + "/");
    return entry.isFile() && entry.name.endsWith(".md") ? [filename] : [];
  });
}

function changedPaths(args) {
  if (args[0] === "--files" && args.length === 2) {
    return new Set(args[1].split(",").filter(Boolean).map(normalize));
  }
  if (args.length !== 0 && !(args.length === 2 && args[0] === "--base")) {
    throw new Error("用法：node scripts/docs-sync-check.mjs [--base <ref> | --files a,b]");
  }
  const base = args[1] ?? "main";
  const diff = ["diff", "--name-only", "--no-renames", "-z"];
  const paths = [
    git([...diff, base + "...HEAD", "--"]),
    git([...diff, "--cached", "--"]),
    git([...diff, "--"]),
    git(["ls-files", "--others", "--exclude-standard", "-z"]),
  ];
  return new Set(paths.join("").split("\0").filter(Boolean).map(normalize));
}

function scan() {
  const pages = [];
  const problems = [];
  for (const filename of ["docs/網站/", "docs/知識庫/"].flatMap(markdownFiles).sort()) {
    const path = normalize(filename);
    const contents = readFileSync(local(filename), "utf8");
    const source = contents.match(/^> 對應程式：([^\r\n]+)$/m)?.[1];
    if (!source && /(?:^|\/)(?:README|總覽)\.md$/.test(path)) continue;
    if (!source || !/^\x60[^\x60]+\x60(?:、\x60[^\x60]+\x60)*$/.test(source)) {
      problems.push(path + (source ? "：對應程式格式不符" : "：缺少對應程式"));
      continue;
    }
    const sources = Array.from(source.matchAll(/\x60([^\x60]+)\x60/g), ([, key]) => normalize(key));
    for (const key of sources) {
      const stat = !key.startsWith("../") && !posix.isAbsolute(key)
        ? statSync(local(key), { throwIfNoEntry: false })
        : undefined;
      if (!(key.endsWith("/") ? stat?.isDirectory() : stat?.isFile())) {
        problems.push(path + "：路徑不存在或類型不符 " + key);
      }
    }
    const related = contents.match(/^> 改了要連帶更新：([^\r\n]+)$/m)?.[1] ?? "";
    const links = Array.from(related.matchAll(/\[([^\]]+)\]\(([^)]+)\)/g), ([, title, href]) => ({
      title,
      path: normalize(posix.join(posix.dirname(path), href.split("#")[0])),
    }));
    pages.push({ path, sources, links });
  }
  return { pages, problems };
}

try {
  const { pages, problems } = scan();
  for (const problem of problems) console.log(problem);
  console.log("文件對應：共 " + pages.length + " 頁，" + problems.length + " 項需修正");
  const changed = changedPaths(process.argv.slice(2));
  const status = (path) => changed.has(path) ? "已更新" : "待檢查";
  let matches = 0;
  for (const path of [...changed].sort()) {
    const affected = pages.filter(({ sources }) => sources.some((key) =>
      key.endsWith("/") ? path.startsWith(key) : path === key));
    if (affected.length === 0) continue;
    matches += 1;
    console.log(path);
    for (const page of affected) {
      console.log("  " + page.path + "（" + status(page.path) + "）");
      for (const link of page.links) {
        console.log("    連帶更新：" + link.title + " → " + link.path + "（" + status(link.path) + "）");
      }
    }
  }
  if (matches === 0) console.log("這批沒有命中對應程式的改動");
} catch (error) {
  console.log("無法完成文件同步檢查：" + (error.stderr?.trim() || error.message));
}
