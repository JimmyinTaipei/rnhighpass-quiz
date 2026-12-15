type QuizGuard = (event: PopStateEvent) => void;

let activeGuard: QuizGuard | null = null;

export function handleQuizPop(event: PopStateEvent) {
  activeGuard?.(event);
}

let activeExit: (() => void) | null = null;

export function exitQuizGuard() {
  if (!activeExit || !history.state?.quizGuard) return false;
  activeExit();
  return true;
}

export function registerQuizGuard(guard: QuizGuard, exit: () => void) {
  activeExit = exit;
  activeGuard = guard;
  return () => {
    if (activeGuard === guard) {
      activeGuard = null;
      activeExit = null;
    }
  };
}
