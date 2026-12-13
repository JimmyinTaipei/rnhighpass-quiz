"use client";

import { useEffect, useMemo, useState } from "react";
import { RotateCcw } from "lucide-react";
import { ChapterQuizRunner } from "@/components/quiz/ChapterQuizRunner";
import { CurrentPageLogin } from "@/components/auth/CurrentPageLogin";
import { Skeleton } from "@/components/ui/Skeleton";
import { Button, Card, EmptyState, LinkButton } from "@/components/ui/primitives";
import {
  readResumableQuiz,
  resumeErrorCopy,
  stripResumeParam,
  validateResumableQuizForRoute,
  type QuizResumeScopeConfig,
  type ResumableQuizSession,
  type ResumeLoadErrorReason,
} from "@/lib/quiz-resume";
import { useIsClient } from "@/lib/use-is-client";
import type { KnowledgeRef } from "@/lib/knowledge/exam";
import type { Question } from "@/lib/types";

interface ResumableQuizLoaderProps {
  /** 網址 ?resume=<roundId> 指定要還原的輪次 */
  resumeId: string;
  /** 伺服器端已驗證的登入帳號 id；null 表示目前未登入 */
  userId: string | null;
  /** 範圍設定（不含 resume 的 baseHref 與 scopeKey） */
  resumeSession: QuizResumeScopeConfig;
  /** 該範圍合法題目池（章節測驗直接由 server 傳入，0ms 同步還原） */
  resumePool?: Question[];
  /** 與 resumePool 對應的知識頁對照（章節測驗直接傳入） */
  resumeKnowledge?: Record<string, KnowledgeRef[]>;
  /** 自選刷題範圍內所有合法題目 ID（驗證範圍用，不含新題／錯題池縮減） */
  allowedQuestionIds?: string[];
  /** 自選刷題依還原後題數動態組出 scopeLabel 的模板，例：「兒科 / 3 章」 */
  scopeLabelPrefix?: string;
  /** 固定 scopeLabel（章節測驗或單章刷題用） */
  scopeLabel?: string;
  devMode?: boolean;
  reviewHref?: string;
  reviewLabel?: string;
  mode?: string;
  priorWrongCounts?: Record<string, number>;
}

interface LoadedRemoteState {
  attempt: number;
  roundId: string;
  questions: Question[];
  knowledgeByQuestion: Record<string, KnowledgeRef[]>;
  error: ResumeLoadErrorReason | null;
}

