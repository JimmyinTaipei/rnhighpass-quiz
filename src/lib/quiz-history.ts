type QuizGuard = (event: PopStateEvent) => void;

let activeGuard: QuizGuard | null = null;

export function handleQuizPop(event: PopStateEvent) {
  activeGuard?.(event);
}

export function registerQuizGuard(guard: QuizGuard) {
  activeGuard = guard;
  return () => {
    if (activeGuard === guard) activeGuard = null;
  };
}
