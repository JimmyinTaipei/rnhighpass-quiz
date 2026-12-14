import { isBonusAnswer, OPTION_KEYS, parseAcceptedAnswers } from "@/lib/quiz-utils";
import type { Question } from "@/lib/types";
import { examImageSrc, RichText } from "@/components/mock-exam/RichText";

export interface ExplanationSource {
  key_point?: string | null;
  correct_reason?: string | null;
  wrong_options_reason?: string | null;
  extra_notes?: string | null;
  explanation_text?: string | null;
}

/** 詳解四欄(沒有就用 explanation_text)，與 QuestionCard 的顯示規則一致；皆無內容時回空陣列 */
export function explanationParts(q: ExplanationSource): { label: string; text: string }[] {
  const parts = [
    { label: "考點", text: q.key_point?.trim() },
    { label: "正解原因", text: q.correct_reason?.trim() },
    { label: "其他選項為何錯", text: q.wrong_options_reason?.trim() },
    { label: "延伸提醒", text: q.extra_notes?.trim() },
  ].filter((p): p is { label: string; text: string } => !!p.text);
  if (parts.length > 0) return parts;
  const fallback = q.explanation_text?.trim();
  return fallback ? [{ label: "詳解", text: fallback }] : [];
}

export function answerLabel(q: Question): string {
  if (isBonusAnswer(q.answer)) return "送分";
  const accepted = parseAcceptedAnswers(q.answer);
  if (accepted.length === 0) return q.answer.trim() || "—";
  return accepted.join("、");
}

export function PrintExplanation({ question }: { question: Question }) {
  return (
    <div className="mt-2 space-y-1 border-l-2 border-line pl-3 text-xs leading-relaxed">
      {explanationParts(question).map((p) => (
        <p key={p.label} className="whitespace-pre-wrap">
          <strong className="text-blue-deep">{p.label}：</strong>
          {p.text}
        </p>
      ))}
    </div>
  );
}

/** 一題的列印版。選項一律依原始 A–D 順序(不打亂)，方便對照答案。 */
export function PrintQuestion({
  question,
  no,
  showAnswer,
}: {
  question: Question;
  no: number;
  showAnswer: boolean;
}) {
  const options = [question.option_a, question.option_b, question.option_c, question.option_d];
  const imageOnly = Boolean(question.images?.length) && options.every((text) => !text?.trim());
  const bonus = isBonusAnswer(question.answer);
  const accepted = parseAcceptedAnswers(question.answer);
  return (
    <article className="break-inside-avoid border-b border-line py-3 text-sm">
      <div className="mb-1 flex items-baseline gap-2">
        <span className="font-bold text-blue-deep tabular-nums">{no}.</span>
        <span className="text-xs text-ink-muted">{question.source_text}</span>
      </div>
      <p className="mb-2 whitespace-pre-wrap leading-relaxed text-ink-strong">
        <RichText text={question.stem} />
      </p>
      {question.images?.map((filename) => (
        // eslint-disable-next-line @next/next/no-img-element -- 列印原卷附圖，依紙張限制高度
        <img
          key={filename}
          src={examImageSrc(filename)}
          alt="題目附圖"
          className="mb-2 max-h-96 max-w-full break-inside-avoid object-contain print:max-h-[9cm]"
        />
      ))}
      <ol className={imageOnly ? "flex gap-4 pl-1" : "space-y-0.5 pl-1"}>
        {OPTION_KEYS.map((key, i) =>
          imageOnly || options[i] ? (
            <li
              key={key}
              className={
                showAnswer && (bonus || accepted.includes(key))
                  ? "font-bold text-correct-ink"
                  : "text-ink-strong"
              }
            >
              ({key}) {!imageOnly && <RichText text={options[i]} />}
            </li>
          ) : null,
        )}
      </ol>
      {showAnswer && (
        <>
          <p className="mt-2 text-xs font-bold text-blue-deep">答案：{answerLabel(question)}</p>
          <PrintExplanation question={question} />
        </>
      )}
    </article>
  );
}
