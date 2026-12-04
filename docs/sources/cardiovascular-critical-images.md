# 第 15 輪圖片盤點(15-0，2026-10-26)

> **2026-11-01 流程補充**：下文「等使用者提供 AI 底圖／建完再做」為當時紀錄；新批次由 Codex 直接生成、整理版本與初查，使用者確認底圖及標籤後才整合，不需使用者另到外部生成；尚未排定本系統批次，見 [首批 AI 圖片製作與審核紀錄](ai-image-pilot-2026-11-01.md)

> 規則：圖優先 PD／CC0／CC BY(／CC BY-SA)或原創；NC、ND、OpenStax 不可用。人體姿勢類先用表格(「圖先用表格」)，需要的圖寫到時回報，等知識庫建完再做 AI 底圖
> 已有可直接用：`heart-blood-flow.svg`(Blausen CC BY 3.0，心腔與瓣膜)、`heart-conduction-system.svg`(CC BY 3.0)、`coronary-arteries.svg`、`ecg-normal-complex.svg`、`potassium-ecg-changes.svg`、`ecg-ptbxl-*.svg`(CC BY 4.0)

## 一、本輪直接做(原創，不吃 AI 額度)

| 圖 | 做法 | 用在 |
|---|---|---|
| 心律不整節律條約 20 張：竇性過緩／過速／心律不整、PAC、PVC、二聯律、AF、心房撲動、PSVT、VT、VF、多形性 VT(TdP)、心搏停止、接合處心律、心室自主心律、一度／Mobitz I／Mobitz II／三度房室阻斷、竇房阻斷 | **使用者網站自己的產生器**(`多保命/assets/js/ekg/strip.js`＋`rhythms.js`，同一作者)用 Node 加最小 DOM 輸出成靜態 SVG，存 `ecg-rhythm-<id>.svg`；credits 寫「多保命，原創」 | 15a 心律不整頁 |
| PTB-XL 心房顫動、心房撲動 12 導程 | 使用者網站已有 `assets/images/ekg/ptbxl/afib.svg`、`aflt.svg`(依 PhysioNet PTB-XL 原始訊號重繪，CC BY 4.0)；照 lab/ecg 的 ecg-ptbxl-* 做法複製 | 15a |
| 中心靜脈壓測量的零點(第 4 肋間腋中線，靜脈靜力軸) | 先用表格與文字；需要時原創簡圖 | 15b CVC |
| 動脈波形(收縮峰、重搏切跡)與 IABP 充氣時機 | 原創簡單 SVG 線圖 | 15b A-line、IABP |

## 二、先用表格，建議等建完再決定(圖片清單)

| 圖 | 建議來源 | 狀態 |
|---|---|---|
| 心包膜分層(纖維性、漿膜壁層、心包腔、臟層) | Wikimedia Blausen 系列(CC BY 3.0)或原創剖面示意 | 先用表格 |
| 胎兒循環與出生後變化(臍靜脈 → 靜脈導管 → 下腔靜脈 → 卵圓孔 → 動脈導管) | Wikimedia 有 CC BY／PD 胎兒循環圖可找；或原創流程圖(文字流程圖不必等) | 15a 先用「流程表」 |
| 先天性心臟病(ASD、VSD、PDA、TOF、COA、TGA) | **CDC 先天性心臟缺陷圖(美國政府作品，公領域)** | 15b 寫時查 CDC 網頁，若授權確認是 PD 就直接用 |
| 全身主要動脈與靜脈 | Servier Medical Art(CC BY 4.0)或 Wikimedia | 先用表格 |
| 成人、兒童、嬰兒 CPR 手法與哽塞急救姿勢 | AI 底圖(人體姿勢類) | 先用表格，建完再做 |
| AED 貼片位置 | AI 底圖或原創 | 先用文字 |
| 靜脈曲張檢查(Trendelenburg 逆流充盈試驗) | 原創示意 | 先用步驟表 |
