# B-3 回報：章節小節 → 知識頁段落對照

- 分支：`b-3-section-map`（worktree：`../rnhighpass-quiz-s1`，基於 `main` `76cb408`）
- 範圍：建立章節小節（H2／獨立 H3）→ 知識頁正文段落（`slug#anchor`）對照腳本與人工覆寫機制；考點總覽與題目檢視改為段落連結、點擊開知識面板並定位到該段；無段落時自動退回整篇知識頁膠囊。不寫 migration、不動正式資料庫。

---

## 一、改了哪些檔

### 新增檔案
- `scripts/chapter-section-map.mjs`：離線比對腳本，將 `chapter-outline.json` 全站 789 個有題小節（H2 與獨立 H3）的題目對到 `question-slots.json`／`question-map.json` 的正文段落（排除 `#questions` 與 `綜合考題` 子段、將併入摘要的 `#exam-points` 正規化為 `#summary`），合併並驗證人工覆寫後輸出 `chapter-section-map.json`。
- `content/knowledge/chapter-section-overrides.json`：27 個小節的人工段落覆寫（3 節原 0 題命中、21 節原 1 題命中修正／補遺、3 節因知識頁綜合考題子段遮蔽而補主段）。
- `src/data/knowledge/chapter-section-map.json`：建置輸出之章節小節 → 知識頁段落對照表（789 節，844.6 KB，格式 `{ "<章節全名 > H2(> H3)>": [{ slug, anchor, title, count }] }`）。
- `docs/specs/c1/unmapped.md`：機械比對 0 題（4 節）與 1 題（50 節）之完整人工檢視紀錄、3 節綜合考題遮蔽補齊紀錄，以及檔尾 6 節待使用者確認清單。
- `src/components/reading/SectionLinks.tsx`：共用的段落連結元件（只用 UI system token），提供考點總覽的 `ChapterSectionList`（「讀這幾段：〈知識頁名 › 段落名〉相關 N 題」，最多 5 段＋「還有 N 段」原生收合）與題目檢視的 `TopicSectionLinks`（「本節重點：…」），無段落時兩者皆退回整篇知識頁膠囊。
- `docs/specs/round-1206/b3-*.png`（8 張，電腦版 1440×900）：五考科淺色與深色模式驗收截圖。

### 修改檔案
- `src/lib/knowledge/chapter-map.ts`：載入 `chapter-section-map.json`，在 `MapBlock` 新增 `sections: MapSection[]`，並提供 `topicKnowledgeFor()` 給題目檢視取用（附整篇 `articles` fallback）。
- `src/lib/question-sets.ts`：新增 `relatedSectionCountText()`（「相關 N 題」），遵守 UI 規範第三條不於元件內手拼題數文字。
- `src/components/reading/ChapterMap.tsx`：改用 `ChapterSectionList` 顯示「讀這幾段」與整篇退回膠囊；移除不再使用的整篇 `ReferenceArticles` 區塊，並以 UI token 統一小節底色與考頻圓點底色。
- `src/components/reading/TopicSection.tsx`：新增 `topicKnowledge` prop，於展開後的小節內容最上方（標題下一列）顯示 `TopicSectionLinks`（「本節重點：…」）。
- `src/app/(site)/chapters/[chapterId]/page.tsx`：計算 `topicKnowledgeFor(chapter.full_title)` 並傳入 `TopicSection`。
- `src/components/learn/KnowledgePanel.tsx`：於面板捲動容器加上 `data-panel-scroll=""`，供 `ArticleShell` 精準定位面板內部捲動。
- `src/components/learn/ArticleShell.tsx`：強化 panel 模式的錨點定位——同時支援 `?s=<anchor>` 與 `/k/<slug>#<anchor>`、將 `#exam-points` 導向 `#summary`、展開收合祖先並等待兩幀後直接捲動 `[data-panel-scroll]`（首次開啟採瞬移定位、不捲動底下章節頁）並觸發 `data-flash` 高亮。
- `src/app/(site)/@panel/(.)k/[slug]/page.tsx`：將 `fullHref` 中的 `section` 以 `encodeURIComponent` 編碼，與 `/k/[slug]/page.tsx` 一致。

---

## 二、驗收逐項結果

### 1. 對照覆蓋統計（`node scripts/chapter-section-map.mjs`）

```text
章節段落對照：789 個小節 → src/data/knowledge/chapter-section-map.json（844.6 KB）
  機械結果：0 題 4 節、1 題 50 節（共 54 節待檢視）
  人工覆寫：27 節；合併後仍無段落（退回整篇）：1 節
```

- **對不到段落的小節數**：機械結果 0 題命中 **4 節**、僅 1 題命中 **50 節**（共 54 節）；合併人工覆寫後，僅 **1 節**無段落（`藥理-Ch11抗細菌藥物與抗感染藥 > 消毒劑和防腐劑`，自動退回整篇 `asepsis-sterilization`）。
- **人工覆寫數**：**27 節**（0 題 3 節＋1 題 21 節＋綜合考題子段遮蔽補齊 3 節），全數寫入 `content/knowledge/chapter-section-overrides.json` 並通過腳本鍵名與段落存在性驗證。
- **待使用者確認數**：**6 節**（詳見 `docs/specs/c1/unmapped.md` 第四節，皆未猜測、不擋上線）。

