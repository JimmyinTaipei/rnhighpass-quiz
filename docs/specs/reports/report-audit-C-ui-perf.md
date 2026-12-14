# C 組稽核｜UI、RWD、深色模式、無障礙與前端效能

2026-12-14 · 本機 HEAD `4cb3e952` · 依據 [設計規範](../../網站/UI/設計規範.md) 第三、十二、十八節及 [元件橫向比較](../../網站/UI/元件橫向比較.md) F-3c、P4、T2。

**優先修正選項破圖時的誤答路徑，再處理 768px 閱讀頁與浮鈕的遮擋。** 共 16 項，高 1、中 11、低 4。高代表可能改變作答資料，中代表操作、辨識、可及性或版面受影響，低代表一致性、維護或待量測的最佳化。

僅讀取本機原始碼及靜態資料，執行指定腳本、TSX 語法樹篩查、色碼計算與尺寸推算。未啟動網站、建置、連網或使用瀏覽器。以下路徑相對於專案根目錄，尺寸以根字級 16px、無捲軸寬度估算。標為「風險」者需用實際字型、裝置或操作確認。未量測 CLS、請求瀑布、打包大小或讀屏輸出。

## 基準

| 檢查 | 結果 | 解讀 |
|---|---|---|
| `node scripts/check-ui.mjs` | exit 0，九項均與基準相等，兩份深色宣告一致 | 色碼、預設色盤、白底黑字及 div/span onClick 均 0。任意字級 5、預設字級 65、圓角 6、陰影 1、舊按鈕字串 3。腳本第 19 行排除考場、開發頁，不驗證實際前景背景配對。 |
| `node scripts/test-notes-contrast.mjs` | exit 0，四色 × 兩模式全過 | 預設及紅藍綠字最低為淺色淡粉紅底綠字 5.33453、深色霧藍底紅字 6.18394。每組另測 4,096 個補償後自訂色，最低顯示 4.50000。Node 的 MODULE_TYPELESS_PACKAGE_JSON 為執行腳本時的警告。 |

## 四個斷點

| 寬度 | 靜態判讀 |
|---|---|
| 390px | 主欄扣兩側各 16px 後剩 358px。底欄高 56px 加安全區，外框留 72px 加安全區。正常有目錄時，目錄鈕、回頂鈕底距各為 64、116px 加安全區。需注意儲存失敗提示、無頁尾抽屜及長題組按鈕。 |
| 768px | 手機頂底欄持續到 1024px，章節／疾病已進入容器雙欄。章節白卡內可用約 422px，工具列偏寬。知識文章仍為單欄。答案表與回頂鈕開始碰撞。 |
| 1024px | 全站側欄展開 240px 或收合 68px，主區剩 784 或 956px。展開時章節白卡內約 438px。回頂按鈕在右側留白不足時退回 24px 符合規範。 |
| 1440px | 兩階外框 896／1152px，一般內欄 864／1120px。閱讀頁使用 864px 中欄，但三欄兩側不等寬。首頁內欄另少 16px。 |

## 發現與修法

### C01　高｜選項內的圖片重試可能觸發作答

- **位置**　`src/components/quiz/QuestionCard.tsx:291–307,396–405`、`src/components/ui/primitives.tsx:302–325`、`src/components/mock-exam/RichText.tsx:40–49`、`src/components/ui/ExamImage.tsx:30–50`。
- **影響**　四種寬度、兩種外觀，可作答且選項行內圖載入失敗時。外層是有 onClick 的 radio 按鈕，失敗分支在內部再放重試按鈕。重試沒有阻止冒泡，可能同時選答，登入時還可能寫入紀錄。掃描 `public/content-data/papers/*.json` 9,210 題，找到 105-2_PC_011、108-2_PC_051 共 7 個含 Markdown 圖片的 A–D 選項。
- **修法**　將重試移到選項按鈕外同列，保留對應圖片名稱。先阻止重試點擊冒泡，再消除巢狀按鈕。以兩題模擬載圖失敗，驗證點擊、Enter、空白鍵重試後選項和作答紀錄不變。

### C02　中｜直式 iPad 返回重複，常駐目錄上下界未扣除導覽

