// A reading text as the printed paper shows it: prose in paragraphs, a poem with line numbers, or
// a play with the speakers in bold and the stage directions in italics. React escapes all of it.

import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';

import { MOCK_PAPER } from '@/constants';
import { playLines, poemStanzas, proseParagraphs } from '@/lib/passage-text';
import type { MockPassage } from '@/services';

type MockPassageTextProps = { passage: MockPassage; first: number; last: number };

export function MockPassageText({ passage, first, last }: MockPassageTextProps) {
  return (
    <Box
      component="article"
      aria-label={MOCK_PAPER.textLabel(passage.title)}
      // The site caps paragraphs at a reading width; a test's text fills its box.
      sx={{ px: { xs: 1, sm: 1.5 }, pt: 1, overflowWrap: 'anywhere', '& p': { maxWidth: 'none' } }}
    >
      <Typography component="h2" sx={{ m: 0, fontWeight: 700, fontSize: '1.25rem' }}>
        {passage.title}
      </Typography>
      {passage.byline && (
        <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
          {passage.byline}
        </Typography>
      )}
      <Box sx={{ fontSize: '1.0625rem', lineHeight: 1.7 }}>
        <PassageBody passage={passage} />
      </Box>
      {passage.source && (
        <Typography
          variant="body2"
          color="textSecondary"
          sx={{ mt: 2, pt: 1.5, borderTop: '1px dashed var(--color-border)' }}
        >
          {passage.source}
        </Typography>
      )}
      <Typography variant="body2" sx={{ mt: 1, fontWeight: 700, color: 'primary.main' }}>
        {MOCK_PAPER.textFor(first, last)}
      </Typography>
    </Box>
  );
}

function PassageBody({ passage }: { passage: MockPassage }) {
  if (passage.kind === 'poem') {
    return poemStanzas(passage.body).map((stanza, stanzaIndex) => (
      <Box key={stanzaIndex} sx={{ mb: 2 }}>
        {stanza.map((line) => (
          <Box key={line.number} sx={{ display: 'flex', gap: 1.5 }}>
            <Box
              component="span"
              aria-hidden
              sx={{ width: 24, flexShrink: 0, textAlign: 'right', color: 'text.secondary' }}
            >
              {line.shown ? line.number : ''}
            </Box>
            <span>{line.text}</span>
          </Box>
        ))}
      </Box>
    ));
  }
  if (passage.kind === 'play') {
    return playLines(passage.body).map((line, lineIndex) => (
      <Box component="p" key={lineIndex} sx={{ m: 0, mb: 1 }}>
        {line.speaker && <strong>{MOCK_PAPER.speaker(line.speaker)}</strong>}
        {line.parts.map((part, partIndex) =>
          part.direction ? <em key={partIndex}>{part.text}</em> : part.text,
        )}
      </Box>
    ));
  }
  return proseParagraphs(passage.body).map((paragraph, paragraphIndex) => (
    <Box component="p" key={paragraphIndex} sx={{ m: 0, mb: 1.5 }}>
      {paragraph}
    </Box>
  ));
}
