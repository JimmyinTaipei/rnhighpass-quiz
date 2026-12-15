#!/usr/bin/env node
// C-3 網頁版 Gemini 審查用：依 taxonomy.yml 的 system 把知識頁打包成合併 Markdown
// 用法：node scripts/c3-pack.mjs [system ...]   （不給就全部 19 個）
// 輸出：../c3-審查包/c3-<system>-A.md、-B.md…（repo 外，不進 git）與 索引.md
// 規則：跳過 docs/知識庫/c2-候選清單.md 已審的 95 篇；同一 group 盡量留在同一包；
//       每包上限 MAX_PAGES 篇或 MAX_CHARS 字；frontmatter 只留審查用欄位

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import YAML from 'yaml'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const KB = path.join(ROOT, 'content/knowledge')
const OUT = path.resolve(ROOT, '../c3-審查包')
const MAX_PAGES = 15
const MAX_CHARS = 120_000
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
const index = ['# C-3 審查包索引', '', `產生：${new Date().toISOString().slice(0, 10)}；上限每包 ${MAX_PAGES} 篇／${MAX_CHARS.toLocaleString()} 字`, '',
  '| 系統 | 包 | 篇數 | 字數 | 檔案 |', '| --- | --- | ---: | ---: | --- |']
let total = 0, totalSkip = 0

for (const d of domains) {
  const all = pages.filter((p) => p.system === d.id)
  const skipped = all.filter((p) => c2.has(p.slug))
  const todo = all.filter((p) => !c2.has(p.slug))
  total += todo.length; totalSkip += skipped.length
  // 依 taxonomy 的 group 順序排，沒有 group 的放最後
  const order = (d.groups ?? []).map((g) => g.id)
  const rank = (g) => (order.includes(g) ? order.indexOf(g) : order.length)
  todo.sort((a, b) => rank(a.group) - rank(b.group) || a.rel.localeCompare(b.rel))
  // 以 group 為單位裝箱；單一 group 太大才在組內切
  const units = []
  for (const p of todo) {
    const last = units.at(-1)
    if (last && last.group === p.group) last.pages.push(p)
    else units.push({ group: p.group, pages: [p] })
  }
  const packs = [[]]
  const size = (ps) => ps.reduce((s, p) => s + p.text.length, 0)
  for (const u of units) {
    let cur = packs.at(-1)
    if (cur.length && (cur.length + u.pages.length > MAX_PAGES || size(cur) + size(u.pages) > MAX_CHARS)) packs.push((cur = []))
    for (const p of u.pages) {
      if (cur.length && (cur.length >= MAX_PAGES || size(cur) + p.text.length > MAX_CHARS)) packs.push((cur = []))
      cur.push(p)
    }
  }
  if (!todo.length) { index.push(`| ${d.id} | — | 0 | 0 | 全部已在 C-2 審過（跳過 ${skipped.length}） |`); continue }
  packs.forEach((ps, i) => {
    const label = packs.length > 1 ? `-${String.fromCharCode(65 + i)}` : ''
    const name = `c3-${d.id}${label}.md`
    const head = [`# C-3 審查包：${d.id}（${d.name}）${label ? ` 第 ${label.slice(1)} 包，共 ${packs.length} 包` : ''}`, '',
      `本包 ${ps.length} 篇；本系統共 ${all.length} 篇，已在 C-2 審過而跳過 ${skipped.length} 篇（不在本檔）`, '',
      '本包檔案：', ...ps.map((p) => `- ${p.rel}`), '', '']
    const body = ps.map((p) => p.text).join('\n')
    fs.writeFileSync(path.join(OUT, name), head.join('\n') + body)
    index.push(`| ${d.id} | ${label.slice(1) || '—'} | ${ps.length} | ${size(ps).toLocaleString()} | ${name} |`)
  })
}
index.push('', `合計：待審 ${total} 篇、跳過（C-2 已審）${totalSkip} 篇`)
fs.writeFileSync(path.join(OUT, '索引.md'), index.join('\n') + '\n')
console.log(index.join('\n'))
console.log(`\n輸出到 ${OUT}`)