- **位置**　`src/components/shell/MobileTopBar.tsx:25–43`、`src/components/reading/ReadingFrame.tsx:30–34`、`ReadingSidebar.tsx:105–112`、`DiseaseSidebar.tsx:34–38`（後兩檔同目錄）、`src/components/learn/ArticleShell.tsx:302–308`、`src/components/dashboard/StatsToc.tsx:130–133`、`src/app/globals.css:589–591,611–622`。
- **影響**　768–1023px、有上層目的地時。頂欄已有返回，文章／統計另有 md 到 lg 返回。章節／疾病的 @3xl 在 768px 即顯示常駐目錄和返回，這時 desk-bar 仍為 0。目錄 sticky 距頂 16px，會進入至少 48px 的頂欄範圍，最高 100dvh 減 32px 也未扣底欄。
- **修法**　lg 以下只保留頂欄返回。目錄改為同時滿足 lg 和容器寬度才常駐，抽屜用互補條件。若保留平板雙欄，依實際頂底欄高度設定 sticky 和可捲高度。

### C03　中｜答案表、返回膠囊與回頂鈕使用不同斷點及寬度

- **位置**　`src/components/shell/ScrollTopButton.tsx:12–16,47–73,112`、`src/components/quiz/WrongQuestionList.tsx:354–362`、`src/components/chain/ChainReturnPill.tsx:91–105`、`src/app/(site)/layout.tsx:63–65`。
- **影響**　768px 捲離答案格且回頂鈕可見時，無安全區的回頂鈕距底 72–116px，答案表 80–124px，垂直重合 36px，右距只差 12px。返回膠囊也占答案表同一位置。1440px 標準頁若留白足夠，公式按 44px 圓鈕計算，較寬膠囊共用相同右距，超過 60px 的部分會伸入內容。
- **修法**　共用一個浮動欄，統一 lg 切換。按可見項目垂直排列，桌面以最寬控制項量測可用空間，優先對齊按鈕左緣。

### C04　中｜作答儲存失敗提示覆蓋目錄或回頂鈕

- **位置**　`src/components/shell/AnswerOutboxSync.tsx:277–293`、`src/components/shell/TocDrawer.tsx:65–73`、`src/components/shell/ScrollTopButton.tsx:112`、`src/app/(site)/layout.tsx:63–68`。
- **影響**　登入且有失敗項目時，390／768px 提示距底 68px 加安全區，和目錄的 64px 或無目錄時回頂的 72px 相近。都是 z-30，提示後掛載。1024px 或桌面寬版退回右下角時也有交集。提示可持續存在，會擋住操作。
- **修法**　將可操作的失敗提示加入同一浮動欄，或放在頁面文流內，保留「查看」及讀屏通知。驗收時要同時顯示失敗提示與目錄。

### C05　中｜章節操作列和長題組翻頁有橫向溢出風險

- **位置**　`src/components/reading/ViewControls.tsx:57–99`、`src/components/reading/ReadingControls.tsx:45–66`、`src/components/reading/ChapterActions.tsx:97–106`、`src/components/quiz/PagedQuestionList.tsx:59–63,365–378`、`src/components/ui/primitives.tsx:41–50,69–77`。
- **影響**　768／1024px 雙欄的題目瀏覽，外列可換行，內層四個完整文字按鈕仍在單行。依 13px 字、圖示、間距和內距估約 460px 以上，超過 422／438px。390px 疾病頁每組 10 題時，例「思覺失調症」167 題，第 13 組兩側皆有三位數範圍，兩個不斷行大按鈕可能超過 358px。
- **修法**　內列加 flex-wrap，依容器寬度切短標籤。翻頁窄版保留「上一組／下一組」，完整題號放第二行或 aria-label。以第 13 組及放大文字驗收。

### C06　中｜PWA 無頁尾抽屜與部分貼邊控制項缺安全距

