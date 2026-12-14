import { describe, expect, it } from 'vitest';

import { testPages } from './mock-tests';
import { playLines, poemStanzas, proseParagraphs } from './passage-text';

describe('passage text', () => {
  it('splits prose at blank lines', () => {
    expect(proseParagraphs('One.\n\nTwo.\n')).toEqual(['One.', 'Two.']);
  });

  it('numbers poem lines through the stanzas and shows 1 and every fourth', () => {
    const lines = poemStanzas('a\nb\nc\n\nd\ne').flat();
    expect(lines.map((line) => line.number)).toEqual([1, 2, 3, 4, 5]);
    expect(lines.filter((line) => line.shown).map((line) => line.number)).toEqual([1, 4]);
  });

  it('reads speakers and stage directions of a play', () => {
    expect(playLines('_Rain falls._\nLIAM: (quietly) Late.')).toEqual([
      { speaker: '', parts: [{ text: 'Rain falls.', direction: true }] },
      {
        speaker: 'LIAM',
        parts: [
          { text: '(quietly)', direction: true },
          { text: ' Late.', direction: false },
        ],
      },
    ]);
  });
});

describe('testPages', () => {
  const questions = [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }];
  const text = {
    id: 'p',
    kind: 'prose' as const,
    title: 'T',
    byline: '',
    body: 'B',
    source: '',
    questionIds: ['b', 'c'],
  };

  it('puts the questions of one text on one page and every other question on its own', () => {
    const pages = testPages(questions, [text]);
    expect(pages.map((page) => page.items.map((item) => item.index))).toEqual([[0], [1, 2], [3]]);
    expect(pages.map((page) => page.passage?.id ?? null)).toEqual([null, 'p', null]);
  });
});
