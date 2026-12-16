#!/usr/bin/env node
// C-3 網頁版 Gemini 審查用：依 taxonomy.yml 的 system 把知識頁打包成合併 Markdown
// 用法：node scripts/c3-pack.mjs [system ...]   （不給就全部 19 個）
// 輸出：../c3-審查包/c3-01.md、c3-02.md…（repo 外，不進 git）與 索引.md
// 規則：跳過 docs/知識庫/c2-候選清單.md 已審的 95 篇；跨系統以篇為單位裝包（依系統、group 排序，同系統大多相鄰）；
//       先算包數再平均分配，每包上限 MAX_PAGES 篇或 MAX_CHARS 字；frontmatter 只留審查用欄位

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import YAML from 'yaml'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const KB = path.join(ROOT, 'content/knowledge')
const OUT = path.resolve(ROOT, '../c3-審查包')
const MAX_PAGES = 15
const MAX_CHARS = 90_000
const KEEP = ['title', 'subtitle', 'system', 'group', 'alsoIn', 'summary', 'references']

const taxonomy = YAML.parse(fs.readFileSync(path.join(KB, 'taxonomy.yml'), 'utf8'))
const c2 = new Set(
  [...fs.readFileSync(path.join(ROOT, 'docs/知識庫/c2-候選清單.md'), 'utf8')
    .matchAll(/^\| \d+ \| [^|]+\| `([^`]+)`/gm)].map((m) => m[1]),
)

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) return e.name.startsWith('_') ? [] : walk(p)
    return e.name.endsWith('.md') && e.name !== 'README.md' ? [p] : []
  })
}

const pages = walk(KB).map((file) => {
  const raw = fs.readFileSync(file, 'utf8')
  const m = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/)
  const fm = m ? YAML.parse(m[1]) : {}
  const slim = Object.fromEntries(KEEP.filter((k) => fm[k] != null).map((k) => [k, fm[k]]))
  const rel = path.relative(ROOT, file)
  const text = `=== FILE: ${rel} ===\n---\n${YAML.stringify(slim).trimEnd()}\n---\n${(m ? m[2] : raw).trim()}\n`
  return { rel, slug: path.basename(file, '.md'), system: fm.system, group: fm.group ?? '', text }
})

const want = process.argv.slice(2)
const domains = taxonomy.domains.filter((d) => !want.length || want.includes(d.id))
fs.mkdirSync(OUT, { recursive: true })

// 全部待審頁照「系統（taxonomy 順序）→ group」排成一列，以篇為單位跨系統裝包：
// 9 萬字與 15 篇是硬上限，包數取最少、各包盡量平均；同系統、同 group 大多相鄰，只有交界處混包
const todo = [], skipped = []
for (const d of domains) {
  const order = (d.groups ?? []).map((g) => g.id)
  const rank = (g) => (order.includes(g) ? order.indexOf(g) : order.length)
  const all = pages.filter((p) => p.system === d.id)
  skipped.push(...all.filter((p) => c2.has(p.slug)))
  todo.push(...all.filter((p) => !c2.has(p.slug)).sort((a, b) => rank(a.group) - rank(b.group) || a.rel.localeCompare(b.rel)))
}
const size = (ps) => ps.reduce((s, p) => s + p.text.length, 0)
// 容量 cap 下逐篇貪婪裝包（超過 cap 或滿 15 篇就換包）
const greedy = (cap) => {
  const out = [[]]
  for (const p of todo) {
    const cur = out.at(-1)
    if (cur.length && (size(cur) + p.text.length > cap || cur.length >= MAX_PAGES)) out.push([p])
    else cur.push(p)
  }
  return out
}
// 先用 9 萬上限求最少包數，再二分找「包數不變下最小的容量」，讓各包大小平均
const fewest = greedy(MAX_CHARS).length
let lo = Math.max(...todo.map((p) => p.text.length)), hi = MAX_CHARS
while (lo < hi) {
  const mid = Math.floor((lo + hi) / 2)
  if (greedy(mid).length <= fewest) hi = mid
  else lo = mid + 1
}
const packs = greedy(lo)

const name = (i) => `c3-${String(i + 1).padStart(2, '0')}.md`
const systems = (ps) => [...new Set(ps.map((p) => p.system))].join('、')
const index = ['# C-3 審查包索引', '',
  `產生：${new Date().toISOString().slice(0, 10)}；跨系統以篇為單位裝包，每包上限 ${MAX_PAGES} 篇／${MAX_CHARS.toLocaleString()} 字`, '',
  '| 包 | 篇數 | 字數 | 系統 |', '| --- | ---: | ---: | --- |']
for (const f of fs.readdirSync(OUT)) if (/^c3-.*\.md$/.test(f)) fs.rmSync(path.join(OUT, f))
packs.forEach((ps, i) => {
  const head = [`# C-3 審查包 ${String(i + 1).padStart(2, '0')}／${packs.length}`, '',
    `本包 ${ps.length} 篇（系統：${systems(ps)}）；C-2 已審過的頁不在審查包裡`, '',
    '本包檔案：', ...ps.map((p) => `- ${p.rel}`), '', '']
  fs.writeFileSync(path.join(OUT, name(i)), head.join('\n') + ps.map((p) => p.text).join('\n'))
  index.push(`| ${name(i)} | ${ps.length} | ${size(ps).toLocaleString()} | ${systems(ps)} |`)
})
index.push('', `合計：${packs.length} 包、待審 ${todo.length} 篇、跳過（C-2 已審）${skipped.length} 篇；平均每包 ${Math.round(size(todo) / packs.length).toLocaleString()} 字`)
fs.writeFileSync(path.join(OUT, '索引.md'), index.join('\n') + '\n')
console.log(index.join('\n'))
console.log(`\n輸出到 ${OUT}`)
