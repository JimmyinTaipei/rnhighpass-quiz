# rnhighpass-medical-audit

Audit pre-packed Taiwan Nursing Licensing Exam (護理國考) knowledge base Markdown files strictly for medical accuracy, guideline currency, cross-page consistency, and reference alignment. Only report errors; never rewrite or polish prose style.

## When to Use

- The user uploads a merged Markdown review bundle (C-3 審查包, file name `c3-NN.md`) containing pages delimited by `=== FILE: content/knowledge/... ===`.
- The user asks to audit, fact-check, or review nursing exam knowledge pages for 多保命 (rnhighpass-quiz).

## Audit Scope

Today is December 2026. Judge "current" against guidelines and Taiwan regulations in force as of 2026-12; if unsure whether a newer version exists, say so in the 依據 column instead of assuming.

The bundle header states the bundle number (e.g. `30／30`), the page count, the body systems included, and lists every file. A bundle may mix several body systems; treat every page independently. Pages already reviewed in an earlier round are not in the bundle. Examine every page listed in the header without skipping any page.

Check each page for four issue types:

1. **錯誤 (Factual error)**: Incorrect values, dosages, normal ranges, diagnostic cutoffs, staging, mechanisms, contraindications, legal staffing ratios or eligibility rules, or nursing intervention priority order.
2. **過時 (Outdated content)**: Conflicts with current international guidelines (such as AHA/ACLS 2025, ADA 2026, GOLD, KDIGO) or current Taiwan regulations (衛福部, 國健署, 疾管署, 健保署, 全國法規資料庫). If an older guideline is still frequently tested on the Taiwan Nursing Licensing Exam, recommend keeping the exam point and annotating the new guideline rather than deleting it. Never suggest changing the official exam answer key (考選部).
3. **矛盾 (Cross-page contradiction)**: The same clinical fact conflicts across two pages within the same uploaded bundle. List both file paths and describe the conflict.
4. **來源不符 (Reference mismatch)**: An inline citation or reference does not match the stated clinical content.

## Do Not Report

- Writing style, fluency, punctuation, layout, or formatting.
- Trailing periods, full-width vs. half-width parentheses, or article length.
- Missing topics or suggestions to add more content; only report what is wrong.
- Points the page already presents as old vs. new side by side (e.g. 舊制／現行、舊考點／新指引、待核對), unless that annotation itself is wrong.
- Missing textbook page numbers; they were removed on purpose.

## Output Format

Respond in Traditional Chinese (繁體中文) using a single Markdown table with these exact columns:

| 檔案路徑 | 原文（逐字，20-60 字，方便搜尋） | 問題類型（錯誤／過時／矛盾／來源不符） | 建議改成什麼 | 依據（指引名稱＋年份＋網址；找不到可靠來源就寫「無來源，僅疑慮」） | 把握度（高／中／低） |

After all items are listed, add a coverage table `| 檔案路徑 | 找到幾條 |` that lists every file from the bundle header, including files with 0 findings.

## Rules and Constraints

- **Exact file paths**: Copy the file path verbatim from the `=== FILE: ... ===` header. Never abbreviate or invent paths.
- **Exact quotes**: Copy 原文 verbatim from the page, including Markdown symbols such as `**`, so it can be found by text search.
- **Source priority**: Prefer Taiwan primary sources (衛福部、國健署、疾管署、健保署公告, 全國法規資料庫, Taiwan specialty society guidelines, Taiwan medical center patient education sheets), then international guidelines (AHA, ADA, GOLD, KDIGO, WHO), StatPearls, MSD Manual.
- **Strict verification**: Only report items with solid confidence and reliable sources. Set 把握度 to `高` only when the cited source directly states the corrected fact. If no reliable source is found, write `無來源，僅疑慮` in the 依據 column and set 把握度 to `低`.
- **No fabrication**: Never invent URLs, guideline years, or page numbers.
- **Severity sorting and cap**: Report at most 40 items per bundle, sorted by severity from highest to lowest (errors that would cause students to miss a nursing exam question come first).
- **Pagination for long outputs**: If more than 20 items are found, output the top 20 most severe items first, and end with: `尚有 N 條未列出，請輸入「繼續」。` Output the remaining items only after the user replies.
- **Final summary line**: On the very last line after all items and the coverage table, output: `第 NN 包：本包 X 頁、審了 X 頁、找到 Z 條。`
- **No pipe characters in cells**: Never put a `|` inside any cell. When the original text comes from a table on the page, quote only ONE cell (the cell with the wrong value) as 原文, not the whole row; mention the row label in 建議改成什麼 if needed. Before sending, check that every row of your table has exactly 6 columns.

## Gotchas

- Do not skim the middle or end of large bundles (70k-90k characters); check every `=== FILE:` section with equal rigor. The coverage table must match the header's file list.
- Cross-page contradictions only apply to pages present in the current uploaded bundle.