export function ResumableQuizLoader({
  resumeId,
  userId,
  resumeSession,
  resumePool,
  resumeKnowledge,
  allowedQuestionIds,
  scopeLabelPrefix,
  scopeLabel,
  devMode = false,
  reviewHref = "/mistakes",
  reviewLabel = "回錯題管理複習",
  mode,
  priorWrongCounts,
}: ResumableQuizLoaderProps) {
  const isClient = useIsClient();
  const [attempt, setAttempt] = useState(0);
  const [remote, setRemote] = useState<LoadedRemoteState | null>(null);

  const allowedSet = useMemo(() => {
    if (resumePool) return new Set(resumePool.map((q) => q.id));
    if (allowedQuestionIds) return new Set(allowedQuestionIds);
    return null;
  }, [resumePool, allowedQuestionIds]);

  const poolById = useMemo(() => {
    if (!resumePool) return null;
    return new Map(resumePool.map((q) => [q.id, q]));
  }, [resumePool]);

  const validated = useMemo(() => {
    if (!isClient) return null;
    if (!userId) return { ok: false as const, reason: "not_logged_in" as const };
    const loaded = readResumableQuiz(userId);
    return validateResumableQuizForRoute(loaded, {
      userId,
      roundId: resumeId,
      scopeKey: resumeSession.scopeKey,
      allowedQuestionIds: allowedSet,
    });
  }, [isClient, userId, resumeId, resumeSession.scopeKey, allowedSet]);

  let localQuestions: { questions: Question[]; missing: boolean } | null = null;
  if (validated?.ok && poolById) {
    const list: Question[] = [];
    let missing = false;
    for (const id of validated.session.questionIds) {
      const q = poolById.get(id);
      if (!q) {
        missing = true;
        break;
      }
      list.push(q);
    }
    localQuestions = missing ? { questions: [], missing: true } : { questions: list, missing: false };
  }

  const needsRemoteFetch = Boolean(validated?.ok && !poolById);

  useEffect(() => {
    if (!needsRemoteFetch || !validated?.ok) return;
    const session: ResumableQuizSession = validated.session;
    let alive = true;
    const controller = new AbortController();

    void fetch("/api/quiz/resume-questions", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ids: session.questionIds }),
      signal: controller.signal,
    })
      .then(async (res) => {
        if (!res.ok) throw new Error(String(res.status));
        const data = (await res.json()) as {
          questions?: Question[];
          missingIds?: string[];
          knowledgeByQuestion?: Record<string, KnowledgeRef[]>;
        };
        if (!alive) return;
        const loadedQuestions = Array.isArray(data.questions) ? data.questions : null;
        const missing =
          !loadedQuestions ||
          (Array.isArray(data.missingIds) && data.missingIds.length > 0) ||
          loadedQuestions.length !== session.questionIds.length;
        if (missing) {
          setRemote({
            attempt,
            roundId: session.roundId,
            questions: [],
            knowledgeByQuestion: {},
            error: "missing_questions",
          });
          return;
        }
        setRemote({
          attempt,
          roundId: session.roundId,
          questions: loadedQuestions,
          knowledgeByQuestion: data.knowledgeByQuestion ?? {},
          error: null,
        });
      })
      .catch(() => {
        if (!alive || controller.signal.aborted) return;
        setRemote({
          attempt,
          roundId: session.roundId,
          questions: [],
          knowledgeByQuestion: {},
          error: "load_failed",
        });
      });

    return () => {
      alive = false;
      controller.abort();
    };
  }, [needsRemoteFetch, validated, attempt]);

  if (!isClient || !validated) {
    return (
      <Card>
        <div className="space-y-3" aria-busy="true" aria-label="正在還原上次刷題進度">
          <Skeleton className="h-5 w-44" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      </Card>
    );
  }

  const restartHref = stripResumeParam(resumeSession.baseHref);

  const renderFailure = (reason: ResumeLoadErrorReason) => {
    const copy = resumeErrorCopy(reason);
    const primaryLabel = reason === "already_completed" ? "再練一次" : "重新開始";
    return (
      <Card padding="none">
        <EmptyState
          icon={RotateCcw}
          title={copy.title}
          action={
            <>
              <LinkButton href={reviewHref} variant="gray" size="lg">
                {reviewLabel}
              </LinkButton>
              {reason === "not_logged_in" ? (
                <>
                  <LinkButton href={restartHref} variant="gray" size="lg">
                    訪客重新開始
                  </LinkButton>
                  <CurrentPageLogin />
                </>
              ) : copy.canRetryLoad ? (
                <>
                  <LinkButton href={restartHref} variant="gray" size="lg">
                    重新開始
                  </LinkButton>
                  <Button variant="primary" size="lg" onClick={() => setAttempt((n) => n + 1)}>
                    再試一次
                  </Button>
                </>
              ) : (
                <LinkButton href={restartHref} variant="primary" size="lg">
                  {primaryLabel}
                </LinkButton>
              )}
            </>
          }
        >
          {copy.body}
        </EmptyState>
      </Card>
    );
  };

  if (!validated.ok) {
    return renderFailure(validated.reason);
  }

  const session = validated.session;

  if (localQuestions) {
    if (localQuestions.missing) {
      return renderFailure("missing_questions");
    }
    const resolvedScopeLabel =
      scopeLabel ??
      (scopeLabelPrefix
        ? `${scopeLabelPrefix}・${localQuestions.questions.length} 題`
        : session.label);
    return (
      <ChapterQuizRunner
        scopeLabel={resolvedScopeLabel}
        questions={localQuestions.questions}
        knowledgeByQuestion={resumeKnowledge}
        isLoggedIn={Boolean(userId)}
        userId={userId}
        devMode={devMode}
        reviewHref={reviewHref}
        reviewLabel={reviewLabel}
        mode={mode}
        resumeSession={resumeSession}
        initialResume={session}
        priorWrongCounts={priorWrongCounts}
      />
    );
  }

  const currentRemote =
    remote && remote.roundId === session.roundId && remote.attempt === attempt ? remote : null;

  if (!currentRemote) {
    return (
      <Card>
        <div className="space-y-3" aria-busy="true" aria-label="正在載入原題組">
          <Skeleton className="h-5 w-44" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      </Card>
    );
  }

  if (currentRemote.error) {
    return renderFailure(currentRemote.error);
  }

  const resolvedScopeLabel =
    scopeLabel ??
    (scopeLabelPrefix
      ? `${scopeLabelPrefix}・${currentRemote.questions.length} 題`
      : session.label);

  return (
    <ChapterQuizRunner
      scopeLabel={resolvedScopeLabel}
      questions={currentRemote.questions}
      knowledgeByQuestion={currentRemote.knowledgeByQuestion}
      isLoggedIn={Boolean(userId)}
      userId={userId}
      devMode={devMode}
      reviewHref={reviewHref}
      reviewLabel={reviewLabel}
      mode={mode}
      resumeSession={resumeSession}
      initialResume={session}
      priorWrongCounts={priorWrongCounts}
    />
  );
}
