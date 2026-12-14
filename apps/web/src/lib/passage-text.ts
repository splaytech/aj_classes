// How the body of a reading text is read. Blank lines separate paragraphs and stanzas; in a play
// each line is "NAME: words", a whole-line stage direction is wrapped in _underscores_ and a
// direction inside a speech is in (brackets).

export function proseParagraphs(body: string): string[] {
  return body
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
}

export type PoemLine = { number: number; shown: boolean; text: string };

/** Lines are numbered through the poem; as on paper, 1 and every fourth number is shown. */
export function poemStanzas(body: string): PoemLine[][] {
  let number = 0;
  return proseParagraphs(body).map((stanza) =>
    stanza.split('\n').map((text) => {
      number += 1;
      return { number, shown: number === 1 || number % 4 === 0, text };
    }),
  );
}

export type PlayLine = { speaker: string; parts: { text: string; direction: boolean }[] };

export function playLines(body: string): PlayLine[] {
  return body
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const direction = /^_(.*)_$/.exec(line)?.[1];
      if (direction !== undefined) {
        return { speaker: '', parts: [{ text: direction, direction: true }] };
      }
      const spoken = /^([A-Z][A-Z ]*): (.*)$/.exec(line);
      const words = spoken?.[2] ?? line;
      const parts = words
        .split(/(\([^)]*\))/)
        .filter(Boolean)
        .map((text) => ({ text, direction: text.startsWith('(') }));
      return { speaker: spoken?.[1] ?? '', parts };
    });
}
