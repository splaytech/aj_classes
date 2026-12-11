// A prompt or instructions as the printed paper shows them: plain text, with number series and
// tables in boxes (lib/mock-tests → promptBlocks). React escapes all of it.

import Box from '@mui/material/Box';

import { promptBlocks } from '@/lib/mock-tests';

const CELL = {
  border: '1.5px solid var(--color-bg-inverse)',
  px: 2,
  py: 0.75,
  minWidth: 48,
  textAlign: 'center',
  fontWeight: 700,
} as const;

export function MockPrompt({ text, id }: { text: string; id?: string }) {
  return (
    <Box id={id} sx={{ display: 'grid', gap: 1.5, minWidth: 0, overflowWrap: 'anywhere' }}>
      {promptBlocks(text).map((block, blockIndex) =>
        block.kind === 'text' ? (
          <Box key={blockIndex} sx={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>
            {block.text}
          </Box>
        ) : block.rows.length === 1 ? (
          <Box key={blockIndex} sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
            {block.rows[0]?.map((cell, cellIndex) => (
              <Box key={cellIndex} component="span" sx={{ ...CELL, borderRadius: 2 }}>
                {cell}
              </Box>
            ))}
          </Box>
        ) : (
          <Box key={blockIndex} sx={{ overflowX: 'auto' }}>
            <Box component="table" sx={{ borderCollapse: 'collapse' }}>
              <tbody>
                {block.rows.map((row, rowIndex) => (
                  <tr key={rowIndex}>
                    {row.map((cell, cellIndex) => (
                      <Box key={cellIndex} component="td" sx={CELL}>
                        {cell}
                      </Box>
                    ))}
                  </tr>
                ))}
              </tbody>
            </Box>
          </Box>
        ),
      )}
    </Box>
  );
}
