# E3 未登入走查｜Astra｜2026-12-15

> A 12-15 審：截圖 205 張（17 MB）不進 git，移到 repo 外 `/Users/jimmy/Projects/多保命測驗/e3-截圖-astra-1215/`，下文 `e3-astra/` 連結請改到該資料夾看。A 已用縮圖抽看 E3-8.3、E3-8.9（390／1440 淺深色），浮動鈕不重疊、深色正常；見文末「A 審查」

## ❌ 失敗

本次未確認可重現的功能失敗。以下差異與人工項目仍待 A 審查，不能據此判定全部通過。

## 🟡 預期可能過時

| 步驟 | 正式站觀察 | 證據 |
|---|---|---|
| E3-1.2、1.4 | 「考點總覽」列出知識段落。章節、疾病、文章入口分別為「刷本章」「前往刷題」「刷本篇相關考題」，手機文章寫「刷相關考題」。兩種寬度均直接進入訪客作答。 | [章節](e3-astra/1-2-1440-1.jpg) · [作答提示](e3-astra/card-1-4-390-1.jpg) |
| E3-1.7 | 章節工具列未見「只做沒做過」「只做錯題」。直接開啟兩個題池網址都在原頁要求登入。 | [篩選列](e3-astra/1-7-1440-1.jpg) |
| E3-1.8 | 公開題卡連續四次重載後各答錯一次，前三次有提示，第四次消失。臨時測驗四輪首題答錯後均無該提示，成績頁四次都有「這輪不會補存」。[登入提示文件](../../網站/提示/登入提示.md) 的詳細規則指出臨時測驗不使用額度。建議分開寫兩種情境。 | [首輪詳解](e3-astra/1-8-1440-1.jpg) · [第四輪成績](e3-astra/1-8-1440-4.jpg) |
| E3-1.10 | 五個金額選項切換同一個贊助連結，分別對應五個綠界短網址，皆符合 [站內設定](../../../src/lib/support.ts)。網址沒有金額參數，未進站外核對收款額。 | [自訂](e3-astra/1-10-1440-5.jpg) |
| E3-1.11 | 390 寬的心衰竭表格直接橫捲，沒有桌面的放大鈕。圖片仍可放大。 | [手機表格](e3-astra/1-11-390-1.jpg) |
| E3-4.2 | 糖尿病頁使用「刷本篇相關考題」，完成 144 題後能回原文。該頁未見「想打好基礎」，改抽胸管的內文補充，展開後沒有完整頁連結。[格式說明](../../../content/knowledge/README.md) 區分內文補充與跨頁引用，後者才有連結。 | [胸管](e3-astra/4-2-1440-1.jpg) |
| E3-4.6 | 文章名稱是「動脈血氣分析」。判讀步驟表開到指定類型的獨立頁，兩處都有收藏入口。 | [獨立頁](e3-astra/4-6-1440-1.jpg) |
| E3-4.8 | 疾病索引顯示常見疾病格和左側清單，未見分頁或每頁筆數。疾病內頁有題目分組與每頁筆數，作答狀態需登入。 | [索引](e3-astra/4-8-1440-1.jpg) · [糖尿病](e3-astra/4-8-1440-2.jpg) |
| E3-4.11 | 長條浮標與 Esc 正常，文字改為「只算本章題目，不含跨章收錄」。 | [章節趨勢](e3-astra/4-11-1440-1.jpg) |
| E3-8.2 | 768 寬可開目錄抽屜，1024 寬章節與知識頁都是左側常駐目錄。兩種寬度均只見一個返回。 | [章節](e3-astra/8-2-1024-1.jpg) · [知識](e3-astra/8-2-1024-3.jpg) |

## 結果與範圍

正式站 https://quiz.rnhighpass.com，基準分支 main 的 36179d0c，Node 22.19.0 與隔離的 Headless Chrome。共 334 筆觀察，129 筆通過、29 筆 🟡、176 筆需人看。筆數包含同一步的不同寬度、主題與子操作。保留 205 張截圖。

- E3-1 用 1440 與 390 重走首頁、章節、三種作答入口和心衰竭。其餘步驟以桌面為主，不確定在手機答對後測試。交卷是訪客介面本機操作。每頁間隔至少一秒，搜尋以查詢網址開啟。沒有登入、送出表單、進付款頁、呼叫 AI 或產出 PDF。
- 登入按鈕只讀 DOM 的 href 或 data-next。站內按鈕由 [GoogleLoginButton](../../../src/components/ui/GoogleLoginButton.tsx) 點擊後動態取得 OAuth URL，回呼為 /auth/callback。表內的站內路徑是回跳目的地，未驗證外部導向。未登入不驗證收藏同步、個人作答篩選、儲存失敗或模擬考確認框。
- E3-4.13 抽樣表格寬 720px，橫捲 90px，兩欄為 135 與 585px。未見裸星號，但樣本沒有斜體出處，無法確認轉換效果。E3-4.14 的半形括號命中含段落編號，頁碼以文字規則抽查，仍需人看。
- E3-8 只用指定六頁，同頁切換系統外觀和視窗，60 組未量到頁面水平溢位。原始比較為捲動寬減視窗寬，負值含捲軸預留空間。另以臨時偏好和 cookie 重載首頁驗證三種外觀，未進設定頁。Tab 最多 240 次，按鈕數可能隨捲動改變，外框與陰影數含連結。10 組面板正反 Tab 各 12 次均未跑出，Esc 均歸還焦點。浮鈕、文字、焦點可見性、首屏與心電圖淺框請看附圖。
- Console 記錄從上筆至當筆的紅字。兩個無效路徑的 HTTP 404 屬預期。手機訪客作答切換頁面時 Chrome 阻擋一次缺少使用者手勢的 beforeunload 提示，原文列於 E3-1.4。頁內「離開」確認另測通過。
- 以分組重跑後的結果為準。手機按鈕短標籤、排序換頁等待、知識面板返回與 Enter 鍵事件均已校正後複測。E3-4.4 從完整頁上一頁若回到面板，再按 Esc 才檢查原題。需人看表示該列仍需要視覺判讀或抽樣不足。

在 worktree 根目錄重跑，標準輸出每行一筆 JSON。可加 `--suite guest`、`--suite learn` 或 `--suite matrix` 只跑一組。以下示例另存截圖以保留本次證據。

```sh
node scripts/e3-guest-check.mjs --base https://quiz.rnhighpass.com --out /tmp/e3-rerun > /tmp/e3-rerun.jsonl
```

## E3-1 未登入與訪客

### E3-1.1