### 2. 五考科畫面與互動驗收（port 3300 dev server，無頭 Chrome 1440×900，淺色＋深色）

| 考科／章節 | 網址 | 驗收重點與實測輸出 | 截圖 |
|---|---|---|---|
| **BM 基礎醫學** — 藥理 Ch11 抗細菌藥物與抗感染藥 | `/chapters/367?view=map` | 7 個小節、5 處「還有 N 段」；**「消毒劑和防腐劑」**無段落時正確退回整篇膠囊「讀這幾篇：無菌技術與消毒滅菌」（`/k/asepsis-sterilization`） | [b3-bm-pharma-ch11-light.png](b3-bm-pharma-ch11-light.png) |
| **FA 基護行政** — 基護 Ch17 臨終病人的護理 | `/chapters/401?view=map` | 人工覆寫生效：「瀕死與死亡的定義」顯示 `臨終照護與安寧緩和療護 › 腦死判定` 等 3 段；生理變化顯示 `臨終照護與安寧緩和療護 › 瀕死的生理變化 相關 12 題` 等 | [b3-fa-nursing-ch17-light.png](b3-fa-nursing-ch17-light.png) |
| **MS 內外科** — 內外 Ch13 心血管系統疾病（淺色＋面板定位） | `/chapters/423?view=map` → `/k/heart-failure?s=left-vs-right` | 含「常考小節」與「還有 N 段」；點「心衰竭 › 左心衰竭與右心衰竭 相關 8 題」開右側知識面板，`panelScrollTop: 5817`，目標標題 `(一)左心衰竭與右心衰竭` 距面板捲動頂緣 **16px**、具 `data-flash` 藍底提示，底下章節頁未回捲 | [b3-ms-medsurg-ch13-panel-light.png](b3-ms-medsurg-ch13-panel-light.png) |
| **MS 內外科** — 內外 Ch13 心血管系統疾病（深色＋面板定位） | `/chapters/423?view=map` → `/k/heart-failure?s=left-vs-right`（`data-theme="dark"`） | 深色模式全部吃 token、無白底突兀；面板捲動 `scrollTop: 5840`、`offset: 16` | [b3-ms-medsurg-ch13-panel-dark.png](b3-ms-medsurg-ch13-panel-dark.png) |
| **OP 產兒科** — 兒科 Ch06 瀕死兒童之護理 | `/chapters/446?view=map` | 原 0 題命中的「兒童對死亡的概念」「兒童及家庭對瀕死的反應」與補齊的「對瀕死兒童及其家庭之護理」皆正確連到 `臨終照護與安寧緩和療護` 對應段落 | [b3-op-peds-ch06-light.png](b3-op-peds-ch06-light.png) |
| **PC 精神社區** — 精神 Ch08 雙相情緒障礙症（考點總覽） | `/chapters/466?view=map` | 「雙相情緒障礙症」顯示前 5 段（如 `雙相情緒障礙症 › 輕躁症與鬱症 相關 8 題`）＋「還有 3 段」 | [b3-pc-psych-ch08-map-light.png](b3-pc-psych-ch08-map-light.png) |
| **PC 精神社區** — 精神 Ch08 雙相情緒障礙症（題目瀏覽，淺色） | `/chapters/466?view=quiz` | 展開第一節於標題下直接顯示「本節重點：…」5 顆段落膠囊＋「還有 3 段」；實測點擊第 1 顆開啟 `/k/bipolar-disorder?s=hypomania-depression`，`panelScrollTop: 2933`、`offset: 16` | [b3-pc-psych-ch08-quiz-light.png](b3-pc-psych-ch08-quiz-light.png) |
| **PC 精神社區** — 精神 Ch08 雙相情緒障礙症（題目瀏覽，深色） | `/chapters/466?view=quiz`（`data-theme="dark"`） | 深色模式下「本節重點：…」外框、膠囊、字色對比清楚無殘留白底 | [b3-pc-psych-ch08-quiz-dark.png](b3-pc-psych-ch08-quiz-dark.png) |

- 全程瀏覽器 console 錯誤：**0 筆**；失敗網路請求：**0 筆**。

---

## 三、指令檢查

```bash
export PATH=$HOME/.nvm/versions/node/v22.19.0/bin:$PATH
npx next typegen && npx tsc --noEmit
pnpm lint
node scripts/check-ui.mjs
node scripts/supabase-usage-audit.mjs --strict
```

- `npx next typegen && npx tsc --noEmit`：通過（0 errors）。
- `pnpm lint`：通過（0 errors；僅既有 `scripts/table-merge.mjs` line 34 unused warning）。
- `node scripts/check-ui.mjs`：通過（全 9 項與基準完全一致、0 增加；深色模式兩組宣告一致）。
- `node scripts/supabase-usage-audit.mjs --strict`：通過（內容表 0 處，0 新增 Supabase 查詢）。

