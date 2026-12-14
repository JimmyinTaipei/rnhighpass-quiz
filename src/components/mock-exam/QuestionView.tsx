"use client";

import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { OPTION_KEYS, type OptionKey } from "@/lib/quiz-utils";
import type { MockQuestion } from "@/lib/mock-exam/data";
import { ChainOriginContext } from "@/components/chain/ChainLink";
import { ExamImage } from "@/components/ui/ExamImage";
import {
  RichText,
  examImageSrc,
  retryOptionInlineImages,
  updateFailedInlineImages,
  type FailedInlineImage,
} from "./RichText";

const OPTION_FIELD: Record<OptionKey, "option_a" | "option_b" | "option_c" | "option_d"> = {
  A: "option_a",
  B: "option_b",
  C: "option_c",
  D: "option_d",
};

export function optionText(question: MockQuestion, key: OptionKey) {
  return question[OPTION_FIELD[key]];
}

export function QuestionStem({ question }: { question: MockQuestion }) {
  return (
    <>
      <p className="mb-3 leading-relaxed text-strong">
        <RichText text={question.stem} />
      </p>
      {question.images.map((filename) => (
        <ExamImage
          key={filename}
          src={examImageSrc(filename)}
          alt="題目附圖"
          className="mb-3 max-h-[28rem] max-w-full rounded border border-card-border"
        />
      ))}
    </>
  );
}

interface QuestionViewProps {
  question: MockQuestion;
  number: number;
  points: number;
  /** 顯示順序(位置 -> 原始字母) */
  order: OptionKey[];
  /** 已選的原始字母 */
  selected: OptionKey | undefined;
  zoom: number;
  onSelect: (original: OptionKey) => void;
  onZoom: (zoom: number) => void;
}

export function QuestionView({
  question,
  number,
  points,
  order,
  selected,
  zoom,
  onSelect,
  onZoom,
}: QuestionViewProps) {
  const [imageState, setImageState] = useState<{
    questionId: string;
    failedByOption: Record<string, FailedInlineImage[]>;
    retryAttempts: Record<string, number>;
  }>({ questionId: question.id, failedByOption: {}, retryAttempts: {} });
  const failedByOption = imageState.questionId === question.id ? imageState.failedByOption : {};
  const retryAttempts = imageState.questionId === question.id ? imageState.retryAttempts : {};
  const handleImageFailedChange = (optionKey: OptionKey, image: FailedInlineImage, failed: boolean) => {
    setImageState((prev) => {
      const base =
        prev.questionId === question.id
          ? prev
          : { questionId: question.id, failedByOption: {}, retryAttempts: {} };
      return {
        ...base,
        failedByOption: updateFailedInlineImages(base.failedByOption, optionKey, image, failed),
      };
    });
  };
  const handleRetryOptionImages = (optionKey: OptionKey) => {
    setImageState((prev) => {
      if (prev.questionId !== question.id) return prev;
      const next = retryOptionInlineImages(prev.failedByOption, prev.retryAttempts, optionKey);
      return { questionId: question.id, ...next };
    });
  };
  const pointsLabel = Number.isInteger(points) ? points : points.toFixed(2);
  return (
    <ChainOriginContext.Provider value={question.id}>
    <section data-chain-id={question.id}>
      <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        <span className="text-base text-strong">
          第 <span className="font-bold text-incorrect">{number}</span> 題（{pointsLabel}分）
        </span>
        <span className="flex items-center text-xs">
          <button
            type="button"
            onClick={() => onZoom(Math.min(200, zoom + 10))}
            className="-my-2 inline-flex min-h-(--tap) min-w-(--tap) items-center justify-center text-incorrect underline hover:opacity-70"
          >
            放大
          </button>
          <button
            type="button"
            onClick={() => onZoom(100)}
            className="-my-2 inline-flex min-h-(--tap) min-w-(--tap) items-center justify-center text-incorrect underline hover:opacity-70"
          >
            還原
          </button>
          <button
            type="button"
            onClick={() => onZoom(Math.max(70, zoom - 10))}
            className="-my-2 inline-flex min-h-(--tap) min-w-(--tap) items-center justify-center text-accent underline hover:opacity-70"
          >
            縮小
          </button>
          <span className="ml-1 text-muted">（顯示比例：{zoom}%）</span>
        </span>
      </div>

      <div style={{ fontSize: `${zoom}%` }}>
        <QuestionStem question={question} />

        {question.images.length === 0 && OPTION_KEYS.every((k) => !optionText(question, k)?.trim()) && (
          <p className="mt-3 rounded-btn bg-warning/10 px-3 py-2 text-sm text-ink">
            本題選項文字尚未建檔，請先略過（作答不影響其他題目）。
          </p>
        )}
        <fieldset className="mt-4 space-y-2">
          <legend className="sr-only">第 {number} 題選項</legend>
          {order.map((original, position) => {
            const displayKey = OPTION_KEYS[position];
            const text = optionText(question, original);
            const checked = selected === original;
            const failedImages = failedByOption[original] ?? [];
            return (
              <div key={original} className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
                <label
                  className={`flex min-w-0 flex-1 cursor-pointer items-start gap-3 rounded-btn border px-3 py-2.5 transition-colors ${
                    checked
                      ? "border-accent bg-light"
                      : "border-transparent hover:border-card-border hover:bg-page"
                  }`}
                >
                  <input
                    type="radio"
                    name={`q-${question.id}`}
                    checked={checked}
                    onChange={() => onSelect(original)}
                    className="mt-1.5 size-4 shrink-0 accent-[var(--color-deep)]"
                  />
                  <span className="shrink-0 text-strong">({displayKey})</span>
                  <span className="text-strong">
                    {text ? (
                      <RichText
                        text={text}
                        inlineImages={{
                          externalRetry: true,
                          retryAttempts,
                          onImageFailedChange: (img, failed) => handleImageFailedChange(original, img, failed),
                        }}
                      />
                    ) : null}
                  </span>
                </label>
                {failedImages.length > 0 && (
                  <button
                    type="button"
                    aria-label={`重試載入選項 (${displayKey}) 圖片（${failedImages.map((img) => img.alt).join("、")}）`}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      handleRetryOptionImages(original);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.stopPropagation();
                      }
                    }}
                    className="inline-flex min-h-(--tap) shrink-0 items-center gap-1.5 rounded-btn border border-card-border bg-page px-3 text-xs font-medium text-deep hover:bg-light"
                  >
                    <RotateCcw size={13} aria-hidden />
                    重試圖片
                  </button>
                )}
              </div>
            );
          })}
        </fieldset>
      </div>
    </section>
    </ChainOriginContext.Provider>
  );
}