- **位置**　`src/app/layout.tsx:57–63`、`src/components/ui/overlays.tsx:180–193`、`src/app/globals.css:894–907`、`src/components/notes/TargetNotesDrawer.tsx:106–108,231–241`、`src/components/quiz/ChapterQuizRunner.tsx:1993,2084–2086`、`src/components/shell/MobileTabBar.tsx:32–35`。
- **影響**　390px 和 iPad 主畫面模式。Sheet 只有 footer 使用底部 inset，作答設定和筆記抽屜無 footer，末端只留 16px。作答列 md:py-3 覆蓋手機底距，橫向裝置的底部導覽和作答列也未取左右 inset。安全區大於內距時末端控制項有遮擋風險。
- **修法**　無 footer 時在可捲內容尾端取 max(既有內距, env(safe-area-inset-bottom))。md 以上仍保留底部安全距，左右比照 `globals.css:533–536` 的表格閱讀器，避免重複加距。

### C07　中｜檢討頁題號兩種外觀皆低於 AA

- **位置**　`src/components/quiz/WrongQuestionList.tsx:253–266,359–361`、`src/app/globals.css:71,170,678,970,983`。
- **影響**　全裝置。15px 題號使用 text-blue-accent。淺色 #6592CD 對 #FFFFFF 為 3.208:1，深色 #386EB5 對 #181C24 為 3.304:1，皆低於一般文字 4.5:1。「答案表」也用相同字色，半透明背景需另算。
- **修法**　文字改 text-blue-deep 或 text-ink-strong。浮鈕使用實底或按最差背景驗證。把這兩種文字用途加入對比測試。

### C08　中｜章節選中列的三科淺色文字未達 AA

- **位置**　`src/components/reading/ChapterPicker.tsx:72–73,149–152`、`src/components/reading/TopicTree.tsx:79–88`、`src/components/reading/ReadingSidebar.tsx:105,124–129`、`src/app/globals.css:43–61,1033–1046`、`src/components/dev/UiGallery.tsx:402`。
- **影響**　手機抽屜和寬版常駐目錄。15px 的 subj-deep 在 subj-light 上，BM 4.458、FA 4.154、MS 4.160，均低於 4.5。展示頁此配對只設 3，容易漏報。
- **修法**　選中列改 text-subj-ink，章號和題數另外核對，正文測試門檻改 4.5。五科完整計算見下表。

### C09　中｜知識面板宣告模態但鍵盤焦點可離開

- **位置**　`src/components/learn/KnowledgePanel.tsx:34–62,140–163,339–364`、`src/components/ui/overlays.tsx:20–30,93–96`。
- **影響**　全寬度鍵盤、外接鍵盤與輔助技術。兩版皆有 dialog、aria-modal 和名稱，開啟後聚焦、處理 Esc 並鎖捲動，但鎖捲動只改 overflow，背景未 inert，也無 Tab 循環。焦點可進入被遮住的內容。
- **修法**　使用原生 dialog.showModal() 包住既有動畫內容，或使背景 inert 並限制焦點。確認正反向 Tab、內層表格閱讀器 Esc、關閉後回焦。

### C10　中｜編輯表單的可見標籤未與控制項連結

- **位置**　`src/components/admin/QuestionEditForm.tsx:100–124`、`src/components/admin/TableEditForm.tsx:97–121,142–152`、`src/components/learn/KnowledgeEditors.tsx:75–81,111–121`、`src/components/admin/ReportAdminRow.tsx:83–89`。
- **影響**　全裝置，有編輯權限及後台使用者。題目、表名和說明的 label 與欄位平行且缺 htmlFor/id，表頭和儲存格沒有個別名稱。知識編輯欄位缺名稱，回覆欄只靠 placeholder，輸入後提示消失。
- **修法**　用 useId 產生唯一前綴並綁定，表格補列號與欄名，回覆可見範圍用 aria-describedby 持續說明。

### C11　中｜題組手機面板指向隱藏頁籤

- **位置**　`src/components/quiz/PagedQuestionList.tsx:241–272,345–355`、`src/components/ui/controls.tsx:101–125`。
- **影響**　390px 多組題目時，sm 以下改用步進和選單，畫面仍保留 tabpanel，aria-labelledby 指向 display:none 的 qgroup-N。被直接引用的隱藏文字仍可能提供名稱，但讀屏操作樹沒有對應的可操作 tab。寬版 tab 也未反向連到 panel。
- **修法**　依 T2 將兩版視為分頁，提供「第幾組／題號範圍」的區域標題和目前頁語意。若保留 Tabs，僅寬版用 tabpanel，補齊有效的 panel 關聯。