| 寬度 | 操作與網址 | 預期 | 實際 | 判定 | 嚴重度 | 截圖 | Console 紅字 |
|---:|---|---|---|---|---|---|---|
| 1440 | [首次進站](https://quiz.rnhighpass.com/) | 3 秒看懂用途 | 可見 你正在準備哪種考試、準備國考、準備學校考試、先逛逛。判讀首屏 | 需人看 | 低 | [圖](e3-astra/1-1-1440-1.jpg) | 無 |
| 1440 | [選先逛逛、重載](https://quiz.rnhighpass.com/) | 三選一消失 | 找到 4/4 段，重載後消失 true | 通過 | — | — | 無 |
| 390 | [首次進站](https://quiz.rnhighpass.com/) | 3 秒看懂用途 | 可見 你正在準備哪種考試、準備國考、準備學校考試、先逛逛。判讀首屏 | 需人看 | 低 | [圖](e3-astra/1-1-390-1.jpg) | 無 |
| 390 | [選先逛逛、重載](https://quiz.rnhighpass.com/) | 三選一消失 | 找到 4/4 段，重載後消失 true | 通過 | — | — | 無 |

### E3-1.2

| 寬度 | 操作與網址 | 預期 | 實際 | 判定 | 嚴重度 | 截圖 | Console 紅字 |
|---:|---|---|---|---|---|---|---|
| 390 | [科目→內外→Ch01](https://quiz.rnhighpass.com/chapters/411) | 考點地圖與小節摘要 | 考點總覽 長期照護概論與服務類型›機構住宿式照護 相關考題 1 題、健康促進›健康議題的應用 相關考題 1 題 | 🟡 預期可能過時 | 中 | [圖](e3-astra/1-2-390-1.jpg) | 無 |
| 390 | [展開第一個考點連結](https://quiz.rnhighpass.com/k/long-term-care?s=institutional) | 有摘要且非整理中 | 長期照護概論與服務類型›機構住宿式照護 相關考題 1 題 長期照護概論與服務類型  完整頁面 長期照護概論與服務類型 筆記  知識庫 ・ 社區衛生 ・ 護理主題 ・ 長期照護與居家照護  Long-term care  被 6 頁引用・其他長期照護與居家照護 2 頁・ | 通過 | — | — | 無 |
| 1440 | [科目→內外→Ch01](https://quiz.rnhighpass.com/chapters/411) | 考點地圖與小節摘要 | 考點總覽 長期照護概論與服務類型›機構住宿式照護 相關考題 1 題、健康促進›健康議題的應用 相關考題 1 題 | 🟡 預期可能過時 | 中 | [圖](e3-astra/1-2-1440-1.jpg) | 無 |
| 1440 | [展開第一個考點連結](https://quiz.rnhighpass.com/k/long-term-care?s=institutional) | 有摘要且非整理中 | 長期照護概論與服務類型›機構住宿式照護 相關考題 1 題 長期照護概論與服務類型 長期照護概論與服務類型 筆記  知識庫 ・ 社區衛生 ・ 護理主題 ・ 長期照護與居家照護  Long-term care  被 6 頁引用・其他長期照護與居家照護 2 頁・延伸學習 ↓ | 通過 | — | — | 無 |

### E3-1.3

| 寬度 | 操作與網址 | 預期 | 實際 | 判定 | 嚴重度 | 截圖 | Console 紅字 |
|---:|---|---|---|---|---|---|---|
| 390 | [切題目並展開](https://quiz.rnhighpass.com/chapters/411?view=quiz) | 主章與跨章數字好懂 | 本章題目 11 題・跨章收錄 17 題 | 需人看 | 中 | [圖](e3-astra/1-3-390-1.jpg) | 無 |
| 390 | [展開小節選 A](https://quiz.rnhighpass.com/chapters/411?view=quiz) | 能答且顯示詳解 | 112-2_MS_035 A 選項 A 控制、戒菸戒酒、規律運動等整合性健康促進計畫，以降低代謝症候群及心血管疾病風險  相關知識頁 護理緒論：健康與疾病、預防層級、護理功能與護理理念 疾病標籤 肥胖 | 通過 | — | — | 無 |
| 1440 | [切題目並展開](https://quiz.rnhighpass.com/chapters/411?view=quiz) | 主章與跨章數字好懂 | 本章題目 11 題・跨章收錄 17 題 | 需人看 | 中 | [圖](e3-astra/1-3-1440-1.jpg) | 無 |
| 1440 | [展開小節選 A](https://quiz.rnhighpass.com/chapters/411?view=quiz) | 能答且顯示詳解 | 112-2_MS_035 A 選項 A 控制、戒菸戒酒、規律運動等整合性健康促進計畫，以降低代謝症候群及心血管疾病風險  相關知識頁 護理緒論：健康與疾病、預防層級、護理功能與護理理念 疾病標籤 肥胖 | 通過 | — | — | 無 |

### E3-1.4

| 寬度 | 操作與網址 | 預期 | 實際 | 判定 | 嚴重度 | 截圖 | Console 紅字 |
|---:|---|---|---|---|---|---|---|
| 1440 | [/chapters/411 → 刷本章](https://quiz.rnhighpass.com/chapters/411/quiz) | 直接作答、訪客提示與登入 | 沒登入：可以完整作答與看詳解，但離開後不會保存。登入後才會記錄進度與錯題；登入 動態網址、動態網址 | 🟡 預期可能過時 | 低 | [圖](e3-astra/1-4-1440-1.jpg) | 無 |
| 1440 | [/diseases/糖尿病 → 前往刷題](https://quiz.rnhighpass.com/diseases/%E7%B3%96%E5%B0%BF%E7%97%85/quiz) | 直接作答、訪客提示與登入 | 沒登入：可以完整作答與看詳解，但離開後不會保存。登入後才會記錄進度與錯題；登入 動態網址、動態網址 | 🟡 預期可能過時 | 低 | [圖](e3-astra/1-4-1440-2.jpg) | 無 |
| 1440 | [/learn/heart-failure → 刷本篇相關考題](https://quiz.rnhighpass.com/learn/heart-failure/quiz) | 直接作答、訪客提示與登入 | 沒登入：可以完整作答與看詳解，但離開後不會保存。登入後才會記錄進度與錯題；登入 動態網址、動態網址 | 🟡 預期可能過時 | 低 | [圖](e3-astra/1-4-1440-3.jpg) | 無 |
| 390 | [/diseases/糖尿病 → 前往刷題](https://quiz.rnhighpass.com/diseases/%E7%B3%96%E5%B0%BF%E7%97%85/quiz) | 直接作答、訪客提示與登入 | 沒登入：可以完整作答與看詳解，但離開後不會保存。登入後才會記錄進度與錯題；登入 動態網址 | 🟡 預期可能過時 | 低 | [圖](e3-astra/1-4-390-2.jpg) | Blocked attempt to show a 'beforeunload' confirmation panel for a frame that never had a user gesture since its load. https://www.chromestatus.com/feature/5082396709879808 https://quiz.rnhighpass.com/chapters/411/quiz |
| 390 | [/learn/heart-failure → 刷相關考題](https://quiz.rnhighpass.com/learn/heart-failure/quiz) | 直接作答、訪客提示與登入 | 沒登入：可以完整作答與看詳解，但離開後不會保存。登入後才會記錄進度與錯題；登入 動態網址 | 🟡 預期可能過時 | 低 | [圖](e3-astra/1-4-390-1.jpg) | 無 |
| 390 | [/chapters/411 → 刷本章](https://quiz.rnhighpass.com/chapters/411/quiz) | 直接作答、訪客提示與登入 | 沒登入：可以完整作答與看詳解，但離開後不會保存。登入後才會記錄進度與錯題；登入 動態網址 | 🟡 預期可能過時 | 低 | [圖](e3-astra/card-1-4-390-1.jpg) | 無 |

### E3-1.5

| 寬度 | 操作與網址 | 預期 | 實際 | 判定 | 嚴重度 | 截圖 | Console 紅字 |
|---:|---|---|---|---|---|---|---|
| 1440 | [點 ^收藏這一題$ 再 Esc](https://quiz.rnhighpass.com/chapters/411/quiz) | 只要求登入，未選取 | 登入後才能收藏 登入後就能把這一題存進收藏本，換裝置也能查看。離開後這輪不會保存 取消 使用 Google 登入 aria-pressed=false | 通過 | — | — | 無 |
| 1440 | [點 ^觀念不熟$ 再 Esc](https://quiz.rnhighpass.com/chapters/411/quiz) | 只要求登入，未選取 | 登入後才能標記錯因 離開後這輪不會保存。登入後可以把之後的作答存下來 取消 使用 Google 登入 aria-pressed=false | 通過 | — | — | 無 |
| 390 | [點 ^不確定$ 再 Esc](https://quiz.rnhighpass.com/chapters/411/quiz) | 只要求登入，未選取 | 登入後才能標記不確定 離開後這輪不會保存。登入後可以把之後的作答存下來 取消 使用 Google 登入 aria-pressed=false | 通過 | — | — | 無 |

### E3-1.6

| 寬度 | 操作與網址 | 預期 | 實際 | 判定 | 嚴重度 | 截圖 | Console 紅字 |
|---:|---|---|---|---|---|---|---|
| 1440 | [作答中按離開](https://quiz.rnhighpass.com/chapters/411/quiz) | 離開後這輪不會保存 | 要離開這次練習嗎？ 離開後這輪不會保存 繼續作答 離開 | 通過 | — | — | 無 |
| 1440 | [答完 Ch01 交卷](https://quiz.rnhighpass.com/chapters/411/quiz) | 成績與這輪不會補存 | 正確率（0 / 11 題） 這輪不會補存。登入後可以把之後的作答存下來 使用 Google 登入 | 通過 | — | — | 無 |

### E3-1.7

| 寬度 | 操作與網址 | 預期 | 實際 | 判定 | 嚴重度 | 截圖 | Console 紅字 |
|---:|---|---|---|---|---|---|---|
| 1440 | [直接開 /quiz](https://quiz.rnhighpass.com/quiz) | 原地登入說明與按鈕 | 刷題 登入後開始刷題  登入後可以設定出題範圍、記錄作答進度與複習錯題  回首頁 使用 Google 登入 動態網址、動態網址 | 通過 | — | — | 無 |
| 1440 | [直接開 /mistakes](https://quiz.rnhighpass.com/mistakes) | 原地登入說明與按鈕 | 返回 錯題管理 登入後使用錯題管理  答錯與標記不確定的題目會自動依科目與章節整理，並安排間隔複習提醒，方便集中重做與追蹤訂正進度。未登入仍可以瀏覽題目、知識頁與試答，只是不會記錄  回首頁 使用 Google 登入 動態網址、/mistakes | 通過 | — | — | 無 |
| 1440 | [直接開 /favorites](https://quiz.rnhighpass.com/favorites) | 原地登入說明與按鈕 | 返回 收藏本 登入後查看收藏本  收藏的題目、知識頁與表格會存在你的帳號，換裝置也能接著看  回首頁 使用 Google 登入 動態網址、動態網址 | 通過 | — | — | 無 |
| 1440 | [直接開 /stats](https://quiz.rnhighpass.com/stats) | 原地登入說明與按鈕 | 返回 做題統計 登入後查看做題統計  統計會依你的作答紀錄顯示各章正確率與弱點  回首頁 使用 Google 登入 動態網址、動態網址 | 通過 | — | — | 無 |
| 1440 | [找只做沒做過、只做錯題](https://quiz.rnhighpass.com/chapters/411?view=quiz) | 原地登入說明 | 篩選入口 未見，僅有梯次範圍 | 🟡 預期可能過時 | 中 | [圖](e3-astra/1-7-1440-1.jpg) | 無 |
| 1440 | [直接開 unanswered](https://quiz.rnhighpass.com/chapters/411/quiz?unanswered=1) | 留在原頁並要求登入 | 返回 測驗 登入後開始測驗  登入後會記錄作答進度與錯題。也可以先回到公開題卡試答、看詳解  回首頁 使用 Google 登入 動態網址、動態網址 | 通過 | — | — | 無 |
| 1440 | [直接開 wrong](https://quiz.rnhighpass.com/chapters/411/quiz?wrong=1) | 留在原頁並要求登入 | 返回 測驗 登入後開始測驗  登入後會記錄作答進度與錯題。也可以先回到公開題卡試答、看詳解  回首頁 使用 Google 登入 動態網址、動態網址 | 通過 | — | — | 無 |

### E3-1.8

| 寬度 | 操作與網址 | 預期 | 實際 | 判定 | 嚴重度 | 截圖 | Console 紅字 |
|---:|---|---|---|---|---|---|---|
| 1440 | [第 1 輪首題選 B](https://quiz.rnhighpass.com/chapters/411/quiz) | 前三輪詳解下提示，第 4 輪消失 | 答錯 true，登入文案 [] | 🟡 預期可能過時 | 中 | [圖](e3-astra/1-8-1440-1.jpg) | 無 |
| 1440 | [第 1 輪成績](https://quiz.rnhighpass.com/chapters/411/quiz) | 前三輪提示，第 4 輪消失 | 正確率（0 / 11 題） 這輪不會補存。登入後可以把之後的作答存下來 使用 Google 登入 | 通過 | — | — | 無 |
| 1440 | [第 2 輪首題選 B](https://quiz.rnhighpass.com/chapters/411/quiz) | 前三輪詳解下提示，第 4 輪消失 | 答錯 true，登入文案 [] | 🟡 預期可能過時 | 中 | [圖](e3-astra/1-8-1440-2.jpg) | 無 |
| 1440 | [第 2 輪成績](https://quiz.rnhighpass.com/chapters/411/quiz) | 前三輪提示，第 4 輪消失 | 正確率（0 / 11 題） 這輪不會補存。登入後可以把之後的作答存下來 使用 Google 登入 | 通過 | — | — | 無 |
| 1440 | [第 3 輪首題選 B](https://quiz.rnhighpass.com/chapters/411/quiz) | 前三輪詳解下提示，第 4 輪消失 | 答錯 true，登入文案 [] | 🟡 預期可能過時 | 中 | [圖](e3-astra/1-8-1440-3.jpg) | 無 |
| 1440 | [第 3 輪成績](https://quiz.rnhighpass.com/chapters/411/quiz) | 前三輪提示，第 4 輪消失 | 正確率（0 / 11 題） 這輪不會補存。登入後可以把之後的作答存下來 使用 Google 登入 | 通過 | — | — | 無 |
| 1440 | [第 4 輪首題選 B](https://quiz.rnhighpass.com/chapters/411/quiz) | 前三輪詳解下提示，第 4 輪消失 | 答錯 true，登入文案 [] | 通過 | — | — | 無 |
| 1440 | [第 4 輪成績](https://quiz.rnhighpass.com/chapters/411/quiz) | 前三輪提示，第 4 輪消失 | 正確率（0 / 11 題） 這輪不會補存。登入後可以把之後的作答存下來 使用 Google 登入 | 🟡 預期可能過時 | 中 | [圖](e3-astra/1-8-1440-4.jpg) | 無 |
| 1440 | [公開題卡第 1 次選 B](https://quiz.rnhighpass.com/chapters/411?view=quiz) | 1–3 顯示，第 4 次消失 | 112-2_MS_035 正解 A true，提示 true，層級、護理功能與護理理念 疾病標籤 肥胖  登入後會記住這題，之後可以在錯題管理複習 | 通過 | — | — | 無 |
| 1440 | [公開題卡第 2 次選 B](https://quiz.rnhighpass.com/chapters/411?view=quiz) | 1–3 顯示，第 4 次消失 | 112-2_MS_035 正解 A true，提示 true，層級、護理功能與護理理念 疾病標籤 肥胖  登入後會記住這題，之後可以在錯題管理複習 | 通過 | — | — | 無 |
| 1440 | [公開題卡第 3 次選 B](https://quiz.rnhighpass.com/chapters/411?view=quiz) | 1–3 顯示，第 4 次消失 | 112-2_MS_035 正解 A true，提示 true，層級、護理功能與護理理念 疾病標籤 肥胖  登入後會記住這題，之後可以在錯題管理複習 | 通過 | — | — | 無 |
| 1440 | [公開題卡第 4 次選 B](https://quiz.rnhighpass.com/chapters/411?view=quiz) | 1–3 顯示，第 4 次消失 | 112-2_MS_035 正解 A true，提示 false，險  相關知識頁 護理緒論：健康與疾病、預防層級、護理功能與護理理念 疾病標籤 肥胖 | 通過 | — | — | 無 |

### E3-1.9

| 寬度 | 操作與網址 | 預期 | 實際 | 判定 | 嚴重度 | 截圖 | Console 紅字 |
|---:|---|---|---|---|---|---|---|
| 1440 | [開回報視窗、只讀網址](https://quiz.rnhighpass.com/chapters/411/quiz) | 表單預填當題 ID | 112-2_MS_035 → https://docs.google.com/forms/d/e/1FAIpQLSdthtlA0QfYFPvtfp0Z0ndT23StYGZGmk9ry5WVjZ2Ey2cyxw/viewform?usp=pp_url&amp;entry.245569202=112-2_MS_035+https%3A%2F%2Fquiz.rnhighpass.com%2Fexams%2F112-2%2FMS | 通過 | — | — | 無 |

### E3-1.10

| 寬度 | 操作與網址 | 預期 | 實際 | 判定 | 嚴重度 | 截圖 | Console 紅字 |
|---:|---|---|---|---|---|---|---|
| 1440 | [只選金額 100](https://quiz.rnhighpass.com/support) | 綠界網址及金額參數 | NT$100 https://p.ecpay.com.tw/DBBBECA _blank 前往贊助（NT$100） 參數 無 | 🟡 預期可能過時 | 中 | [圖](e3-astra/1-10-1440-1.jpg) | 無 |
| 1440 | [只選金額 300](https://quiz.rnhighpass.com/support) | 綠界網址及金額參數 | NT$300 https://p.ecpay.com.tw/D94E00C _blank 前往贊助（NT$300） 參數 無 | 🟡 預期可能過時 | 中 | [圖](e3-astra/1-10-1440-2.jpg) | 無 |
| 1440 | [只選金額 500](https://quiz.rnhighpass.com/support) | 綠界網址及金額參數 | NT$500 https://p.ecpay.com.tw/254F3C5 _blank 前往贊助（NT$500） 參數 無 | 🟡 預期可能過時 | 中 | [圖](e3-astra/1-10-1440-3.jpg) | 無 |
| 1440 | [只選金額 1,000](https://quiz.rnhighpass.com/support) | 綠界網址及金額參數 | NT$1,000 https://p.ecpay.com.tw/6AD0710 _blank 前往贊助（NT$1,000） 參數 無 | 🟡 預期可能過時 | 中 | [圖](e3-astra/1-10-1440-4.jpg) | 無 |
| 1440 | [只選金額 自訂](https://quiz.rnhighpass.com/support) | 綠界網址及金額參數 | 自訂 https://p.ecpay.com.tw/95CE59D _blank 前往贊助 參數 無 | 🟡 預期可能過時 | 中 | [圖](e3-astra/1-10-1440-5.jpg) | 無 |

### E3-1.11

| 寬度 | 操作與網址 | 預期 | 實際 | 判定 | 嚴重度 | 截圖 | Console 紅字 |
|---:|---|---|---|---|---|---|---|
| 1440 | [搜尋 心衰竭，點文章](https://quiz.rnhighpass.com/learn/heart-failure) | 知識優先、正確文章、依章節對照與本段練習 | 前四連結 /learn/heart-failure,/learn/heart-failure,/learn/heart-failure,/learn/heart-failure，標題 心衰竭，章節對照 true，本段練習・8 題 | 通過 | — | — | 無 |
| 1440 | [點表格](https://quiz.rnhighpass.com/learn/heart-failure) | 開啟放大 | 放大閱讀 開啟 true | 通過 | — | — | 無 |
| 1440 | [點圖片](https://quiz.rnhighpass.com/learn/heart-failure) | 開啟放大 | 點擊放大 開啟 true | 通過 | — | — | 無 |
| 1440 | [文中連結→前往→上一頁](https://quiz.rnhighpass.com/learn/heart-failure) | 預覽、可前往並回原位 | 心輸出量的決定因素，本次未捕捉預覽，前往 https://quiz.rnhighpass.com/learn/cardiac-output#determinants，捲動差 0px | 需人看 | 中 | [圖](e3-astra/1-11-1440-1.jpg) | 無 |
| 1440 | [點目錄](https://quiz.rnhighpass.com/learn/heart-failure#cardiac-output) | 跳至指定段落 | (一) 心輸出量與它的決定因素，Y=746 | 通過 | — | — | 無 |
| 390 | [搜尋 心衰竭，點文章](https://quiz.rnhighpass.com/learn/heart-failure) | 知識優先、正確文章、依章節對照與本段練習 | 前四連結 /learn/heart-failure,/learn/heart-failure,/learn/heart-failure,/learn/heart-failure，標題 心衰竭，章節對照 true，本段練習・8 題 | 通過 | — | — | 無 |
| 390 | [點圖片](https://quiz.rnhighpass.com/learn/heart-failure) | 開啟放大 | 點擊放大 開啟 true | 通過 | — | — | 無 |
| 390 | [文中連結→前往→上一頁](https://quiz.rnhighpass.com/learn/heart-failure) | 預覽、可前往並回原位 | 心輸出量的決定因素，本次未捕捉預覽，前往 https://quiz.rnhighpass.com/learn/cardiac-output#determinants，捲動差 0px | 需人看 | 中 | [圖](e3-astra/1-11-390-2.jpg) | 無 |
| 390 | [點目錄](https://quiz.rnhighpass.com/learn/heart-failure#cardiac-output) | 跳至指定段落 | (一) 心輸出量與它的決定因素，Y=1387 | 通過 | — | — | 無 |
| 390 | [點行內表格並橫捲](https://quiz.rnhighpass.com/learn/heart-failure) | 可讀表格 | 捲動量、放大鈕數、容器寬、表寬 [100,0,348,609] | 🟡 預期可能過時 | 低 | [圖](e3-astra/1-11-390-1.jpg) | 無 |

### E3-1.12

| 寬度 | 操作與網址 | 預期 | 實際 | 判定 | 嚴重度 | 截圖 | Console 紅字 |
|---:|---|---|---|---|---|---|---|
| 1440 | [light 亂打網址](https://quiz.rnhighpass.com/exams/999-1/BM) | 中文 404、首頁搜尋與可讀配色 | 404  找不到這個頁面  網址可能打錯了，或這一頁已經移除。  搜尋 回首頁 | 需人看 | 低 | [圖](e3-astra/1-12-1440-1.jpg) | Failed to load resource: the server responded with a status of 404 () https://quiz.rnhighpass.com/exams/999-1/BM |
| 1440 | [dark 亂打網址](https://quiz.rnhighpass.com/exams/999-1/BM) | 中文 404、首頁搜尋與可讀配色 | 404  找不到這個頁面  網址可能打錯了，或這一頁已經移除。  搜尋 回首頁 | 需人看 | 低 | [圖](e3-astra/1-12-1440-2.jpg) | 無 |
| 1440 | [light 亂打網址](https://quiz.rnhighpass.com/chapters/999999) | 中文 404、首頁搜尋與可讀配色 | 404  找不到這個頁面  網址可能打錯了，或這一頁已經移除。  搜尋 回首頁 | 需人看 | 低 | [圖](e3-astra/1-12-1440-3.jpg) | Failed to load resource: the server responded with a status of 404 () https://quiz.rnhighpass.com/chapters/999999 |
| 1440 | [dark 亂打網址](https://quiz.rnhighpass.com/chapters/999999) | 中文 404、首頁搜尋與可讀配色 | 404  找不到這個頁面  網址可能打錯了，或這一頁已經移除。  搜尋 回首頁 | 需人看 | 低 | [圖](e3-astra/1-12-1440-4.jpg) | 無 |

### E3-1.13

| 寬度 | 操作與網址 | 預期 | 實際 | 判定 | 嚴重度 | 截圖 | Console 紅字 |
|---:|---|---|---|---|---|---|---|
| 390 | [重走 1、3、4、11](https://quiz.rnhighpass.com/learn/heart-failure#cardiac-output) | 手機可讀 | 各步見 390 列，核對手機版 | 需人看 | 低 | [圖](e3-astra/1-13-390-1.jpg) | 無 |

## E3-4 知識頁、表格、疾病、趨勢

### E3-4.1

| 寬度 | 操作與網址 | 預期 | 實際 | 判定 | 嚴重度 | 截圖 | Console 紅字 |
|---:|---|---|---|---|---|---|---|
| 1440 | [搜尋 糖尿病，點文章](https://quiz.rnhighpass.com/learn/diabetes) | 知識優先、正確文章、依章節對照與本段練習 | 前四連結 /learn/diabetes,/learn/diabetes,/learn/diabetes,/learn/diabetes，標題 糖尿病，章節對照 true，本段練習・6 題 | 通過 | — | — | 無 |

### E3-4.2

| 寬度 | 操作與網址 | 預期 | 實際 | 判定 | 嚴重度 | 截圖 | Console 紅字 |
|---:|---|---|---|---|---|---|---|
| 1440 | [文中連結→前往→上一頁](https://quiz.rnhighpass.com/learn/diabetes) | 預覽、可前往並回原位 | 血糖恆定與胰島素作用，預覽 血糖恆定與胰島素作用  血糖（血漿葡萄糖）空腹時維持在約 70–99 m，前往 https://quiz.rnhighpass.com/learn/glucose-homeostasis，捲動差 0px | 通過 | — | — | 無 |
| 1440 | [刷本篇相關考題 做完返回](https://quiz.rnhighpass.com/learn/diabetes) | 回到糖尿病文章 | 總題數 144，有成績 true，落點 https://quiz.rnhighpass.com/learn/diabetes | 🟡 預期可能過時 | 中 | [圖](e3-astra/4-2-1440-2.jpg) | 無 |
| 1440 | [胸管展開想打好基礎](https://quiz.rnhighpass.com/learn/chest-tube) | 底部看完整頁面 | 想打好基礎： 為什麼液面會隨呼吸起伏？ 無完整頁連結，本文補充 | 🟡 預期可能過時 | 中 | [圖](e3-astra/4-2-1440-1.jpg) | 無 |

### E3-4.3

| 寬度 | 操作與網址 | 預期 | 實際 | 判定 | 嚴重度 | 截圖 | Console 紅字 |
|---:|---|---|---|---|---|---|---|
| 1440 | [知識庫→系統](https://quiz.rnhighpass.com/learn/system/neuro) | 能判斷閱讀起點 | 神經 26 篇・659 題 多保命 首頁 搜尋  學習  知識庫 科目 歷年考題 疾病索引 比較表  刷題  刷題 國考模擬  我的  考試目標 收藏本 錯題管理 做題統計 更多＆設定 登入 返回 知識庫  系統  神經 26 | 需人看 | 中 | [圖](e3-astra/4-3-1440-1.jpg) | 無 |

### E3-4.4

| 寬度 | 操作與網址 | 預期 | 實際 | 判定 | 嚴重度 | 截圖 | Console 紅字 |
|---:|---|---|---|---|---|---|---|
| 1440 | [詳解→知識面板→完整頁→上一頁](https://quiz.rnhighpass.com/chapters/411?view=quiz) | 同題保留詳解與位置 | 112-2_MS_035 詳解 true，捲動差 0px | 通過 | — | — | 無 |

### E3-4.5

| 寬度 | 操作與網址 | 預期 | 實際 | 判定 | 嚴重度 | 截圖 | Console 紅字 |
|---:|---|---|---|---|---|---|---|
| 1440 | [詳解點肥胖、點外面](https://quiz.rnhighpass.com/chapters/411?view=quiz) | 原地開卡並關閉 | 肥胖 原地開啟 true，關閉 true | 通過 | — | — | 無 |

### E3-4.6

| 寬度 | 操作與網址 | 預期 | 實際 | 判定 | 嚴重度 | 截圖 | Console 紅字 |
|---:|---|---|---|---|---|---|---|
| 1440 | [動脈血氣分析→判讀步驟→獨立頁](https://quiz.rnhighpass.com/tables/tbl_acid_base_disorders) | /tables/tbl_…，檢查訪客星號 | 放大閱讀 開啟獨立頁面，彈窗 收藏這張表格，獨立頁 收藏本,收藏這張表格，登入後同步未測 | 🟡 預期可能過時 | 中 | [圖](e3-astra/4-6-1440-1.jpg) | 無 |

### E3-4.7

| 寬度 | 操作與網址 | 預期 | 實際 | 判定 | 嚴重度 | 截圖 | Console 紅字 |
|---:|---|---|---|---|---|---|---|
| 1440 | [點暗處](https://quiz.rnhighpass.com/chapters/411) | 關閉 | 開啟 true，關閉 true | 通過 | — | — | 無 |
| 1440 | [點暗處](https://quiz.rnhighpass.com/chapters/411) | 關閉 | 開啟 true，關閉 true | 通過 | — | — | 無 |
| 1440 | [light 面板連續縮放](https://quiz.rnhighpass.com/k/long-term-care?s=institutional) | 桌面平板置中，手機底部面板，完整頁連結 | 左、上、寬、高 201,16,1024,868 /learn/long-term-care 6777 字 | 需人看 | 低 | [圖](e3-astra/keys-4-7-1440-1.jpg) | 無 |
| 500 | [light 面板連續縮放](https://quiz.rnhighpass.com/k/long-term-care?s=institutional) | 桌面平板置中，手機底部面板，完整頁連結 | 左、上、寬、高 0,422,500,743 /learn/long-term-care 6765 字 | 需人看 | 低 | [圖](e3-astra/keys-4-7-500-1.jpg) | 無 |
| 390 | [light 面板連續縮放](https://quiz.rnhighpass.com/k/long-term-care?s=institutional) | 桌面平板置中，手機底部面板，完整頁連結 | 左、上、寬、高 0,422,390,743 /learn/long-term-care 6779 字 | 需人看 | 低 | [圖](e3-astra/keys-4-7-390-1.jpg) | 無 |
| 768 | [light 面板連續縮放](https://quiz.rnhighpass.com/k/long-term-care?s=institutional) | 桌面平板置中，手機底部面板，完整頁連結 | 左、上、寬、高 16,16,721,868 /learn/long-term-care 6786 字 | 需人看 | 低 | [圖](e3-astra/keys-4-7-768-1.jpg) | 無 |
| 1024 | [light 面板連續縮放](https://quiz.rnhighpass.com/k/long-term-care?s=institutional) | 桌面平板置中，手機底部面板，完整頁連結 | 左、上、寬、高 16,16,977,868 /learn/long-term-care 6777 字 | 需人看 | 低 | [圖](e3-astra/keys-4-7-1024-1.jpg) | 無 |
| 1440 | [light 面板連續縮放](https://quiz.rnhighpass.com/k/long-term-care?s=institutional) | 桌面平板置中，手機底部面板，完整頁連結 | 左、上、寬、高 201,16,1024,868 /learn/long-term-care 6777 字 | 需人看 | 低 | [圖](e3-astra/keys-4-7-1440-2.jpg) | 無 |
| 1440 | [dark 面板連續縮放](https://quiz.rnhighpass.com/k/long-term-care?s=institutional) | 桌面平板置中，手機底部面板，完整頁連結 | 左、上、寬、高 201,16,1024,868 /learn/long-term-care 6777 字 | 需人看 | 低 | [圖](e3-astra/keys-4-7-1440-3.jpg) | 無 |
| 500 | [dark 面板連續縮放](https://quiz.rnhighpass.com/k/long-term-care?s=institutional) | 桌面平板置中，手機底部面板，完整頁連結 | 左、上、寬、高 0,422,500,743 /learn/long-term-care 6765 字 | 需人看 | 低 | [圖](e3-astra/keys-4-7-500-2.jpg) | 無 |
| 390 | [dark 面板連續縮放](https://quiz.rnhighpass.com/k/long-term-care?s=institutional) | 桌面平板置中，手機底部面板，完整頁連結 | 左、上、寬、高 0,422,390,743 /learn/long-term-care 6779 字 | 需人看 | 低 | [圖](e3-astra/keys-4-7-390-2.jpg) | 無 |
| 768 | [dark 面板連續縮放](https://quiz.rnhighpass.com/k/long-term-care?s=institutional) | 桌面平板置中，手機底部面板，完整頁連結 | 左、上、寬、高 16,16,721,868 /learn/long-term-care 6786 字 | 需人看 | 低 | [圖](e3-astra/keys-4-7-768-2.jpg) | 無 |
| 1024 | [dark 面板連續縮放](https://quiz.rnhighpass.com/k/long-term-care?s=institutional) | 桌面平板置中，手機底部面板，完整頁連結 | 左、上、寬、高 16,16,977,868 /learn/long-term-care 6777 字 | 需人看 | 低 | [圖](e3-astra/keys-4-7-1024-2.jpg) | 無 |
| 1440 | [dark 面板連續縮放](https://quiz.rnhighpass.com/k/long-term-care?s=institutional) | 桌面平板置中，手機底部面板，完整頁連結 | 左、上、寬、高 201,16,1024,868 /learn/long-term-care 6777 字 | 需人看 | 低 | [圖](e3-astra/keys-4-7-1440-4.jpg) | 無 |

### E3-4.8

| 寬度 | 操作與網址 | 預期 | 實際 | 判定 | 嚴重度 | 截圖 | Console 紅字 |
|---:|---|---|---|---|---|---|---|
| 1440 | [疾病索引找分頁](https://quiz.rnhighpass.com/diseases) | 編號、換頁、每頁筆數 | 控制 []，下拉數 0，常見疾病格與左側清單 | 🟡 預期可能過時 | 中 | [圖](e3-astra/4-8-1440-1.jpg) | 無 |
| 1440 | [找作答狀態](https://quiz.rnhighpass.com/diseases/%E7%B3%96%E5%B0%BF%E7%97%85) | 可篩作答狀態 | 訪客下拉選單 105-1、115-3、舊到新、每頁 10 題，作答狀態限登入 | 🟡 預期可能過時 | 中 | [圖](e3-astra/4-8-1440-2.jpg) | 無 |
| 1440 | [切 新到舊](https://quiz.rnhighpass.com/diseases/%E7%B3%96%E5%B0%BF%E7%97%85?sort=new) | 同梯按考科、題號遞增 | 首組 115-3_FA_008、115-3_MS_030、115-3_PC_049、115-2_BM_029、115-2_MS_046、115-2_MS_047、115-2_OP_022、115-2_PC_036、115-1_BM_029、115-1_MS_045、115-1_PC_049、114-3_MS_045、114-3_PC_050、114-2_BM_038、114-2_MS_045、114-2_PC_046、113-3_FA_010、113-3_MS_015、113-3_MS_044、113-2_MS_043 | 通過 | — | — | 無 |
| 1440 | [切 舊到新](https://quiz.rnhighpass.com/diseases/%E7%B3%96%E5%B0%BF%E7%97%85) | 同梯按考科、題號遞增 | 首組 105-1_MS_068、105-1_MS_070、105-1_PC_073、105-1_PC_077、105-2_BM_048、105-2_BM_077、105-2_MS_005、105-2_PC_053、105-2_PC_078、106-1_BM_062、106-1_FA_015、106-1_FA_016、106-1_MS_069、106-1_MS_071、106-1_MS_073、106-1_PC_079、106-1_PC_080、106-2_FA_016、106-2_FA_021、106-2_MS_064 | 通過 | — | — | 無 |

### E3-4.9

| 寬度 | 操作與網址 | 預期 | 實際 | 判定 | 嚴重度 | 截圖 | Console 紅字 |
|---:|---|---|---|---|---|---|---|
| 390 | [選 10 題一組、第 13 組](https://quiz.rnhighpass.com/diseases/%E6%80%9D%E8%A6%BA%E5%A4%B1%E8%AA%BF%E7%97%87?g=13) | 翻頁鈕在視窗內 | 每頁 10 題 第 121–130 題 按鈕左右界 [[16,60],[216,260],[16,111],[279,374]]，橫溢 0 | 通過 | — | — | 無 |

### E3-4.10

| 寬度 | 操作與網址 | 預期 | 實際 | 判定 | 嚴重度 | 截圖 | Console 紅字 |
|---:|---|---|---|---|---|---|---|
| 390 | [切 題數 3 年](https://quiz.rnhighpass.com/exams/trends) | 區間更新、無橫溢 | 題數 目前區間：近 3 年（113–115）｜升降比較：近 3 年（113–115）vs 前 3 年（110–112） 溢出 0 | 通過 | — | — | 無 |
| 390 | [切 題數 5 年](https://quiz.rnhighpass.com/exams/trends) | 區間更新、無橫溢 | 題數 目前區間：近 5 年（111–115）｜升降比較：近 5 年（111–115）vs 前 5 年（106–110） 溢出 0 | 通過 | — | — | 無 |
| 390 | [切 題數 10 年](https://quiz.rnhighpass.com/exams/trends) | 區間更新、無橫溢 | 題數 目前區間：近 10 年（106–115）｜升降比較：近 5 年（111–115）vs 前 5 年（106–110） 溢出 0 | 通過 | — | — | 無 |
| 390 | [切 佔比 3 年](https://quiz.rnhighpass.com/exams/trends) | 區間更新、無橫溢 | 佔比（%） 目前區間：近 3 年（113–115）｜升降比較：近 3 年（113–115）vs 前 3 年（110–112） 溢出 0 | 通過 | — | — | 無 |
| 390 | [切 佔比 5 年](https://quiz.rnhighpass.com/exams/trends) | 區間更新、無橫溢 | 佔比（%） 目前區間：近 5 年（111–115）｜升降比較：近 5 年（111–115）vs 前 5 年（106–110） 溢出 0 | 通過 | — | — | 無 |
| 390 | [切 佔比 10 年](https://quiz.rnhighpass.com/exams/trends) | 區間更新、無橫溢 | 佔比（%） 目前區間：近 10 年（106–115）｜升降比較：近 5 年（111–115）vs 前 5 年（106–110） 溢出 0 | 通過 | — | — | 無 |
| 390 | [展開章節策略分析](https://quiz.rnhighpass.com/exams/trends) | 手機無跑版 | 章節策略分析 分析報告  展開檢視 11 科核心集中度（80/20）與「生解」四 開啟 1 橫溢 0 | 需人看 | 低 | [圖](e3-astra/4-10-390-1.jpg) | 無 |

### E3-4.11

| 寬度 | 操作與網址 | 預期 | 實際 | 判定 | 嚴重度 | 截圖 | Console 紅字 |
|---:|---|---|---|---|---|---|---|
| 1440 | [點 112 年長條、Esc](https://quiz.rnhighpass.com/chapters/411) | 112 年 1 題浮標，Esc 收起，標明主章 | 112 年 1 題 / true / true / 只算本章題目，不含跨章收錄 | 🟡 預期可能過時 | 中 | [圖](e3-astra/4-11-1440-1.jpg) | 無 |

### E3-4.12

| 寬度 | 操作與網址 | 預期 | 實際 | 判定 | 嚴重度 | 截圖 | Console 紅字 |
|---:|---|---|---|---|---|---|---|
| 1440 | [深色系統→匯出本章 PDF 連結、模擬列印](https://quiz.rnhighpass.com/print/questions?source=chapter&chapter=411) | 有按鈕、列印白底 | https://quiz.rnhighpass.com/print/questions?source=chapter&amp;chapter=411 html/body/main rgb(255, 255, 255) / rgb(255, 255, 255) / rgb(255, 255, 255) | 通過 | — | — | 無 |

### E3-4.13

| 寬度 | 操作與網址 | 預期 | 實際 | 判定 | 嚴重度 | 截圖 | Console 紅字 |
|---:|---|---|---|---|---|---|---|
| 500 | [500 開比較表、水平捲動](https://quiz.rnhighpass.com/chapters/411?view=quiz) | 可橫捲，欄寬正常、出處斜體無裸星號 | 人體正常老化（Normal Aging）各系統生理機能改變彙整表 {"scroll":90,"width":720,"cells":[135,585,135,585],"italic":0,"raw":false} | 需人看 | 低 | [圖](e3-astra/4-13-500-1.jpg) | 無 |
| 500 | [查看出處](https://quiz.rnhighpass.com/chapters/411?view=quiz) | 斜體正確 | 島素阻抗增加 神經	腦組織重量減少 感官	聽力常先失去高頻；可放慢語速、使用較低音調。淚液分泌可減少，嗅覺與味覺可減退 免疫與體溫調節	感染時可能沒有典型發燒，應合併其他症狀評估 看完整頁面 | 需人看 | 低 | [圖](e3-astra/4-13-500-2.jpg) | 無 |

### E3-4.14

| 寬度 | 操作與網址 | 預期 | 實際 | 判定 | 嚴重度 | 截圖 | Console 紅字 |
|---:|---|---|---|---|---|---|---|
| 1440 | [抽查正文或詳解](https://quiz.rnhighpass.com/learn/heart-failure#cardiac-output) | 無課本頁碼，中文括號全形 | 20444 字，疑似 56 處 (一)、(二)、(三) | 需人看 | 低 | [圖](e3-astra/4-14-1440-1.jpg) | 無 |
| 390 | [抽查正文或詳解](https://quiz.rnhighpass.com/learn/heart-failure#cardiac-output) | 無課本頁碼，中文括號全形 | 20423 字，疑似 56 處 (一)、(二)、(三) | 需人看 | 低 | [圖](e3-astra/4-14-390-1.jpg) | 無 |
| 1440 | [抽查正文或詳解](https://quiz.rnhighpass.com/chapters/411?view=quiz) | 無課本頁碼，中文括號全形 | 521 字，疑似 0 處 | 通過 | — | — | 無 |
| 1440 | [抽查正文或詳解](https://quiz.rnhighpass.com/learn/diabetes) | 無課本頁碼，中文括號全形 | 26505 字，疑似 59 處 (先天性腎上腺增生症、性早熟、糖尿病)、(一)、(標籤譯為繁中並加上步驟圖例) | 需人看 | 低 | [圖](e3-astra/dm-4-14-1440-1.jpg) | 無 |

## E3-8 RWD、深色與鍵盤

### E3-8.1

| 寬度 | 操作與網址 | 預期 | 實際 | 判定 | 嚴重度 | 截圖 | Console 紅字 |
|---:|---|---|---|---|---|---|---|
| 390 | [首頁 light](https://quiz.rnhighpass.com/) | 頁面內容正常、無水平捲軸 | 橫溢 0px，側欄寬高差 []，含「開始讀書」true，system light rgb(247, 248, 251) rgba(0, 0, 0, 0) | 通過 | — | — | 無 |
| 500 | [首頁 light](https://quiz.rnhighpass.com/) | 頁面內容正常、無水平捲軸 | 橫溢 0px，側欄寬高差 []，含「開始讀書」true，system light rgb(247, 248, 251) rgba(0, 0, 0, 0) | 通過 | — | — | 無 |
| 768 | [首頁 light](https://quiz.rnhighpass.com/) | 頁面內容正常、無水平捲軸 | 捲動寬減視窗寬 −15px，側欄寬高差 []，含「開始讀書」true，system light rgb(247, 248, 251) rgba(0, 0, 0, 0) | 通過 | — | — | 無 |
| 1024 | [首頁 light](https://quiz.rnhighpass.com/) | 頁面內容正常、無水平捲軸 | 捲動寬減視窗寬 −15px，側欄寬高差 [[0,0]]，含「開始讀書」true，system light rgb(247, 248, 251) rgba(0, 0, 0, 0) | 通過 | — | — | 無 |
| 1440 | [首頁 light](https://quiz.rnhighpass.com/) | 頁面內容正常、無水平捲軸 | 捲動寬減視窗寬 −15px，側欄寬高差 [[0,0]]，含「開始讀書」true，system light rgb(247, 248, 251) rgba(0, 0, 0, 0) | 通過 | — | — | 無 |
| 390 | [首頁 dark](https://quiz.rnhighpass.com/) | 頁面內容正常、無水平捲軸 | 橫溢 0px，側欄寬高差 []，含「開始讀書」true，system dark rgb(16, 18, 23) rgb(16, 18, 23) | 通過 | — | — | 無 |
| 500 | [首頁 dark](https://quiz.rnhighpass.com/) | 頁面內容正常、無水平捲軸 | 橫溢 0px，側欄寬高差 []，含「開始讀書」true，system dark rgb(16, 18, 23) rgb(16, 18, 23) | 通過 | — | — | 無 |
| 768 | [首頁 dark](https://quiz.rnhighpass.com/) | 頁面內容正常、無水平捲軸 | 捲動寬減視窗寬 −15px，側欄寬高差 []，含「開始讀書」true，system dark rgb(16, 18, 23) rgb(16, 18, 23) | 通過 | — | — | 無 |
| 1024 | [首頁 dark](https://quiz.rnhighpass.com/) | 頁面內容正常、無水平捲軸 | 捲動寬減視窗寬 −15px，側欄寬高差 [[0,0]]，含「開始讀書」true，system dark rgb(16, 18, 23) rgb(16, 18, 23) | 通過 | — | — | 無 |
| 1440 | [首頁 dark](https://quiz.rnhighpass.com/) | 頁面內容正常、無水平捲軸 | 捲動寬減視窗寬 −15px，側欄寬高差 [[0,0]]，含「開始讀書」true，system dark rgb(16, 18, 23) rgb(16, 18, 23) | 通過 | — | — | 無 |
| 390 | [章節 light](https://quiz.rnhighpass.com/chapters/411) | 頁面內容正常、無水平捲軸 | 橫溢 0px，側欄寬高差 []，含「跨章」true，system light rgb(247, 248, 251) rgba(0, 0, 0, 0) | 通過 | — | — | 無 |
| 500 | [章節 light](https://quiz.rnhighpass.com/chapters/411) | 頁面內容正常、無水平捲軸 | 橫溢 0px，側欄寬高差 []，含「跨章」true，system light rgb(247, 248, 251) rgba(0, 0, 0, 0) | 通過 | — | — | 無 |
| 768 | [章節 light](https://quiz.rnhighpass.com/chapters/411) | 頁面內容正常、無水平捲軸 | 捲動寬減視窗寬 −15px，側欄寬高差 []，含「跨章」true，system light rgb(247, 248, 251) rgba(0, 0, 0, 0) | 通過 | — | — | 無 |
| 1024 | [章節 light](https://quiz.rnhighpass.com/chapters/411) | 頁面內容正常、無水平捲軸 | 捲動寬減視窗寬 −15px，側欄寬高差 [[0,0],[0,0]]，含「跨章」true，system light rgb(247, 248, 251) rgba(0, 0, 0, 0) | 通過 | — | — | 無 |
| 1440 | [章節 light](https://quiz.rnhighpass.com/chapters/411) | 頁面內容正常、無水平捲軸 | 捲動寬減視窗寬 −15px，側欄寬高差 [[0,0],[0,0]]，含「跨章」true，system light rgb(247, 248, 251) rgba(0, 0, 0, 0) | 通過 | — | — | 無 |
| 390 | [章節 dark](https://quiz.rnhighpass.com/chapters/411) | 頁面內容正常、無水平捲軸 | 橫溢 0px，側欄寬高差 []，含「跨章」true，system dark rgb(16, 18, 23) rgb(16, 18, 23) | 通過 | — | — | 無 |
| 500 | [章節 dark](https://quiz.rnhighpass.com/chapters/411) | 頁面內容正常、無水平捲軸 | 橫溢 0px，側欄寬高差 []，含「跨章」true，system dark rgb(16, 18, 23) rgb(16, 18, 23) | 通過 | — | — | 無 |
| 768 | [章節 dark](https://quiz.rnhighpass.com/chapters/411) | 頁面內容正常、無水平捲軸 | 捲動寬減視窗寬 −15px，側欄寬高差 []，含「跨章」true，system dark rgb(16, 18, 23) rgb(16, 18, 23) | 通過 | — | — | 無 |
| 1024 | [章節 dark](https://quiz.rnhighpass.com/chapters/411) | 頁面內容正常、無水平捲軸 | 捲動寬減視窗寬 −15px，側欄寬高差 [[0,0],[0,0]]，含「跨章」true，system dark rgb(16, 18, 23) rgb(16, 18, 23) | 通過 | — | — | 無 |
| 1440 | [章節 dark](https://quiz.rnhighpass.com/chapters/411) | 頁面內容正常、無水平捲軸 | 捲動寬減視窗寬 −15px，側欄寬高差 [[0,0],[0,0]]，含「跨章」true，system dark rgb(16, 18, 23) rgb(16, 18, 23) | 通過 | — | — | 無 |
| 390 | [知識 light](https://quiz.rnhighpass.com/learn/arrhythmias) | 頁面內容正常、無水平捲軸 | 橫溢 0px，側欄寬高差 [[0,0],[0,0],[0,0]]，含「心律不整」true，system light rgb(247, 248, 251) rgba(0, 0, 0, 0) | 通過 | — | — | 無 |
| 500 | [知識 light](https://quiz.rnhighpass.com/learn/arrhythmias) | 頁面內容正常、無水平捲軸 | 橫溢 0px，側欄寬高差 [[0,0],[0,0],[0,0]]，含「心律不整」true，system light rgb(247, 248, 251) rgba(0, 0, 0, 0) | 通過 | — | — | 無 |
| 768 | [知識 light](https://quiz.rnhighpass.com/learn/arrhythmias) | 頁面內容正常、無水平捲軸 | 捲動寬減視窗寬 −15px，側欄寬高差 [[0,0],[0,0],[0,0]]，含「心律不整」true，system light rgb(247, 248, 251) rgba(0, 0, 0, 0) | 通過 | — | — | 無 |
| 1024 | [知識 light](https://quiz.rnhighpass.com/learn/arrhythmias) | 頁面內容正常、無水平捲軸 | 捲動寬減視窗寬 −15px，側欄寬高差 [[0,0],[0,0],[0,0],[0,0],[0,0]]，含「心律不整」true，system light rgb(247, 248, 251) rgba(0, 0, 0, 0) | 通過 | — | — | 無 |
| 1440 | [知識 light](https://quiz.rnhighpass.com/learn/arrhythmias) | 頁面內容正常、無水平捲軸 | 捲動寬減視窗寬 −15px，側欄寬高差 [[0,0],[0,0],[0,0],[0,0],[0,0]]，含「心律不整」true，system light rgb(247, 248, 251) rgba(0, 0, 0, 0) | 通過 | — | — | 無 |
| 390 | [知識 dark](https://quiz.rnhighpass.com/learn/arrhythmias) | 頁面內容正常、無水平捲軸 | 橫溢 0px，側欄寬高差 [[0,0],[0,0],[0,0]]，含「心律不整」true，system dark rgb(16, 18, 23) rgb(16, 18, 23) | 通過 | — | — | 無 |
| 500 | [知識 dark](https://quiz.rnhighpass.com/learn/arrhythmias) | 頁面內容正常、無水平捲軸 | 橫溢 0px，側欄寬高差 [[0,0],[0,0],[0,0]]，含「心律不整」true，system dark rgb(16, 18, 23) rgb(16, 18, 23) | 通過 | — | — | 無 |
| 768 | [知識 dark](https://quiz.rnhighpass.com/learn/arrhythmias) | 頁面內容正常、無水平捲軸 | 捲動寬減視窗寬 −15px，側欄寬高差 [[0,0],[0,0],[0,0]]，含「心律不整」true，system dark rgb(16, 18, 23) rgb(16, 18, 23) | 通過 | — | — | 無 |
| 1024 | [知識 dark](https://quiz.rnhighpass.com/learn/arrhythmias) | 頁面內容正常、無水平捲軸 | 捲動寬減視窗寬 −15px，側欄寬高差 [[0,0],[0,0],[0,0],[0,0],[0,0]]，含「心律不整」true，system dark rgb(16, 18, 23) rgb(16, 18, 23) | 通過 | — | — | 無 |
| 1440 | [知識 dark](https://quiz.rnhighpass.com/learn/arrhythmias) | 頁面內容正常、無水平捲軸 | 捲動寬減視窗寬 −15px，側欄寬高差 [[0,0],[0,0],[0,0],[0,0],[0,0]]，含「心律不整」true，system dark rgb(16, 18, 23) rgb(16, 18, 23) | 通過 | — | — | 無 |
| 390 | [比較表 light](https://quiz.rnhighpass.com/tables/tbl_acid_base_disorders) | 頁面內容正常、無水平捲軸 | 橫溢 0px，側欄寬高差 []，含「酸」true，system light rgb(247, 248, 251) rgba(0, 0, 0, 0) | 通過 | — | — | 無 |
| 500 | [比較表 light](https://quiz.rnhighpass.com/tables/tbl_acid_base_disorders) | 頁面內容正常、無水平捲軸 | 橫溢 0px，側欄寬高差 []，含「酸」true，system light rgb(247, 248, 251) rgba(0, 0, 0, 0) | 通過 | — | — | 無 |
| 768 | [比較表 light](https://quiz.rnhighpass.com/tables/tbl_acid_base_disorders) | 頁面內容正常、無水平捲軸 | 捲動寬減視窗寬 −15px，側欄寬高差 []，含「酸」true，system light rgb(247, 248, 251) rgba(0, 0, 0, 0) | 通過 | — | — | 無 |
| 1024 | [比較表 light](https://quiz.rnhighpass.com/tables/tbl_acid_base_disorders) | 頁面內容正常、無水平捲軸 | 捲動寬減視窗寬 −15px，側欄寬高差 [[0,0]]，含「酸」true，system light rgb(247, 248, 251) rgba(0, 0, 0, 0) | 通過 | — | — | 無 |
| 1440 | [比較表 light](https://quiz.rnhighpass.com/tables/tbl_acid_base_disorders) | 頁面內容正常、無水平捲軸 | 捲動寬減視窗寬 −15px，側欄寬高差 [[0,0]]，含「酸」true，system light rgb(247, 248, 251) rgba(0, 0, 0, 0) | 通過 | — | — | 無 |
| 390 | [比較表 dark](https://quiz.rnhighpass.com/tables/tbl_acid_base_disorders) | 頁面內容正常、無水平捲軸 | 橫溢 0px，側欄寬高差 []，含「酸」true，system dark rgb(16, 18, 23) rgb(16, 18, 23) | 通過 | — | — | 無 |
| 500 | [比較表 dark](https://quiz.rnhighpass.com/tables/tbl_acid_base_disorders) | 頁面內容正常、無水平捲軸 | 橫溢 0px，側欄寬高差 []，含「酸」true，system dark rgb(16, 18, 23) rgb(16, 18, 23) | 通過 | — | — | 無 |
| 768 | [比較表 dark](https://quiz.rnhighpass.com/tables/tbl_acid_base_disorders) | 頁面內容正常、無水平捲軸 | 捲動寬減視窗寬 −15px，側欄寬高差 []，含「酸」true，system dark rgb(16, 18, 23) rgb(16, 18, 23) | 通過 | — | — | 無 |
| 1024 | [比較表 dark](https://quiz.rnhighpass.com/tables/tbl_acid_base_disorders) | 頁面內容正常、無水平捲軸 | 捲動寬減視窗寬 −15px，側欄寬高差 [[0,0]]，含「酸」true，system dark rgb(16, 18, 23) rgb(16, 18, 23) | 通過 | — | — | 無 |
| 1440 | [比較表 dark](https://quiz.rnhighpass.com/tables/tbl_acid_base_disorders) | 頁面內容正常、無水平捲軸 | 捲動寬減視窗寬 −15px，側欄寬高差 [[0,0]]，含「酸」true，system dark rgb(16, 18, 23) rgb(16, 18, 23) | 通過 | — | — | 無 |
| 390 | [訪客作答 light](https://quiz.rnhighpass.com/chapters/411/quiz) | 頁面內容正常、無水平捲軸 | 橫溢 0px，側欄寬高差 []，含「沒登入」true，system light rgb(247, 248, 251) rgba(0, 0, 0, 0) | 通過 | — | — | 無 |
| 500 | [訪客作答 light](https://quiz.rnhighpass.com/chapters/411/quiz) | 頁面內容正常、無水平捲軸 | 橫溢 0px，側欄寬高差 []，含「沒登入」true，system light rgb(247, 248, 251) rgba(0, 0, 0, 0) | 通過 | — | — | 無 |
| 768 | [訪客作答 light](https://quiz.rnhighpass.com/chapters/411/quiz) | 頁面內容正常、無水平捲軸 | 捲動寬減視窗寬 −15px，側欄寬高差 []，含「沒登入」true，system light rgb(247, 248, 251) rgba(0, 0, 0, 0) | 通過 | — | — | 無 |
| 1024 | [訪客作答 light](https://quiz.rnhighpass.com/chapters/411/quiz) | 頁面內容正常、無水平捲軸 | 捲動寬減視窗寬 −15px，側欄寬高差 [[0,0]]，含「沒登入」true，system light rgb(247, 248, 251) rgba(0, 0, 0, 0) | 通過 | — | — | 無 |
| 1440 | [訪客作答 light](https://quiz.rnhighpass.com/chapters/411/quiz) | 頁面內容正常、無水平捲軸 | 捲動寬減視窗寬 −15px，側欄寬高差 [[0,0]]，含「沒登入」true，system light rgb(247, 248, 251) rgba(0, 0, 0, 0) | 通過 | — | — | 無 |
| 390 | [訪客作答 dark](https://quiz.rnhighpass.com/chapters/411/quiz) | 頁面內容正常、無水平捲軸 | 橫溢 0px，側欄寬高差 []，含「沒登入」true，system dark rgb(16, 18, 23) rgb(16, 18, 23) | 通過 | — | — | 無 |
| 500 | [訪客作答 dark](https://quiz.rnhighpass.com/chapters/411/quiz) | 頁面內容正常、無水平捲軸 | 橫溢 0px，側欄寬高差 []，含「沒登入」true，system dark rgb(16, 18, 23) rgb(16, 18, 23) | 通過 | — | — | 無 |
| 768 | [訪客作答 dark](https://quiz.rnhighpass.com/chapters/411/quiz) | 頁面內容正常、無水平捲軸 | 捲動寬減視窗寬 −15px，側欄寬高差 []，含「沒登入」true，system dark rgb(16, 18, 23) rgb(16, 18, 23) | 通過 | — | — | 無 |
| 1024 | [訪客作答 dark](https://quiz.rnhighpass.com/chapters/411/quiz) | 頁面內容正常、無水平捲軸 | 捲動寬減視窗寬 −15px，側欄寬高差 [[0,0]]，含「沒登入」true，system dark rgb(16, 18, 23) rgb(16, 18, 23) | 通過 | — | — | 無 |
| 1440 | [訪客作答 dark](https://quiz.rnhighpass.com/chapters/411/quiz) | 頁面內容正常、無水平捲軸 | 捲動寬減視窗寬 −15px，側欄寬高差 [[0,0]]，含「沒登入」true，system dark rgb(16, 18, 23) rgb(16, 18, 23) | 通過 | — | — | 無 |
| 390 | [404 light](https://quiz.rnhighpass.com/chapters/999999) | 頁面內容正常、無水平捲軸 | 橫溢 0px，側欄寬高差 []，含「找不到」true，system light rgb(247, 248, 251) rgba(0, 0, 0, 0) | 通過 | — | — | Failed to load resource: the server responded with a status of 404 () https://quiz.rnhighpass.com/chapters/999999 |
| 500 | [404 light](https://quiz.rnhighpass.com/chapters/999999) | 頁面內容正常、無水平捲軸 | 橫溢 0px，側欄寬高差 []，含「找不到」true，system light rgb(247, 248, 251) rgba(0, 0, 0, 0) | 通過 | — | — | 無 |
| 768 | [404 light](https://quiz.rnhighpass.com/chapters/999999) | 頁面內容正常、無水平捲軸 | 捲動寬減視窗寬 −15px，側欄寬高差 []，含「找不到」true，system light rgb(247, 248, 251) rgba(0, 0, 0, 0) | 通過 | — | — | 無 |
| 1024 | [404 light](https://quiz.rnhighpass.com/chapters/999999) | 頁面內容正常、無水平捲軸 | 捲動寬減視窗寬 −15px，側欄寬高差 []，含「找不到」true，system light rgb(247, 248, 251) rgba(0, 0, 0, 0) | 通過 | — | — | 無 |
| 1440 | [404 light](https://quiz.rnhighpass.com/chapters/999999) | 頁面內容正常、無水平捲軸 | 捲動寬減視窗寬 −15px，側欄寬高差 []，含「找不到」true，system light rgb(247, 248, 251) rgba(0, 0, 0, 0) | 通過 | — | — | 無 |
| 390 | [404 dark](https://quiz.rnhighpass.com/chapters/999999) | 頁面內容正常、無水平捲軸 | 橫溢 0px，側欄寬高差 []，含「找不到」true，system dark rgb(16, 18, 23) rgb(16, 18, 23) | 通過 | — | — | 無 |
| 500 | [404 dark](https://quiz.rnhighpass.com/chapters/999999) | 頁面內容正常、無水平捲軸 | 橫溢 0px，側欄寬高差 []，含「找不到」true，system dark rgb(16, 18, 23) rgb(16, 18, 23) | 通過 | — | — | 無 |
| 768 | [404 dark](https://quiz.rnhighpass.com/chapters/999999) | 頁面內容正常、無水平捲軸 | 捲動寬減視窗寬 −15px，側欄寬高差 []，含「找不到」true，system dark rgb(16, 18, 23) rgb(16, 18, 23) | 通過 | — | — | 無 |
| 1024 | [404 dark](https://quiz.rnhighpass.com/chapters/999999) | 頁面內容正常、無水平捲軸 | 捲動寬減視窗寬 −15px，側欄寬高差 []，含「找不到」true，system dark rgb(16, 18, 23) rgb(16, 18, 23) | 通過 | — | — | 無 |
| 1440 | [404 dark](https://quiz.rnhighpass.com/chapters/999999) | 頁面內容正常、無水平捲軸 | 捲動寬減視窗寬 −15px，側欄寬高差 []，含「找不到」true，system dark rgb(16, 18, 23) rgb(16, 18, 23) | 通過 | — | — | 無 |

### E3-8.2

| 寬度 | 操作與網址 | 預期 | 實際 | 判定 | 嚴重度 | 截圖 | Console 紅字 |
|---:|---|---|---|---|---|---|---|
| 768 | [章節 light 開目錄](https://quiz.rnhighpass.com/chapters/411) | 頂欄單一返回、抽屜無遮擋 | 返回 1，入口 目錄，彈層 true | 需人看 | 低 | [圖](e3-astra/8-2-768-1.jpg) | 無 |
| 1024 | [章節 light 開目錄](https://quiz.rnhighpass.com/chapters/411) | 頂欄單一返回、抽屜無遮擋 | 返回 1，左側常駐目錄，未見浮動入口 | 🟡 預期可能過時 | 低 | [圖](e3-astra/8-2-1024-1.jpg) | 無 |
| 768 | [章節 dark 開目錄](https://quiz.rnhighpass.com/chapters/411) | 頂欄單一返回、抽屜無遮擋 | 返回 1，入口 目錄，彈層 true | 需人看 | 低 | [圖](e3-astra/8-2-768-2.jpg) | 無 |
| 1024 | [章節 dark 開目錄](https://quiz.rnhighpass.com/chapters/411) | 頂欄單一返回、抽屜無遮擋 | 返回 1，左側常駐目錄，未見浮動入口 | 🟡 預期可能過時 | 低 | [圖](e3-astra/8-2-1024-2.jpg) | 無 |
| 768 | [知識 light 開目錄](https://quiz.rnhighpass.com/learn/arrhythmias) | 頂欄單一返回、抽屜無遮擋 | 返回 1，入口 目錄，彈層 true | 需人看 | 低 | [圖](e3-astra/8-2-768-3.jpg) | 無 |
| 1024 | [知識 light 開目錄](https://quiz.rnhighpass.com/learn/arrhythmias) | 頂欄單一返回、抽屜無遮擋 | 返回 1，左側常駐目錄，未見浮動入口 | 🟡 預期可能過時 | 低 | [圖](e3-astra/8-2-1024-3.jpg) | 無 |
| 768 | [知識 dark 開目錄](https://quiz.rnhighpass.com/learn/arrhythmias) | 頂欄單一返回、抽屜無遮擋 | 返回 1，入口 目錄，彈層 true | 需人看 | 低 | [圖](e3-astra/8-2-768-4.jpg) | 無 |
| 1024 | [知識 dark 開目錄](https://quiz.rnhighpass.com/learn/arrhythmias) | 頂欄單一返回、抽屜無遮擋 | 返回 1，左側常駐目錄，未見浮動入口 | 🟡 預期可能過時 | 低 | [圖](e3-astra/8-2-1024-4.jpg) | 無 |

### E3-8.3

| 寬度 | 操作與網址 | 預期 | 實際 | 判定 | 嚴重度 | 截圖 | Console 紅字 |
|---:|---|---|---|---|---|---|---|
| 390 | [章節 light 捲到底](https://quiz.rnhighpass.com/chapters/411) | 浮動按鈕並排無重疊 | 訪客可見項目 返回、回到頂端、目錄 | 需人看 | 低 | [圖](e3-astra/8-3-390-1.jpg) | 無 |
| 500 | [章節 light 捲到底](https://quiz.rnhighpass.com/chapters/411) | 浮動按鈕並排無重疊 | 訪客可見項目 返回、回到頂端、目錄 | 需人看 | 低 | [圖](e3-astra/8-3-500-1.jpg) | 無 |
| 768 | [章節 light 捲到底](https://quiz.rnhighpass.com/chapters/411) | 浮動按鈕並排無重疊 | 訪客可見項目 返回、回到頂端、目錄 | 需人看 | 低 | [圖](e3-astra/8-3-768-1.jpg) | 無 |
| 1024 | [章節 light 捲到底](https://quiz.rnhighpass.com/chapters/411) | 浮動按鈕並排無重疊 | 訪客可見項目 返回、回到頂端 | 需人看 | 低 | [圖](e3-astra/8-3-1024-1.jpg) | 無 |
| 1440 | [章節 light 捲到底](https://quiz.rnhighpass.com/chapters/411) | 浮動按鈕並排無重疊 | 訪客可見項目 返回、回到頂端 | 需人看 | 低 | [圖](e3-astra/8-3-1440-1.jpg) | 無 |
| 390 | [章節 dark 捲到底](https://quiz.rnhighpass.com/chapters/411) | 浮動按鈕並排無重疊 | 訪客可見項目 返回、回到頂端、目錄 | 需人看 | 低 | [圖](e3-astra/8-3-390-2.jpg) | 無 |
| 500 | [章節 dark 捲到底](https://quiz.rnhighpass.com/chapters/411) | 浮動按鈕並排無重疊 | 訪客可見項目 返回、回到頂端、目錄 | 需人看 | 低 | [圖](e3-astra/8-3-500-2.jpg) | 無 |
| 768 | [章節 dark 捲到底](https://quiz.rnhighpass.com/chapters/411) | 浮動按鈕並排無重疊 | 訪客可見項目 返回、回到頂端、目錄 | 需人看 | 低 | [圖](e3-astra/8-3-768-2.jpg) | 無 |
| 1024 | [章節 dark 捲到底](https://quiz.rnhighpass.com/chapters/411) | 浮動按鈕並排無重疊 | 訪客可見項目 返回、回到頂端 | 需人看 | 低 | [圖](e3-astra/8-3-1024-2.jpg) | 無 |
| 1440 | [章節 dark 捲到底](https://quiz.rnhighpass.com/chapters/411) | 浮動按鈕並排無重疊 | 訪客可見項目 返回、回到頂端 | 需人看 | 低 | [圖](e3-astra/8-3-1440-2.jpg) | 無 |
| 390 | [知識 light 捲到底](https://quiz.rnhighpass.com/learn/arrhythmias) | 浮動按鈕並排無重疊 | 訪客可見項目 返回、回到頂端、目錄 | 需人看 | 低 | [圖](e3-astra/8-3-390-3.jpg) | 無 |
| 500 | [知識 light 捲到底](https://quiz.rnhighpass.com/learn/arrhythmias) | 浮動按鈕並排無重疊 | 訪客可見項目 返回、回到頂端、目錄 | 需人看 | 低 | [圖](e3-astra/8-3-500-3.jpg) | 無 |
| 768 | [知識 light 捲到底](https://quiz.rnhighpass.com/learn/arrhythmias) | 浮動按鈕並排無重疊 | 訪客可見項目 返回、回到頂端、目錄 | 需人看 | 低 | [圖](e3-astra/8-3-768-3.jpg) | 無 |
| 1024 | [知識 light 捲到底](https://quiz.rnhighpass.com/learn/arrhythmias) | 浮動按鈕並排無重疊 | 訪客可見項目 返回、回到頂端 | 需人看 | 低 | [圖](e3-astra/8-3-1024-3.jpg) | 無 |
| 1440 | [知識 light 捲到底](https://quiz.rnhighpass.com/learn/arrhythmias) | 浮動按鈕並排無重疊 | 訪客可見項目 返回、回到頂端 | 需人看 | 低 | [圖](e3-astra/8-3-1440-3.jpg) | 無 |
| 390 | [知識 dark 捲到底](https://quiz.rnhighpass.com/learn/arrhythmias) | 浮動按鈕並排無重疊 | 訪客可見項目 返回、回到頂端、目錄 | 需人看 | 低 | [圖](e3-astra/8-3-390-4.jpg) | 無 |
| 500 | [知識 dark 捲到底](https://quiz.rnhighpass.com/learn/arrhythmias) | 浮動按鈕並排無重疊 | 訪客可見項目 返回、回到頂端、目錄 | 需人看 | 低 | [圖](e3-astra/8-3-500-4.jpg) | 無 |
| 768 | [知識 dark 捲到底](https://quiz.rnhighpass.com/learn/arrhythmias) | 浮動按鈕並排無重疊 | 訪客可見項目 返回、回到頂端、目錄 | 需人看 | 低 | [圖](e3-astra/8-3-768-4.jpg) | 無 |
| 1024 | [知識 dark 捲到底](https://quiz.rnhighpass.com/learn/arrhythmias) | 浮動按鈕並排無重疊 | 訪客可見項目 返回、回到頂端 | 需人看 | 低 | [圖](e3-astra/8-3-1024-4.jpg) | 無 |
| 1440 | [知識 dark 捲到底](https://quiz.rnhighpass.com/learn/arrhythmias) | 浮動按鈕並排無重疊 | 訪客可見項目 返回、回到頂端 | 需人看 | 低 | [圖](e3-astra/8-3-1440-4.jpg) | 無 |
| 390 | [比較表 light 捲到底](https://quiz.rnhighpass.com/tables/tbl_acid_base_disorders) | 浮動按鈕並排無重疊 | 訪客可見項目 返回、回到頂端 | 需人看 | 低 | [圖](e3-astra/8-3-390-5.jpg) | 無 |
| 500 | [比較表 light 捲到底](https://quiz.rnhighpass.com/tables/tbl_acid_base_disorders) | 浮動按鈕並排無重疊 | 訪客可見項目 返回、回到頂端 | 需人看 | 低 | [圖](e3-astra/8-3-500-5.jpg) | 無 |
| 768 | [比較表 light 捲到底](https://quiz.rnhighpass.com/tables/tbl_acid_base_disorders) | 浮動按鈕並排無重疊 | 訪客可見項目 返回、回到頂端 | 需人看 | 低 | [圖](e3-astra/8-3-768-5.jpg) | 無 |
| 1024 | [比較表 light 捲到底](https://quiz.rnhighpass.com/tables/tbl_acid_base_disorders) | 浮動按鈕並排無重疊 | 訪客可見項目 返回、回到頂端 | 需人看 | 低 | [圖](e3-astra/8-3-1024-5.jpg) | 無 |
| 1440 | [比較表 light 捲到底](https://quiz.rnhighpass.com/tables/tbl_acid_base_disorders) | 浮動按鈕並排無重疊 | 訪客可見項目 返回、回到頂端 | 需人看 | 低 | [圖](e3-astra/8-3-1440-5.jpg) | 無 |
| 390 | [比較表 dark 捲到底](https://quiz.rnhighpass.com/tables/tbl_acid_base_disorders) | 浮動按鈕並排無重疊 | 訪客可見項目 返回、回到頂端 | 需人看 | 低 | [圖](e3-astra/8-3-390-6.jpg) | 無 |
| 500 | [比較表 dark 捲到底](https://quiz.rnhighpass.com/tables/tbl_acid_base_disorders) | 浮動按鈕並排無重疊 | 訪客可見項目 返回、回到頂端 | 需人看 | 低 | [圖](e3-astra/8-3-500-6.jpg) | 無 |
| 768 | [比較表 dark 捲到底](https://quiz.rnhighpass.com/tables/tbl_acid_base_disorders) | 浮動按鈕並排無重疊 | 訪客可見項目 返回、回到頂端 | 需人看 | 低 | [圖](e3-astra/8-3-768-6.jpg) | 無 |
| 1024 | [比較表 dark 捲到底](https://quiz.rnhighpass.com/tables/tbl_acid_base_disorders) | 浮動按鈕並排無重疊 | 訪客可見項目 返回、回到頂端 | 需人看 | 低 | [圖](e3-astra/8-3-1024-6.jpg) | 無 |
| 1440 | [比較表 dark 捲到底](https://quiz.rnhighpass.com/tables/tbl_acid_base_disorders) | 浮動按鈕並排無重疊 | 訪客可見項目 返回、回到頂端 | 需人看 | 低 | [圖](e3-astra/8-3-1440-6.jpg) | 無 |
| 390 | [訪客作答 light 捲到底](https://quiz.rnhighpass.com/chapters/411/quiz) | 浮動按鈕並排無重疊 | 訪客可見項目 瀏覽作答情形、回到頂端 | 需人看 | 低 | [圖](e3-astra/8-3-390-7.jpg) | 無 |
| 500 | [訪客作答 light 捲到底](https://quiz.rnhighpass.com/chapters/411/quiz) | 浮動按鈕並排無重疊 | 訪客可見項目 瀏覽作答情形、回到頂端 | 需人看 | 低 | [圖](e3-astra/8-3-500-7.jpg) | 無 |
| 768 | [訪客作答 light 捲到底](https://quiz.rnhighpass.com/chapters/411/quiz) | 浮動按鈕並排無重疊 | 訪客可見項目 瀏覽作答情形、回到頂端 | 需人看 | 低 | [圖](e3-astra/8-3-768-7.jpg) | 無 |
| 1024 | [訪客作答 light 捲到底](https://quiz.rnhighpass.com/chapters/411/quiz) | 浮動按鈕並排無重疊 | 訪客可見項目 瀏覽作答情形、回到頂端 | 需人看 | 低 | [圖](e3-astra/8-3-1024-7.jpg) | 無 |
| 1440 | [訪客作答 light 捲到底](https://quiz.rnhighpass.com/chapters/411/quiz) | 浮動按鈕並排無重疊 | 訪客可見項目 瀏覽作答情形、回到頂端 | 需人看 | 低 | [圖](e3-astra/8-3-1440-7.jpg) | 無 |
| 390 | [訪客作答 dark 捲到底](https://quiz.rnhighpass.com/chapters/411/quiz) | 浮動按鈕並排無重疊 | 訪客可見項目 瀏覽作答情形、回到頂端 | 需人看 | 低 | [圖](e3-astra/8-3-390-8.jpg) | 無 |
| 500 | [訪客作答 dark 捲到底](https://quiz.rnhighpass.com/chapters/411/quiz) | 浮動按鈕並排無重疊 | 訪客可見項目 瀏覽作答情形、回到頂端 | 需人看 | 低 | [圖](e3-astra/8-3-500-8.jpg) | 無 |
| 768 | [訪客作答 dark 捲到底](https://quiz.rnhighpass.com/chapters/411/quiz) | 浮動按鈕並排無重疊 | 訪客可見項目 瀏覽作答情形、回到頂端 | 需人看 | 低 | [圖](e3-astra/8-3-768-8.jpg) | 無 |
| 1024 | [訪客作答 dark 捲到底](https://quiz.rnhighpass.com/chapters/411/quiz) | 浮動按鈕並排無重疊 | 訪客可見項目 瀏覽作答情形、回到頂端 | 需人看 | 低 | [圖](e3-astra/8-3-1024-8.jpg) | 無 |
| 1440 | [訪客作答 dark 捲到底](https://quiz.rnhighpass.com/chapters/411/quiz) | 浮動按鈕並排無重疊 | 訪客可見項目 瀏覽作答情形、回到頂端 | 需人看 | 低 | [圖](e3-astra/8-3-1440-8.jpg) | 無 |

### E3-8.5

| 寬度 | 操作與網址 | 預期 | 實際 | 判定 | 嚴重度 | 截圖 | Console 紅字 |
|---:|---|---|---|---|---|---|---|
| 390 | [章節 light 鍵盤 Tab](https://quiz.rnhighpass.com/chapters/411) | 按鈕可達且焦點清楚 | 走到 18 個按鈕，起始候選 17，有外框或陰影的焦點 46，最多 240 次，需核對焦點可見性與未走到的項目 | 需人看 | 低 | [圖](e3-astra/8-5-390-1.jpg) | 無 |
| 500 | [章節 light 鍵盤 Tab](https://quiz.rnhighpass.com/chapters/411) | 按鈕可達且焦點清楚 | 走到 18 個按鈕，起始候選 17，有外框或陰影的焦點 46，最多 240 次，需核對焦點可見性與未走到的項目 | 需人看 | 低 | [圖](e3-astra/8-5-500-1.jpg) | 無 |
| 768 | [章節 light Esc](https://quiz.rnhighpass.com/chapters/411) | 收目錄 | 入口 目錄，殘留對話框 false | 通過 | — | — | 無 |
| 768 | [章節 light 鍵盤 Tab](https://quiz.rnhighpass.com/chapters/411) | 按鈕可達且焦點清楚 | 走到 17 個按鈕，起始候選 17，有外框或陰影的焦點 45，最多 240 次，需核對焦點可見性與未走到的項目 | 需人看 | 低 | [圖](e3-astra/8-5-768-1.jpg) | 無 |
| 1024 | [章節 light 鍵盤 Tab](https://quiz.rnhighpass.com/chapters/411) | 按鈕可達且焦點清楚 | 走到 18 個按鈕，起始候選 18，有外框或陰影的焦點 66，最多 240 次，需核對焦點可見性與未走到的項目 | 需人看 | 低 | [圖](e3-astra/8-5-1024-2.jpg) | 無 |
| 1440 | [章節 light 鍵盤 Tab](https://quiz.rnhighpass.com/chapters/411) | 按鈕可達且焦點清楚 | 走到 18 個按鈕，起始候選 18，有外框或陰影的焦點 66，最多 240 次，需核對焦點可見性與未走到的項目 | 需人看 | 低 | [圖](e3-astra/8-5-1440-1.jpg) | 無 |
| 390 | [章節 dark 鍵盤 Tab](https://quiz.rnhighpass.com/chapters/411) | 按鈕可達且焦點清楚 | 走到 18 個按鈕，起始候選 17，有外框或陰影的焦點 46，最多 240 次，需核對焦點可見性與未走到的項目 | 需人看 | 低 | [圖](e3-astra/8-5-390-2.jpg) | 無 |
| 500 | [章節 dark 鍵盤 Tab](https://quiz.rnhighpass.com/chapters/411) | 按鈕可達且焦點清楚 | 走到 18 個按鈕，起始候選 17，有外框或陰影的焦點 46，最多 240 次，需核對焦點可見性與未走到的項目 | 需人看 | 低 | [圖](e3-astra/8-5-500-2.jpg) | 無 |
| 768 | [章節 dark Esc](https://quiz.rnhighpass.com/chapters/411) | 收目錄 | 入口 目錄，殘留對話框 false | 通過 | — | — | 無 |
| 768 | [章節 dark 鍵盤 Tab](https://quiz.rnhighpass.com/chapters/411) | 按鈕可達且焦點清楚 | 走到 17 個按鈕，起始候選 17，有外框或陰影的焦點 45，最多 240 次，需核對焦點可見性與未走到的項目 | 需人看 | 低 | [圖](e3-astra/8-5-768-2.jpg) | 無 |
| 1024 | [章節 dark 鍵盤 Tab](https://quiz.rnhighpass.com/chapters/411) | 按鈕可達且焦點清楚 | 走到 18 個按鈕，起始候選 18，有外框或陰影的焦點 66，最多 240 次，需核對焦點可見性與未走到的項目 | 需人看 | 低 | [圖](e3-astra/8-5-1024-4.jpg) | 無 |
| 1440 | [章節 dark 鍵盤 Tab](https://quiz.rnhighpass.com/chapters/411) | 按鈕可達且焦點清楚 | 走到 18 個按鈕，起始候選 18，有外框或陰影的焦點 66，最多 240 次，需核對焦點可見性與未走到的項目 | 需人看 | 低 | [圖](e3-astra/8-5-1440-2.jpg) | 無 |
| 390 | [知識 light 鍵盤 Tab](https://quiz.rnhighpass.com/learn/arrhythmias) | 按鈕可達且焦點清楚 | 走到 125 個按鈕，起始候選 124，有外框或陰影的焦點 196，最多 240 次，需核對焦點可見性與未走到的項目 | 需人看 | 低 | [圖](e3-astra/8-5-390-3.jpg) | 無 |
| 500 | [知識 light 鍵盤 Tab](https://quiz.rnhighpass.com/learn/arrhythmias) | 按鈕可達且焦點清楚 | 走到 125 個按鈕，起始候選 124，有外框或陰影的焦點 196，最多 240 次，需核對焦點可見性與未走到的項目 | 需人看 | 低 | [圖](e3-astra/8-5-500-3.jpg) | 無 |
| 768 | [知識 light Esc](https://quiz.rnhighpass.com/learn/arrhythmias) | 收目錄 | 入口 目錄，殘留對話框 false | 通過 | — | — | 無 |
| 768 | [知識 light 鍵盤 Tab](https://quiz.rnhighpass.com/learn/arrhythmias) | 按鈕可達且焦點清楚 | 走到 129 個按鈕，起始候選 128，有外框或陰影的焦點 200，最多 240 次，需核對焦點可見性與未走到的項目 | 需人看 | 低 | [圖](e3-astra/8-5-768-3.jpg) | 無 |
| 1024 | [知識 light 鍵盤 Tab](https://quiz.rnhighpass.com/learn/arrhythmias) | 按鈕可達且焦點清楚 | 走到 131 個按鈕，起始候選 130，有外框或陰影的焦點 232，最多 240 次，需核對焦點可見性與未走到的項目 | 需人看 | 低 | [圖](e3-astra/8-5-1024-6.jpg) | 無 |
| 1440 | [知識 light 鍵盤 Tab](https://quiz.rnhighpass.com/learn/arrhythmias) | 按鈕可達且焦點清楚 | 走到 130 個按鈕，起始候選 130，有外框或陰影的焦點 231，最多 240 次，需核對焦點可見性與未走到的項目 | 需人看 | 低 | [圖](e3-astra/8-5-1440-3.jpg) | 無 |
| 390 | [知識 dark 鍵盤 Tab](https://quiz.rnhighpass.com/learn/arrhythmias) | 按鈕可達且焦點清楚 | 走到 125 個按鈕，起始候選 124，有外框或陰影的焦點 196，最多 240 次，需核對焦點可見性與未走到的項目 | 需人看 | 低 | [圖](e3-astra/8-5-390-4.jpg) | 無 |
| 500 | [知識 dark 鍵盤 Tab](https://quiz.rnhighpass.com/learn/arrhythmias) | 按鈕可達且焦點清楚 | 走到 125 個按鈕，起始候選 124，有外框或陰影的焦點 196，最多 240 次，需核對焦點可見性與未走到的項目 | 需人看 | 低 | [圖](e3-astra/8-5-500-4.jpg) | 無 |
| 768 | [知識 dark Esc](https://quiz.rnhighpass.com/learn/arrhythmias) | 收目錄 | 入口 目錄，殘留對話框 false | 通過 | — | — | 無 |
| 768 | [知識 dark 鍵盤 Tab](https://quiz.rnhighpass.com/learn/arrhythmias) | 按鈕可達且焦點清楚 | 走到 129 個按鈕，起始候選 128，有外框或陰影的焦點 200，最多 240 次，需核對焦點可見性與未走到的項目 | 需人看 | 低 | [圖](e3-astra/8-5-768-4.jpg) | 無 |
| 1024 | [知識 dark 鍵盤 Tab](https://quiz.rnhighpass.com/learn/arrhythmias) | 按鈕可達且焦點清楚 | 走到 131 個按鈕，起始候選 130，有外框或陰影的焦點 238，最多 240 次，需核對焦點可見性與未走到的項目 | 需人看 | 低 | [圖](e3-astra/8-5-1024-8.jpg) | 無 |
| 1440 | [知識 dark 鍵盤 Tab](https://quiz.rnhighpass.com/learn/arrhythmias) | 按鈕可達且焦點清楚 | 走到 130 個按鈕，起始候選 130，有外框或陰影的焦點 231，最多 240 次，需核對焦點可見性與未走到的項目 | 需人看 | 低 | [圖](e3-astra/8-5-1440-4.jpg) | 無 |
| 768 | [只按 Tab→Enter→Esc](https://quiz.rnhighpass.com/chapters/411) | 目錄可達、能開關 | 抵達 true，開啟 true，關閉 true | 通過 | — | — | 無 |
| 768 | [只按 Tab→Enter→Esc](https://quiz.rnhighpass.com/learn/arrhythmias) | 目錄可達、能開關 | 抵達 true，開啟 true，關閉 true | 通過 | — | — | 無 |

### E3-8.6

| 寬度 | 操作與網址 | 預期 | 實際 | 判定 | 嚴重度 | 截圖 | Console 紅字 |
|---:|---|---|---|---|---|---|---|
| 390 | [light 正反 Tab 各 12 次、Esc](https://quiz.rnhighpass.com/chapters/411) | 焦點留在面板並歸還 | 跑出 0 次，關閉 true，歸還 true | 通過 | — | — | 無 |
| 500 | [light 正反 Tab 各 12 次、Esc](https://quiz.rnhighpass.com/chapters/411) | 焦點留在面板並歸還 | 跑出 0 次，關閉 true，歸還 true | 通過 | — | — | 無 |
| 768 | [light 正反 Tab 各 12 次、Esc](https://quiz.rnhighpass.com/chapters/411) | 焦點留在面板並歸還 | 跑出 0 次，關閉 true，歸還 true | 通過 | — | — | 無 |
| 1024 | [light 正反 Tab 各 12 次、Esc](https://quiz.rnhighpass.com/chapters/411) | 焦點留在面板並歸還 | 跑出 0 次，關閉 true，歸還 true | 通過 | — | — | 無 |
| 1440 | [light 正反 Tab 各 12 次、Esc](https://quiz.rnhighpass.com/chapters/411) | 焦點留在面板並歸還 | 跑出 0 次，關閉 true，歸還 true | 通過 | — | — | 無 |
| 390 | [dark 正反 Tab 各 12 次、Esc](https://quiz.rnhighpass.com/chapters/411) | 焦點留在面板並歸還 | 跑出 0 次，關閉 true，歸還 true | 通過 | — | — | 無 |
| 500 | [dark 正反 Tab 各 12 次、Esc](https://quiz.rnhighpass.com/chapters/411) | 焦點留在面板並歸還 | 跑出 0 次，關閉 true，歸還 true | 通過 | — | — | 無 |
| 768 | [dark 正反 Tab 各 12 次、Esc](https://quiz.rnhighpass.com/chapters/411) | 焦點留在面板並歸還 | 跑出 0 次，關閉 true，歸還 true | 通過 | — | — | 無 |
| 1024 | [dark 正反 Tab 各 12 次、Esc](https://quiz.rnhighpass.com/chapters/411) | 焦點留在面板並歸還 | 跑出 0 次，關閉 true，歸還 true | 通過 | — | — | 無 |
| 1440 | [dark 正反 Tab 各 12 次、Esc](https://quiz.rnhighpass.com/chapters/411) | 焦點留在面板並歸還 | 跑出 0 次，關閉 true，歸還 true | 通過 | — | — | 無 |

### E3-8.9

| 寬度 | 操作與網址 | 預期 | 實際 | 判定 | 嚴重度 | 截圖 | Console 紅字 |
|---:|---|---|---|---|---|---|---|
| 1440 | [以暫存偏好設定 dark 後重載](https://quiz.rnhighpass.com/) | 保留外觀設定 | dark light rgb(16, 18, 23) rgb(16, 18, 23) | 通過 | — | — | 無 |
| 1440 | [以暫存偏好設定 light 後重載](https://quiz.rnhighpass.com/) | 保留外觀設定 | light dark rgb(247, 248, 251) rgba(0, 0, 0, 0) | 通過 | — | — | 無 |
| 1440 | [以暫存偏好設定 system 後重載](https://quiz.rnhighpass.com/) | 保留外觀設定 | system dark rgb(16, 18, 23) rgb(16, 18, 23) | 通過 | — | — | 無 |
| 390 | [首頁 light 切系統外觀](https://quiz.rnhighpass.com/) | 配色、裁切、背景與側欄可讀 | 橫溢 0px，側欄寬高差 []，含「開始讀書」true，system light rgb(247, 248, 251) rgba(0, 0, 0, 0) | 需人看 | 低 | [圖](e3-astra/8-9-390-1.jpg) | 無 |
| 500 | [首頁 light 切系統外觀](https://quiz.rnhighpass.com/) | 配色、裁切、背景與側欄可讀 | 橫溢 0px，側欄寬高差 []，含「開始讀書」true，system light rgb(247, 248, 251) rgba(0, 0, 0, 0) | 需人看 | 低 | [圖](e3-astra/8-9-500-1.jpg) | 無 |
| 768 | [首頁 light 切系統外觀](https://quiz.rnhighpass.com/) | 配色、裁切、背景與側欄可讀 | 捲動寬減視窗寬 −15px，側欄寬高差 []，含「開始讀書」true，system light rgb(247, 248, 251) rgba(0, 0, 0, 0) | 需人看 | 低 | [圖](e3-astra/8-9-768-1.jpg) | 無 |
| 1024 | [首頁 light 切系統外觀](https://quiz.rnhighpass.com/) | 配色、裁切、背景與側欄可讀 | 捲動寬減視窗寬 −15px，側欄寬高差 [[0,0]]，含「開始讀書」true，system light rgb(247, 248, 251) rgba(0, 0, 0, 0) | 需人看 | 低 | [圖](e3-astra/8-9-1024-1.jpg) | 無 |
| 1440 | [首頁 light 切系統外觀](https://quiz.rnhighpass.com/) | 配色、裁切、背景與側欄可讀 | 捲動寬減視窗寬 −15px，側欄寬高差 [[0,0]]，含「開始讀書」true，system light rgb(247, 248, 251) rgba(0, 0, 0, 0) | 需人看 | 低 | [圖](e3-astra/8-9-1440-1.jpg) | 無 |
| 390 | [首頁 dark 切系統外觀](https://quiz.rnhighpass.com/) | 配色、裁切、背景與側欄可讀 | 橫溢 0px，側欄寬高差 []，含「開始讀書」true，system dark rgb(16, 18, 23) rgb(16, 18, 23) | 需人看 | 低 | [圖](e3-astra/8-9-390-2.jpg) | 無 |
| 500 | [首頁 dark 切系統外觀](https://quiz.rnhighpass.com/) | 配色、裁切、背景與側欄可讀 | 橫溢 0px，側欄寬高差 []，含「開始讀書」true，system dark rgb(16, 18, 23) rgb(16, 18, 23) | 需人看 | 低 | [圖](e3-astra/8-9-500-2.jpg) | 無 |
| 768 | [首頁 dark 切系統外觀](https://quiz.rnhighpass.com/) | 配色、裁切、背景與側欄可讀 | 捲動寬減視窗寬 −15px，側欄寬高差 []，含「開始讀書」true，system dark rgb(16, 18, 23) rgb(16, 18, 23) | 需人看 | 低 | [圖](e3-astra/8-9-768-2.jpg) | 無 |
| 1024 | [首頁 dark 切系統外觀](https://quiz.rnhighpass.com/) | 配色、裁切、背景與側欄可讀 | 捲動寬減視窗寬 −15px，側欄寬高差 [[0,0]]，含「開始讀書」true，system dark rgb(16, 18, 23) rgb(16, 18, 23) | 需人看 | 低 | [圖](e3-astra/8-9-1024-2.jpg) | 無 |
| 1440 | [首頁 dark 切系統外觀](https://quiz.rnhighpass.com/) | 配色、裁切、背景與側欄可讀 | 捲動寬減視窗寬 −15px，側欄寬高差 [[0,0]]，含「開始讀書」true，system dark rgb(16, 18, 23) rgb(16, 18, 23) | 需人看 | 低 | [圖](e3-astra/8-9-1440-2.jpg) | 無 |
| 390 | [章節 light 切系統外觀](https://quiz.rnhighpass.com/chapters/411) | 配色、裁切、背景與側欄可讀 | 橫溢 0px，側欄寬高差 []，含「跨章」true，system light rgb(247, 248, 251) rgba(0, 0, 0, 0) | 需人看 | 低 | [圖](e3-astra/8-9-390-3.jpg) | 無 |
| 500 | [章節 light 切系統外觀](https://quiz.rnhighpass.com/chapters/411) | 配色、裁切、背景與側欄可讀 | 橫溢 0px，側欄寬高差 []，含「跨章」true，system light rgb(247, 248, 251) rgba(0, 0, 0, 0) | 需人看 | 低 | [圖](e3-astra/8-9-500-3.jpg) | 無 |
| 768 | [章節 light 切系統外觀](https://quiz.rnhighpass.com/chapters/411) | 配色、裁切、背景與側欄可讀 | 捲動寬減視窗寬 −15px，側欄寬高差 []，含「跨章」true，system light rgb(247, 248, 251) rgba(0, 0, 0, 0) | 需人看 | 低 | [圖](e3-astra/8-9-768-3.jpg) | 無 |
| 1024 | [章節 light 切系統外觀](https://quiz.rnhighpass.com/chapters/411) | 配色、裁切、背景與側欄可讀 | 捲動寬減視窗寬 −15px，側欄寬高差 [[0,0],[0,0]]，含「跨章」true，system light rgb(247, 248, 251) rgba(0, 0, 0, 0) | 需人看 | 低 | [圖](e3-astra/8-9-1024-3.jpg) | 無 |
| 1440 | [章節 light 切系統外觀](https://quiz.rnhighpass.com/chapters/411) | 配色、裁切、背景與側欄可讀 | 捲動寬減視窗寬 −15px，側欄寬高差 [[0,0],[0,0]]，含「跨章」true，system light rgb(247, 248, 251) rgba(0, 0, 0, 0) | 需人看 | 低 | [圖](e3-astra/8-9-1440-3.jpg) | 無 |
| 390 | [章節 dark 切系統外觀](https://quiz.rnhighpass.com/chapters/411) | 配色、裁切、背景與側欄可讀 | 橫溢 0px，側欄寬高差 []，含「跨章」true，system dark rgb(16, 18, 23) rgb(16, 18, 23) | 需人看 | 低 | [圖](e3-astra/8-9-390-4.jpg) | 無 |
| 500 | [章節 dark 切系統外觀](https://quiz.rnhighpass.com/chapters/411) | 配色、裁切、背景與側欄可讀 | 橫溢 0px，側欄寬高差 []，含「跨章」true，system dark rgb(16, 18, 23) rgb(16, 18, 23) | 需人看 | 低 | [圖](e3-astra/8-9-500-4.jpg) | 無 |
| 768 | [章節 dark 切系統外觀](https://quiz.rnhighpass.com/chapters/411) | 配色、裁切、背景與側欄可讀 | 捲動寬減視窗寬 −15px，側欄寬高差 []，含「跨章」true，system dark rgb(16, 18, 23) rgb(16, 18, 23) | 需人看 | 低 | [圖](e3-astra/8-9-768-4.jpg) | 無 |
| 1024 | [章節 dark 切系統外觀](https://quiz.rnhighpass.com/chapters/411) | 配色、裁切、背景與側欄可讀 | 捲動寬減視窗寬 −15px，側欄寬高差 [[0,0],[0,0]]，含「跨章」true，system dark rgb(16, 18, 23) rgb(16, 18, 23) | 需人看 | 低 | [圖](e3-astra/8-9-1024-4.jpg) | 無 |
| 1440 | [章節 dark 切系統外觀](https://quiz.rnhighpass.com/chapters/411) | 配色、裁切、背景與側欄可讀 | 捲動寬減視窗寬 −15px，側欄寬高差 [[0,0],[0,0]]，含「跨章」true，system dark rgb(16, 18, 23) rgb(16, 18, 23) | 需人看 | 低 | [圖](e3-astra/8-9-1440-4.jpg) | 無 |
| 390 | [知識 light 切系統外觀](https://quiz.rnhighpass.com/learn/arrhythmias) | 配色、裁切、背景與側欄可讀 | 橫溢 0px，側欄寬高差 [[0,0],[0,0],[0,0]]，含「心律不整」true，system light rgb(247, 248, 251) rgba(0, 0, 0, 0) | 需人看 | 低 | [圖](e3-astra/8-9-390-5.jpg) | 無 |
| 390 | [知識 light 圖片](https://quiz.rnhighpass.com/learn/arrhythmias) | 心電圖外淺框 | 竇性心搏過慢、竇性心搏過速 | 需人看 | 低 | [圖](e3-astra/8-9-390-6.jpg) | 無 |
| 500 | [知識 light 切系統外觀](https://quiz.rnhighpass.com/learn/arrhythmias) | 配色、裁切、背景與側欄可讀 | 橫溢 0px，側欄寬高差 [[0,0],[0,0],[0,0]]，含「心律不整」true，system light rgb(247, 248, 251) rgba(0, 0, 0, 0) | 需人看 | 低 | [圖](e3-astra/8-9-500-5.jpg) | 無 |
| 500 | [知識 light 圖片](https://quiz.rnhighpass.com/learn/arrhythmias) | 心電圖外淺框 | 竇性心搏過慢、竇性心搏過速 | 需人看 | 低 | [圖](e3-astra/8-9-500-6.jpg) | 無 |
| 768 | [知識 light 切系統外觀](https://quiz.rnhighpass.com/learn/arrhythmias) | 配色、裁切、背景與側欄可讀 | 捲動寬減視窗寬 −15px，側欄寬高差 [[0,0],[0,0],[0,0]]，含「心律不整」true，system light rgb(247, 248, 251) rgba(0, 0, 0, 0) | 需人看 | 低 | [圖](e3-astra/8-9-768-5.jpg) | 無 |
| 768 | [知識 light 圖片](https://quiz.rnhighpass.com/learn/arrhythmias) | 心電圖外淺框 | 竇性心搏過慢、竇性心搏過速 | 需人看 | 低 | [圖](e3-astra/8-9-768-6.jpg) | 無 |
| 1024 | [知識 light 切系統外觀](https://quiz.rnhighpass.com/learn/arrhythmias) | 配色、裁切、背景與側欄可讀 | 捲動寬減視窗寬 −15px，側欄寬高差 [[0,0],[0,0],[0,0],[0,0],[0,0]]，含「心律不整」true，system light rgb(247, 248, 251) rgba(0, 0, 0, 0) | 需人看 | 低 | [圖](e3-astra/8-9-1024-5.jpg) | 無 |
| 1024 | [知識 light 圖片](https://quiz.rnhighpass.com/learn/arrhythmias) | 心電圖外淺框 | 竇性心搏過慢、竇性心搏過速 | 需人看 | 低 | [圖](e3-astra/8-9-1024-6.jpg) | 無 |
| 1440 | [知識 light 切系統外觀](https://quiz.rnhighpass.com/learn/arrhythmias) | 配色、裁切、背景與側欄可讀 | 捲動寬減視窗寬 −15px，側欄寬高差 [[0,0],[0,0],[0,0],[0,0],[0,0]]，含「心律不整」true，system light rgb(247, 248, 251) rgba(0, 0, 0, 0) | 需人看 | 低 | [圖](e3-astra/8-9-1440-5.jpg) | 無 |
| 1440 | [知識 light 圖片](https://quiz.rnhighpass.com/learn/arrhythmias) | 心電圖外淺框 | 竇性心搏過慢、竇性心搏過速 | 需人看 | 低 | [圖](e3-astra/8-9-1440-6.jpg) | 無 |
| 390 | [知識 dark 切系統外觀](https://quiz.rnhighpass.com/learn/arrhythmias) | 配色、裁切、背景與側欄可讀 | 橫溢 0px，側欄寬高差 [[0,0],[0,0],[0,0]]，含「心律不整」true，system dark rgb(16, 18, 23) rgb(16, 18, 23) | 需人看 | 低 | [圖](e3-astra/8-9-390-7.jpg) | 無 |
| 390 | [知識 dark 圖片](https://quiz.rnhighpass.com/learn/arrhythmias) | 心電圖外淺框 | 竇性心搏過慢、竇性心搏過速 | 需人看 | 低 | [圖](e3-astra/8-9-390-8.jpg) | 無 |
| 500 | [知識 dark 切系統外觀](https://quiz.rnhighpass.com/learn/arrhythmias) | 配色、裁切、背景與側欄可讀 | 橫溢 0px，側欄寬高差 [[0,0],[0,0],[0,0]]，含「心律不整」true，system dark rgb(16, 18, 23) rgb(16, 18, 23) | 需人看 | 低 | [圖](e3-astra/8-9-500-7.jpg) | 無 |
| 500 | [知識 dark 圖片](https://quiz.rnhighpass.com/learn/arrhythmias) | 心電圖外淺框 | 竇性心搏過慢、竇性心搏過速 | 需人看 | 低 | [圖](e3-astra/8-9-500-8.jpg) | 無 |
| 768 | [知識 dark 切系統外觀](https://quiz.rnhighpass.com/learn/arrhythmias) | 配色、裁切、背景與側欄可讀 | 捲動寬減視窗寬 −15px，側欄寬高差 [[0,0],[0,0],[0,0]]，含「心律不整」true，system dark rgb(16, 18, 23) rgb(16, 18, 23) | 需人看 | 低 | [圖](e3-astra/8-9-768-7.jpg) | 無 |
| 768 | [知識 dark 圖片](https://quiz.rnhighpass.com/learn/arrhythmias) | 心電圖外淺框 | 竇性心搏過慢、竇性心搏過速 | 需人看 | 低 | [圖](e3-astra/8-9-768-8.jpg) | 無 |
| 1024 | [知識 dark 切系統外觀](https://quiz.rnhighpass.com/learn/arrhythmias) | 配色、裁切、背景與側欄可讀 | 捲動寬減視窗寬 −15px，側欄寬高差 [[0,0],[0,0],[0,0],[0,0],[0,0]]，含「心律不整」true，system dark rgb(16, 18, 23) rgb(16, 18, 23) | 需人看 | 低 | [圖](e3-astra/8-9-1024-7.jpg) | 無 |
| 1024 | [知識 dark 圖片](https://quiz.rnhighpass.com/learn/arrhythmias) | 心電圖外淺框 | 竇性心搏過慢、竇性心搏過速 | 需人看 | 低 | [圖](e3-astra/8-9-1024-8.jpg) | 無 |
| 1440 | [知識 dark 切系統外觀](https://quiz.rnhighpass.com/learn/arrhythmias) | 配色、裁切、背景與側欄可讀 | 捲動寬減視窗寬 −15px，側欄寬高差 [[0,0],[0,0],[0,0],[0,0],[0,0]]，含「心律不整」true，system dark rgb(16, 18, 23) rgb(16, 18, 23) | 需人看 | 低 | [圖](e3-astra/8-9-1440-7.jpg) | 無 |
| 1440 | [知識 dark 圖片](https://quiz.rnhighpass.com/learn/arrhythmias) | 心電圖外淺框 | 竇性心搏過慢、竇性心搏過速 | 需人看 | 低 | [圖](e3-astra/8-9-1440-8.jpg) | 無 |
| 390 | [比較表 light 切系統外觀](https://quiz.rnhighpass.com/tables/tbl_acid_base_disorders) | 配色、裁切、背景與側欄可讀 | 橫溢 0px，側欄寬高差 []，含「酸」true，system light rgb(247, 248, 251) rgba(0, 0, 0, 0) | 需人看 | 低 | [圖](e3-astra/8-9-390-9.jpg) | 無 |
| 500 | [比較表 light 切系統外觀](https://quiz.rnhighpass.com/tables/tbl_acid_base_disorders) | 配色、裁切、背景與側欄可讀 | 橫溢 0px，側欄寬高差 []，含「酸」true，system light rgb(247, 248, 251) rgba(0, 0, 0, 0) | 需人看 | 低 | [圖](e3-astra/8-9-500-9.jpg) | 無 |
| 768 | [比較表 light 切系統外觀](https://quiz.rnhighpass.com/tables/tbl_acid_base_disorders) | 配色、裁切、背景與側欄可讀 | 捲動寬減視窗寬 −15px，側欄寬高差 []，含「酸」true，system light rgb(247, 248, 251) rgba(0, 0, 0, 0) | 需人看 | 低 | [圖](e3-astra/8-9-768-9.jpg) | 無 |
| 1024 | [比較表 light 切系統外觀](https://quiz.rnhighpass.com/tables/tbl_acid_base_disorders) | 配色、裁切、背景與側欄可讀 | 捲動寬減視窗寬 −15px，側欄寬高差 [[0,0]]，含「酸」true，system light rgb(247, 248, 251) rgba(0, 0, 0, 0) | 需人看 | 低 | [圖](e3-astra/8-9-1024-9.jpg) | 無 |
| 1440 | [比較表 light 切系統外觀](https://quiz.rnhighpass.com/tables/tbl_acid_base_disorders) | 配色、裁切、背景與側欄可讀 | 捲動寬減視窗寬 −15px，側欄寬高差 [[0,0]]，含「酸」true，system light rgb(247, 248, 251) rgba(0, 0, 0, 0) | 需人看 | 低 | [圖](e3-astra/8-9-1440-9.jpg) | 無 |
| 390 | [比較表 dark 切系統外觀](https://quiz.rnhighpass.com/tables/tbl_acid_base_disorders) | 配色、裁切、背景與側欄可讀 | 橫溢 0px，側欄寬高差 []，含「酸」true，system dark rgb(16, 18, 23) rgb(16, 18, 23) | 需人看 | 低 | [圖](e3-astra/8-9-390-10.jpg) | 無 |
| 500 | [比較表 dark 切系統外觀](https://quiz.rnhighpass.com/tables/tbl_acid_base_disorders) | 配色、裁切、背景與側欄可讀 | 橫溢 0px，側欄寬高差 []，含「酸」true，system dark rgb(16, 18, 23) rgb(16, 18, 23) | 需人看 | 低 | [圖](e3-astra/8-9-500-10.jpg) | 無 |
| 768 | [比較表 dark 切系統外觀](https://quiz.rnhighpass.com/tables/tbl_acid_base_disorders) | 配色、裁切、背景與側欄可讀 | 捲動寬減視窗寬 −15px，側欄寬高差 []，含「酸」true，system dark rgb(16, 18, 23) rgb(16, 18, 23) | 需人看 | 低 | [圖](e3-astra/8-9-768-10.jpg) | 無 |
| 1024 | [比較表 dark 切系統外觀](https://quiz.rnhighpass.com/tables/tbl_acid_base_disorders) | 配色、裁切、背景與側欄可讀 | 捲動寬減視窗寬 −15px，側欄寬高差 [[0,0]]，含「酸」true，system dark rgb(16, 18, 23) rgb(16, 18, 23) | 需人看 | 低 | [圖](e3-astra/8-9-1024-10.jpg) | 無 |
| 1440 | [比較表 dark 切系統外觀](https://quiz.rnhighpass.com/tables/tbl_acid_base_disorders) | 配色、裁切、背景與側欄可讀 | 捲動寬減視窗寬 −15px，側欄寬高差 [[0,0]]，含「酸」true，system dark rgb(16, 18, 23) rgb(16, 18, 23) | 需人看 | 低 | [圖](e3-astra/8-9-1440-10.jpg) | 無 |
| 390 | [訪客作答 light 切系統外觀](https://quiz.rnhighpass.com/chapters/411/quiz) | 配色、裁切、背景與側欄可讀 | 橫溢 0px，側欄寬高差 []，含「沒登入」true，system light rgb(247, 248, 251) rgba(0, 0, 0, 0) | 需人看 | 低 | [圖](e3-astra/8-9-390-11.jpg) | 無 |
| 500 | [訪客作答 light 切系統外觀](https://quiz.rnhighpass.com/chapters/411/quiz) | 配色、裁切、背景與側欄可讀 | 橫溢 0px，側欄寬高差 []，含「沒登入」true，system light rgb(247, 248, 251) rgba(0, 0, 0, 0) | 需人看 | 低 | [圖](e3-astra/8-9-500-11.jpg) | 無 |
| 768 | [訪客作答 light 切系統外觀](https://quiz.rnhighpass.com/chapters/411/quiz) | 配色、裁切、背景與側欄可讀 | 捲動寬減視窗寬 −15px，側欄寬高差 []，含「沒登入」true，system light rgb(247, 248, 251) rgba(0, 0, 0, 0) | 需人看 | 低 | [圖](e3-astra/8-9-768-11.jpg) | 無 |
| 1024 | [訪客作答 light 切系統外觀](https://quiz.rnhighpass.com/chapters/411/quiz) | 配色、裁切、背景與側欄可讀 | 捲動寬減視窗寬 −15px，側欄寬高差 [[0,0]]，含「沒登入」true，system light rgb(247, 248, 251) rgba(0, 0, 0, 0) | 需人看 | 低 | [圖](e3-astra/8-9-1024-11.jpg) | 無 |
| 1440 | [訪客作答 light 切系統外觀](https://quiz.rnhighpass.com/chapters/411/quiz) | 配色、裁切、背景與側欄可讀 | 捲動寬減視窗寬 −15px，側欄寬高差 [[0,0]]，含「沒登入」true，system light rgb(247, 248, 251) rgba(0, 0, 0, 0) | 需人看 | 低 | [圖](e3-astra/8-9-1440-11.jpg) | 無 |
| 390 | [訪客作答 dark 切系統外觀](https://quiz.rnhighpass.com/chapters/411/quiz) | 配色、裁切、背景與側欄可讀 | 橫溢 0px，側欄寬高差 []，含「沒登入」true，system dark rgb(16, 18, 23) rgb(16, 18, 23) | 需人看 | 低 | [圖](e3-astra/8-9-390-12.jpg) | 無 |
| 500 | [訪客作答 dark 切系統外觀](https://quiz.rnhighpass.com/chapters/411/quiz) | 配色、裁切、背景與側欄可讀 | 橫溢 0px，側欄寬高差 []，含「沒登入」true，system dark rgb(16, 18, 23) rgb(16, 18, 23) | 需人看 | 低 | [圖](e3-astra/8-9-500-12.jpg) | 無 |
| 768 | [訪客作答 dark 切系統外觀](https://quiz.rnhighpass.com/chapters/411/quiz) | 配色、裁切、背景與側欄可讀 | 捲動寬減視窗寬 −15px，側欄寬高差 []，含「沒登入」true，system dark rgb(16, 18, 23) rgb(16, 18, 23) | 需人看 | 低 | [圖](e3-astra/8-9-768-12.jpg) | 無 |
| 1024 | [訪客作答 dark 切系統外觀](https://quiz.rnhighpass.com/chapters/411/quiz) | 配色、裁切、背景與側欄可讀 | 捲動寬減視窗寬 −15px，側欄寬高差 [[0,0]]，含「沒登入」true，system dark rgb(16, 18, 23) rgb(16, 18, 23) | 需人看 | 低 | [圖](e3-astra/8-9-1024-12.jpg) | 無 |
| 1440 | [訪客作答 dark 切系統外觀](https://quiz.rnhighpass.com/chapters/411/quiz) | 配色、裁切、背景與側欄可讀 | 捲動寬減視窗寬 −15px，側欄寬高差 [[0,0]]，含「沒登入」true，system dark rgb(16, 18, 23) rgb(16, 18, 23) | 需人看 | 低 | [圖](e3-astra/8-9-1440-12.jpg) | 無 |
| 390 | [404 light 切系統外觀](https://quiz.rnhighpass.com/chapters/999999) | 配色、裁切、背景與側欄可讀 | 橫溢 0px，側欄寬高差 []，含「找不到」true，system light rgb(247, 248, 251) rgba(0, 0, 0, 0) | 需人看 | 低 | [圖](e3-astra/8-9-390-13.jpg) | 無 |
| 500 | [404 light 切系統外觀](https://quiz.rnhighpass.com/chapters/999999) | 配色、裁切、背景與側欄可讀 | 橫溢 0px，側欄寬高差 []，含「找不到」true，system light rgb(247, 248, 251) rgba(0, 0, 0, 0) | 需人看 | 低 | [圖](e3-astra/8-9-500-13.jpg) | 無 |
| 768 | [404 light 切系統外觀](https://quiz.rnhighpass.com/chapters/999999) | 配色、裁切、背景與側欄可讀 | 捲動寬減視窗寬 −15px，側欄寬高差 []，含「找不到」true，system light rgb(247, 248, 251) rgba(0, 0, 0, 0) | 需人看 | 低 | [圖](e3-astra/8-9-768-13.jpg) | 無 |
| 1024 | [404 light 切系統外觀](https://quiz.rnhighpass.com/chapters/999999) | 配色、裁切、背景與側欄可讀 | 捲動寬減視窗寬 −15px，側欄寬高差 []，含「找不到」true，system light rgb(247, 248, 251) rgba(0, 0, 0, 0) | 需人看 | 低 | [圖](e3-astra/8-9-1024-13.jpg) | 無 |
| 1440 | [404 light 切系統外觀](https://quiz.rnhighpass.com/chapters/999999) | 配色、裁切、背景與側欄可讀 | 捲動寬減視窗寬 −15px，側欄寬高差 []，含「找不到」true，system light rgb(247, 248, 251) rgba(0, 0, 0, 0) | 需人看 | 低 | [圖](e3-astra/8-9-1440-13.jpg) | 無 |
| 390 | [404 dark 切系統外觀](https://quiz.rnhighpass.com/chapters/999999) | 配色、裁切、背景與側欄可讀 | 橫溢 0px，側欄寬高差 []，含「找不到」true，system dark rgb(16, 18, 23) rgb(16, 18, 23) | 需人看 | 低 | [圖](e3-astra/8-9-390-14.jpg) | 無 |
| 500 | [404 dark 切系統外觀](https://quiz.rnhighpass.com/chapters/999999) | 配色、裁切、背景與側欄可讀 | 橫溢 0px，側欄寬高差 []，含「找不到」true，system dark rgb(16, 18, 23) rgb(16, 18, 23) | 需人看 | 低 | [圖](e3-astra/8-9-500-14.jpg) | 無 |
| 768 | [404 dark 切系統外觀](https://quiz.rnhighpass.com/chapters/999999) | 配色、裁切、背景與側欄可讀 | 捲動寬減視窗寬 −15px，側欄寬高差 []，含「找不到」true，system dark rgb(16, 18, 23) rgb(16, 18, 23) | 需人看 | 低 | [圖](e3-astra/8-9-768-14.jpg) | 無 |
| 1024 | [404 dark 切系統外觀](https://quiz.rnhighpass.com/chapters/999999) | 配色、裁切、背景與側欄可讀 | 捲動寬減視窗寬 −15px，側欄寬高差 []，含「找不到」true，system dark rgb(16, 18, 23) rgb(16, 18, 23) | 需人看 | 低 | [圖](e3-astra/8-9-1024-14.jpg) | 無 |
| 1440 | [404 dark 切系統外觀](https://quiz.rnhighpass.com/chapters/999999) | 配色、裁切、背景與側欄可讀 | 捲動寬減視窗寬 −15px，側欄寬高差 []，含「找不到」true，system dark rgb(16, 18, 23) rgb(16, 18, 23) | 需人看 | 低 | [圖](e3-astra/8-9-1440-14.jpg) | 無 |

### E3-8.10

| 寬度 | 操作與網址 | 預期 | 實際 | 判定 | 嚴重度 | 截圖 | Console 紅字 |
|---:|---|---|---|---|---|---|---|
| 390 | [首頁 light 390→1440→390](https://quiz.rnhighpass.com/) | 還原排版 | 回到 390，橫溢 0px | 需人看 | 低 | [圖](e3-astra/8-10-390-1.jpg) | 無 |
| 390 | [首頁 dark 390→1440→390](https://quiz.rnhighpass.com/) | 還原排版 | 回到 390，橫溢 0px | 需人看 | 低 | [圖](e3-astra/8-10-390-2.jpg) | 無 |
| 390 | [章節 light 390→1440→390](https://quiz.rnhighpass.com/chapters/411) | 還原排版 | 回到 390，橫溢 0px | 需人看 | 低 | [圖](e3-astra/8-10-390-3.jpg) | 無 |
| 390 | [章節 dark 390→1440→390](https://quiz.rnhighpass.com/chapters/411) | 還原排版 | 回到 390，橫溢 0px | 需人看 | 低 | [圖](e3-astra/8-10-390-4.jpg) | 無 |
| 390 | [知識 light 390→1440→390](https://quiz.rnhighpass.com/learn/arrhythmias) | 還原排版 | 回到 390，橫溢 0px | 需人看 | 低 | [圖](e3-astra/8-10-390-5.jpg) | 無 |
| 390 | [知識 dark 390→1440→390](https://quiz.rnhighpass.com/learn/arrhythmias) | 還原排版 | 回到 390，橫溢 0px | 需人看 | 低 | [圖](e3-astra/8-10-390-6.jpg) | 無 |
| 390 | [比較表 light 390→1440→390](https://quiz.rnhighpass.com/tables/tbl_acid_base_disorders) | 還原排版 | 回到 390，橫溢 0px | 需人看 | 低 | [圖](e3-astra/8-10-390-7.jpg) | 無 |
| 390 | [比較表 dark 390→1440→390](https://quiz.rnhighpass.com/tables/tbl_acid_base_disorders) | 還原排版 | 回到 390，橫溢 0px | 需人看 | 低 | [圖](e3-astra/8-10-390-8.jpg) | 無 |
| 390 | [訪客作答 light 390→1440→390](https://quiz.rnhighpass.com/chapters/411/quiz) | 還原排版 | 回到 390，橫溢 0px | 需人看 | 低 | [圖](e3-astra/8-10-390-9.jpg) | 無 |
| 390 | [訪客作答 dark 390→1440→390](https://quiz.rnhighpass.com/chapters/411/quiz) | 還原排版 | 回到 390，橫溢 0px | 需人看 | 低 | [圖](e3-astra/8-10-390-10.jpg) | 無 |
| 390 | [404 light 390→1440→390](https://quiz.rnhighpass.com/chapters/999999) | 還原排版 | 回到 390，橫溢 0px | 需人看 | 低 | [圖](e3-astra/8-10-390-11.jpg) | 無 |
| 390 | [404 dark 390→1440→390](https://quiz.rnhighpass.com/chapters/999999) | 還原排版 | 回到 390，橫溢 0px | 需人看 | 低 | [圖](e3-astra/8-10-390-12.jpg) | 無 |

## A 審查（12-15）

- ❌ 0 筆。🟡 29 筆都是 E3 文件預期過時（名稱、入口、1024 改常駐目錄、登入提示計次規則、綠界短網址），A 已改 e3 文件，不是網站問題
- A 抽看發現 1 筆低：E3-8.9 390 淺色知識頁「心律不整」心電圖尚未載入時，「點擊放大」標籤被擠成直排並疊到上方表格（`8-9-390-6`）；載入後正常（深色同頁 `8-9-390-8` 正常）。根因是圖片沒預留寬高，併入第三梯次 C12（題圖寬高 CLS）一起處理
- 「需人看」176 筆：A 已抽看 E3-8.3、8.9 縮圖；E3-1.1（3 秒看懂）、E3-4.3（系統頁從哪讀起）、E3-4.14（頁碼與括號）留給 E3-11 Muse 黑箱回歸時人看
