# Sonnet 批次 A：電腦版小修＋作答頁手機小修

- 規劃：Opus（2026-12-10）。總清單見 [checklist-2026-12-10.md](checklist-2026-12-10.md)
- 製作：**Sonnet high**
- 分支：worktree `../rnhighpass-quiz-h`（先確認 `git status --short` 是空的）→ `git checkout -B bsA-fixes main`
- 一包一個 commit：`sA-1：…`（33a 七項）、`sA-2：…`（作答頁四項）。報告 `docs/specs/reports/report-sA.md`，截圖 `docs/specs/reports/screens-sA/`
- **硬碟只剩約 4 GB：不跑 `next build`**，只跑 `npx next typegen && npx tsc --noEmit`、`pnpm lint`、`node scripts/check-ui.mjs`，報告寫明沒有 build
- dev server 用 port 3400，同時只開這一個；收工關掉、刪 `.next`
- 截圖：電腦 1440 寬＋手機 390 寬都要（`scripts/shot.mjs --out docs/specs/reports/screens-sA`）
- 不碰 Supabase、不部署、不合併。做完停下來，用中文回報

## sA-1：批次 33a 七項

照 [batch-33.md](batch-33.md) 的「33a 小修」1–7 項做（章節選單兩條捲軸、本章相關比較表預設展開、詳解【表格】、相關知識頁改名、三種連結膠囊同大小、看完整頁面移右下、表格拿掉直線），規格裡有檔案位置與驗收

注意：第 1 項在 **手機** 也要驗。章節選單（手機在目錄抽屜裡）捲到底時，不能再帶動外面的頁面或抽屜才看到最後幾章（總清單 34-6）；選單裡加 `overscroll-contain`

## sA-2：作答頁手機四項

1. **國考模擬預設梯次**（36-4）：進國考模擬時預設選最新梯次（目前 115 年第三次）。從題目資料算最新的一個，不要寫死 `115-3`。檔案從 `src/app/(exam)/mock-exam/(browse)/select/page.tsx` 找起
2. **換下一題停在題目**（36-5）：手機按下一題後，畫面要讓題幹在頂列下方第一眼看到，不是捲回最上面的資訊區。`ChapterQuizRunner.tsx` 第 702、867 行附近的 `window.scrollTo(0, 0)`：改成捲到題目卡上緣，扣掉頂列高度（`--chrome-top` 或作答列實際高度）。電腦版也套用沒關係，但要確認不會跳動
3. **頂列透出內容**（36-6）：手機作答時詳解捲到「‹ 離開」那排底下，內容從半透明區透出來，看起來像破圖。改成頂列（含它上方的安全區域）用實底 `bg-page` 或 `bg-card`，不透明；進度條要固定在頂列裡，不能跟著內容被捲走。附捲動中的截圖
4. **模擬考成績頁**（36-8）：「答對、答錯」的字放大到跟主要數字協調（至少 `text-ui`）；按「回首頁」時，如果這次作答還沒存，用全站的 `Dialog` 問「要保留這次的作答嗎？」，選項「保留」「不保留」。若現有流程交卷時已經全部存好，就不用問，在報告寫明你查到的情況

## 報告

照 [agent-workflow](../agent-workflow.md) 第四節，每包一段，最後列「需要 Opus 或使用者決定的事」