### C12　中｜延遲載入的題圖與知識附圖缺少版面預留

- **位置**　`src/components/ui/ExamImage.tsx:8–15,74–83`、`src/components/quiz/QuestionCard.tsx:357–366`、`src/components/mock-exam/RichText.tsx:40–49`、`src/components/learn/ZoomableFigureImage.tsx:157`。
- **影響**　全裝置冷快取或慢速載圖。題圖只有最大尺寸，行內圖至多指定寬度，知識縮圖也沒有固有寬高。圖片解碼後可能推動選項或正文，窄螢幕更明顯。未量得 CLS 分數。
- **修法**　產製靜態資料時附原圖寬高，傳入 img 並用自動高度維持比例，破圖替代區也保留尺寸。用慢速網路確認選項位置穩定。

### C13　低｜首頁內欄與閱讀頁中心線未完全對齊

- **位置**　`src/components/home/HomeDashboardView.tsx:69–72`、`src/components/reading/ReadingFrame.tsx:30–31`、`src/components/learn/ArticleShell.tsx:302`、`src/app/(site)/learn/(browse)/layout.tsx:12`、`src/components/shell/AppSidebar.tsx:31–34,147–149`。
- **影響**　1440px。首頁 md:px-6 使 1152px 外框剩 1104px，較規範少 16px。三欄閱讀頁若全站側欄寬 240px，扣頁邊 32、欄距 48 和正文 864 後僅剩 256px，左右分得 240／16px，白卡中心比同側欄狀態的標準頁偏右 112px。收合至 68px 時左右為 240／188px，偏右 26px。白卡寬度仍達標。
- **修法**　首頁統一 px-4。三欄完全對稱需容器至少 1424px，較窄時明訂優先保留欄寬或置中，採兩欄或可收合目錄。避免保證無法同時成立的幾何條件。

### C14　低｜手寫分段與部分膠囊仍有不同熱區

- **位置**　`src/components/reading/ViewControls.tsx:59–95`、`src/components/reading/ChapterActions.tsx:97–106`、`src/components/quiz/DiseaseTagPopover.tsx:15`、`src/app/(site)/diseases/[tag]/page.tsx:141–149`、`src/lib/ui.ts:7–21,33`。
- **影響**　各寬度，尤其觸控。章節切換仍手寫 segmented 和 aria-pressed，與共用 radio 方向鍵行為不同。答案及匯出仍引用舊字串。疾病標籤 min-h-8 和疾病頁知識連結沒有共用膠囊向外擴大的熱區，約 30–32px。
- **修法**　接回 Segmented、buttonClass 及 LINK_PILL 的共用尺寸與焦點樣式，保留原本 URL、連結與 popover 行為，至少提供 44px 熱區。

### C15　低｜已移除的固定開始列仍推高浮鈕，側欄有不可達分支

- **位置**　`src/components/quiz/PracticeSetup.tsx:50,174–185,563–575`、`src/app/globals.css:14–17`、`src/components/shell/AppSidebar.tsx:31–34,119–149,165–193,209–214`、`src/lib/ui.ts:27,30,36`。
- **影響**　390／768px 刷題設定的開始列已進入正常文流，但掛載仍將回頂偏移從 1rem 改成 5rem，無故多移 64px。預設斷點下側欄按鈕只在 lg 以上顯示，開浮層卻要求小於 1024px，浮層本身又是 lg:block。mode 未選 wide。src 內 pillTint、pillSubject、buttonLarge 僅見宣告。
- **修法**　移除過期標記與計數器。平板沿用底欄時刪除不可達的側欄浮層和 wide 樣式，確認沒有外部引用後再清除舊匯出。

### C16　低｜根版型載入全站字型，主站正文使用系統字

