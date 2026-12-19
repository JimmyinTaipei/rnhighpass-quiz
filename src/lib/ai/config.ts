// 2026-12-12 核對 Google Gemini Developer API，Standard 文字價（美元／百萬 tokens）。
// https://ai.google.dev/gemini-api/docs/models
// https://ai.google.dev/gemini-api/docs/pricing
// https://ai.google.dev/api/generate-content
// https://ai.google.dev/gemini-api/docs/thinking?generate-content=true
// 12-19 快速改用 gemini-helium（與 Hydrogen 同價，思考維持 MEDIUM）。Gemini 4 起改用 thinkingLevel。思考也計入輸出上限，估價用的思考量不是 API 參數。
export const AI_MODELS = {
  fast: {
    id: "gemini-helium",
    name: "Helium",
    label: "快速",
    inputUsdPerMTok: 1.5,
    outputUsdPerMTok: 7.5,
    thinkingLevel: "MEDIUM",
    estimatedThoughts: 1024,
    estimatedSeconds: 20, // 12-15 Neon 實測 13–45 秒
    maxOutputTokens: 3072,
    maxAnswerChars: 1200,
  },
  careful: {
    id: "gemini-4-neon",
    name: "Neon",
    label: "仔細",
    inputUsdPerMTok: 3,
    outputUsdPerMTok: 15,
    thinkingLevel: "HIGH",
    estimatedThoughts: 2048,
    estimatedSeconds: 30, // 12-15 Neon 實測 16–45 秒
    maxOutputTokens: 6144,
    maxAnswerChars: 3000,
  },
} as const;
export type Mode = keyof typeof AI_MODELS;
export const USD_TO_TWD = 32;
export const CSP_ENFORCE = true;
export const GEMINI_ORIGIN = "https://generativelanguage.googleapis.com";
export const DEFAULT_BUDGET = 300;

// 以百萬分之一元累計，避免逐次四捨五入。
export function microTwd(mode: Mode, input: number, output: number) {
  const model = AI_MODELS[mode];
  return (input * model.inputUsdPerMTok + output * model.outputUsdPerMTok) * USD_TO_TWD;
}
export function price(mode: Mode) {
  return (microTwd(mode, 1500, 700 + AI_MODELS[mode].estimatedThoughts) / 1e6).toFixed(2);
}

export const AI_PUBLIC = true;
export const AI_SCOPE_PUBLIC = {
  question: true,
  kb: true,
  table: true,
} as const;
export type AiScope = keyof typeof AI_SCOPE_PUBLIC;
