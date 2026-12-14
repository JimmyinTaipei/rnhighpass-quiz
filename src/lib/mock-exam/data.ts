import {
  MOCK_PAPERS,
  MOCK_PAPER_LOADERS,
  type MockQuestionData,
} from "@/data/mock-exam";
import { getContentSource } from "@/lib/content";
import { isMockOnly } from "@/lib/site-mode";
import { isMockGroupId, type MockGroupId, type PaperKey } from "./labels";

// 題目來源依部署而不同：
// - 模擬考站(exam.rnhighpass.com，SITE_MODE=mock)：打包好的 JSON
//   (由 database/scripts/export_mock_papers.py 產生)，不連 Supabase——
//   那個站公開免登入，帶 anon key 上去等於把整個題庫(含詳解、筆記卡)開放給任何人抓取。
// - 主站的「歷年考題模擬」：透過 src/lib/content 依 D4/D5 讀靜態檔（預設）或 Supabase。

export interface ExamPaper {
  sitting: string;
  isMakeup: boolean;
  groupId: MockGroupId;
  questionCount: number;
}

/** 考卷清單，新到舊排序 */
export async function getExamPapers(): Promise<ExamPaper[]> {
  if (!isMockOnly()) return (await getContentSource()).getExamPapers();
  return MOCK_PAPERS.filter((p) => isMockGroupId(p.groupId))
    .map((p) => ({
      sitting: p.sitting,
      // 匯出的都是正式考試(補考沒有放上模擬考站)
      isMakeup: false,
      groupId: p.groupId as MockGroupId,
      questionCount: p.questionCount,
    }))
    .sort((a, b) => b.sitting.localeCompare(a.sitting));
}

/** 考試中會用到的題目欄位；主站歷年考題模擬額外帶詳解供成績頁展開檢討，獨立考場站維持不含詳解；管理者預覽待發布修訂時會標記 preview_edit */
export type MockQuestion = MockQuestionData & {
  preview_edit?: boolean;
  key_point?: string | null;
  correct_reason?: string | null;
  wrong_options_reason?: string | null;
  extra_notes?: string | null;
  explanation_text?: string | null;
};

export async function getMockExamPaper(
  paper: PaperKey,
  groupId: MockGroupId,
): Promise<MockQuestion[]> {
  if (!isMockOnly()) return (await getContentSource()).getMockExamPaper(paper, groupId);
  if (paper.isMakeup) return [];
  const load = MOCK_PAPER_LOADERS[`${paper.sitting}_${groupId}`];
  if (!load) return [];
  return load();
}
