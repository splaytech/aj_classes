// The taker's papers, one component at a time, closed until opened.

import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import Accordion from '@mui/material/Accordion';
import AccordionDetails from '@mui/material/AccordionDetails';
import AccordionSummary from '@mui/material/AccordionSummary';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';

import { MOCK_EXAM_RESULT } from '@/constants';
import type { MockResultComponent } from '@/services';

import { MockResultQuestions } from './MockResultQuestions';
import { SectionCard } from './Panels';

export function MockResultAnswers({ components }: { components: MockResultComponent[] }) {
  return (
    <SectionCard title={MOCK_EXAM_RESULT.answersHeading}>
      <Typography color="textSecondary" sx={{ mb: 2 }}>
        {MOCK_EXAM_RESULT.answersIntro}
      </Typography>
      <Box>
        {components.map((component) => (
          <Accordion
            key={component.id}
            variant="outlined"
            disabled={!component.attempted}
            slotProps={{ transition: { unmountOnExit: true } }}
          >
            <AccordionSummary expandIcon={component.attempted ? <ExpandMoreIcon /> : null}>
              <Typography sx={{ fontWeight: 700, overflowWrap: 'anywhere' }}>
                {component.title}
              </Typography>
              {!component.attempted && (
                <Typography sx={{ ml: 2 }}>{MOCK_EXAM_RESULT.notAttempted}</Typography>
              )}
            </AccordionSummary>
            <AccordionDetails>
              <MockResultQuestions
                questions={component.questions}
                passages={component.passages}
                answersHeld={false}
              />
            </AccordionDetails>
          </Accordion>
        ))}
      </Box>
    </SectionCard>
  );
}