---

## 四、3,000 人時的讀寫量

- **Supabase 讀寫：0 次／人**（對照表在建置期由離線腳本產生為 `src/data/knowledge/chapter-section-map.json`，只在 server 端讀取、不傳整包給瀏覽器，無任何資料庫查詢或寫入）。
- **Cloudflare Workers／靜態資產**：
  - Server bundle 增加 1 份 `chapter-section-map.json`（未壓縮 844.6 KB，gzip 後約 ~110 KB），與既有的 `index.json`（3.6 MB）同屬 server 端靜態資料。
  - 章節頁 HTML 僅輸出該章小節的段落連結（不載入知識頁全文）；使用者點擊某一段時，透過既有 `/k/[slug]?s=<anchor>` 攔截路由按需讀取該篇 `public/knowledge-data/articles/[slug].json`（與原整篇面板完全相同的單次靜態檔讀取；以每人每次瀏覽點開 3–5 段估算，3,000 人約 9,000–15,000 次 CDN 靜態資產請求，Supabase 維持 0）。

---

## 五、跟本文件不同的地方與原因

1. **排除 `綜合考題` 子段並正規化 `#exam-points` → `#summary`**：實測發現 `question-slots.json` 含 385 個 `#questions` 及 6 個位於 `綜合考題` 底下的 `#questions-*` 子段（無正文，只放題目清單），腳本一併排除以免把學生導去純題目區；另發現 74 筆機械命中落在 `#exam-points`，該段在 `toc.ts` 與 `ArticleRenderer.tsx` 中已併入 `#summary`、沒有獨立 DOM `id`，故於腳本自動合併至 `#summary`（並於 `ArticleShell` 加一層防呆），確保每個連結都能正確捲動定位。
2. **人工覆寫除 0 題／1 題（54 節）外，順手以 `add` 補齊 3 個高題數「綜合考題子段遮蔽」小節**：因排除 `#questions-emergencies`、`#questions-psych-law`、`#questions-postmortem-children`，導致「常見腫瘤急症」「對瀕死兒童及其家庭之護理」「失落、哀傷與瀕死照護」漏連核心正文段落，補入後體驗大幅提升（詳見 `docs/specs/c1/unmapped.md` 第三節）。
3. **知識面板首次開啟定位採 `behavior: "auto"`**：實測發現若與面板滑入動畫同時跑 3,000–5,800px 的 `smooth` 捲動，面板滑入初期會先看到文章開頭再慢速捲動；改為首次開啟即瞬移到目標段並閃一下 `data-flash`，面板內後續點擊段落連結仍維持 `smooth`。
4. **連結網址使用既有 `/k/<slug>?s=<anchor>`（同時相容 `/k/<slug>#<anchor>`）**：`@panel/(.)k/[slug]/page.tsx` 與 `/k/[slug]/page.tsx` 原已預留 `?s=<section>`（直接開或重整會自動 307 轉 `/learn/<slug>#<section>`），延續該參數並於 `ArticleShell` 補上對 `/k/<slug>#<anchor>` hash 的支援。
5. **依 12-06 守則未跑 `pnpm build`**：已執行 `next typegen`、`tsc --noEmit`、`pnpm lint`、`check-ui.mjs`、`supabase-usage-audit.mjs --strict` 與 port 3300 無頭 Chrome 實測，完成後已關閉 dev server 並刪除 `.next`。

---

## 六、需要 Opus 或使用者決定的事

1. **6 個待使用者確認的小節**（列於 `docs/specs/c1/unmapped.md` 第四節，皆不擋上線）：
   - `藥理-Ch11抗細菌藥物與抗感染藥 > 消毒劑和防腐劑`（目前唯一退回整篇的小節，題目考產後會陰坐浴溶液）
   - `微免-Ch01 > 細菌之構造與生理`、`微免-Ch04 > 感染症之發生與宿主反應`、`精神-Ch01 > 精神衛生護理發展史與演進`、`精神-Ch06 > 活動治療`、`社區-Ch15 > 社區衛生護理人員在環境衛生工作中之職責`（5 節題目與小節名範圍有落差，目前保留機械結果、待確認是否調整）。
2. **父 H2 與單一大型常考 H3 重複列前 5 段的取捨**（觀察紀錄，見內外 Ch13 截圖）：當一個 H2（如「心衰竭與心肌病變」47 題）底下只有一個佔比極高的常考小節（如「心衰竭」44 題）時，H2 與 H3 的「讀這幾段」前 5 名會完全相同；目前忠實反映各自題目重疊結果，若審核覺得重複感太重，後續可在 `ChapterMap.tsx` 針對「H2 題數 ≥ 85% 落在常考 H3」的情況收折或隱藏 H2 層重複段。
3. **後續維護流程**：目前 `scripts/chapter-section-map.mjs` 為獨立腳本（未掛進 `pnpm dev`／`knowledge:build`），若日後常改知識頁考題配置，建議在 `package.json` 加 `"knowledge:section-map"` 或併入 `knowledge:build`。
