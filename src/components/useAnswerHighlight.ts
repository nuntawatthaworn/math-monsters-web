import { useEffect, useRef, useState } from 'react';

// Scoring advances immediately. Keep the submitted question visible briefly so
// the highlight never points at a choice from the next question.
export function useAnswerHighlight<T>(active: boolean) {
  const [selected, setSelected] = useState<Record<string, { question: T; index: number } | undefined>>({});
  const timers = useRef(new Map<string, number>());

  useEffect(() => {
    if (!active) setSelected({});
    return () => {
      timers.current.forEach(timer => window.clearTimeout(timer));
      timers.current.clear();
    };
  }, [active]);

  function highlight(side: string | number, question: T, index: number) {
    const key = String(side);
    window.clearTimeout(timers.current.get(key));
    setSelected(previous => ({ ...previous, [key]: { question, index } }));
    timers.current.set(key, window.setTimeout(() => {
      setSelected(previous => ({ ...previous, [key]: undefined }));
      timers.current.delete(key);
    }, 550));
  }

  return { selected, highlight };
}
