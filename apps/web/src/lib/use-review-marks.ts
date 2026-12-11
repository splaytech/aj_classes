// Questions a taker marked "for review". A reminder for them only, so it stays in their browser:
// it never reaches the database or the score.

import { useState } from 'react';

const storageKey = (testId: string) => `aj-mock-review:${testId}`;

function readMarks(testId: string): string[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(storageKey(testId)) ?? '[]');
    return Array.isArray(stored) ? stored.filter((id) => typeof id === 'string') : [];
  } catch {
    return []; // storage blocked or unreadable: start with no marks
  }
}

export function useReviewMarks(testId: string) {
  const [marks, setMarks] = useState(() => new Set(readMarks(testId)));

  function toggleMark(questionId: string) {
    const next = new Set(marks);
    if (!next.delete(questionId)) next.add(questionId);
    setMarks(next);
    try {
      localStorage.setItem(storageKey(testId), JSON.stringify([...next]));
    } catch {
      // Storage blocked: the marks still work until the page is closed.
    }
  }

  return { marks, toggleMark };
}