- **位置**　`src/app/layout.tsx:2,9–17,71–79`、`src/app/globals.css:234–242,692–695`、`src/components/notebook/NotebookList.tsx:654`、`src/components/notes/Editor.tsx:292`。
- **影響**　所有裝置冷啟動。根層宣告兩套 Latin 字型並掛到 html，主站正文由系統字覆蓋，Mono 只在局部使用。存在首頁提前下載不使用字型的風險，不能據此認定已發生額外請求或字型 CLS。
- **修法**　檢查正式建置的 preload 與首頁實際字型使用，將特定路由才需要的字型下移，非首屏字型關閉預載。保留主站系統字。

## 補充核對與通過項目

下表取 `src/app/globals.css:43–61,985–990,1033–1046` 的不透明 sRGB 值，按線性化相對亮度計算 (較亮值 + 0.05) / (較暗值 + 0.05)。一般文字門檻 4.5，判斷用未四捨五入值。

| 科目 | 淺 deep/light | 淺 ink/light | 深 deep/light | 深 ink/light | 深 on-deep/deep |
|---|---:|---:|---:|---:|---:|
| BM | **4.458** | 11.115 | 7.619 | 13.791 | 8.958 |
| FA | **4.154** | 10.174 | 8.254 | 13.665 | 10.100 |
| MS | **4.160** | 9.759 | 8.133 | 13.686 | 10.243 |
| OP | 5.296 | 12.063 | 6.656 | 13.294 | 8.624 |
| PC | 4.983 | 11.026 | 7.630 | 13.677 | 9.103 |

- **兩階寬度和返回**　搜尋、設定、單卷、作答、表單與寬版清單外框核對符合分級，例如 `src/components/search/SearchApp.tsx:359`、`src/app/(site)/settings/page.tsx:55`、`src/components/plan/PlanHubView.tsx:112`。一般返回鍵在 `src/components/shell/TitleBack.tsx:51–75` 量測 108px 留白。首頁有 data-content-frame，其餘由 main 量測。列印、仿真考場、錯誤卡和有意保留淺底的醫學圖按規範分開看待。
- **下拉、圖示及對話框**　`src/components/tables/SystemDropdown.tsx:49–94,118–148` 有方向鍵、首尾、Esc、回焦與選取語意。主站仍有 `src/components/learn/FilterSheet.tsx:17–38` 與 `src/components/quiz/ChapterQuizRunner.tsx:2014–2038` 的透明原生 select，有名稱和用途，保留原生選取器合理。共用 IconButton 在 `src/components/ui/primitives.tsx:100–114` 要求 label。Dialog／Sheet 使用 `src/components/ui/overlays.tsx:93,149,180–188` 的 showModal 和標題關聯，無須重複加模態角色。
- **表格與分段**　`src/components/tables/ComparisonTableView.tsx:57–61` 的 720px 表有獨立橫捲容器，`src/components/exams/ExamTrendsView.tsx:413–417,797–801` 也有橫捲。共用 Segmented 在 `src/components/ui/controls.tsx:75–85`、`src/app/globals.css:788–811` 使用 nowrap。趨勢排序三個四字選項估 250px，390px 一般卡片可容納，未確認預設字級下獨立溢出。放大字級需另驗。
- **載入時機**　`src/components/notes/QuestionNotes.tsx:22`、`NotesBook.tsx:22`、`AskAI.tsx:235`（同目錄）均以 next/dynamic、ssr:false 載入 Editor。`src/components/dashboard/DailyChart.tsx:3–4,34`、`UsageChart.tsx:3,21` 是自製圖表，未見重型圖表套件，沒有足夠依據要求拆包。搜尋空查詢會提前返回（`src/lib/local-search/client.ts:79–100`），題目資料待展開才抓（`src/components/search/SearchApp.tsx:884–891`），刷題不選歷史條件時不抓答題狀態（`src/components/quiz/PracticeSetup.tsx:214–228`）。
- **長清單**　`src/components/quiz/PagedQuestionList.tsx:81–83,174,349–359` 只逐步掛載到訪過的題組，舊組保留以維持狀態。疾病頁 `src/app/(site)/diseases/[tag]/page.tsx:219–234` 仍對全部題目建立節點。建議用 167 題樣本量測首屏傳輸和逐組瀏覽後記憶體，再決定是否分批傳送，避免遺失未存狀態。
