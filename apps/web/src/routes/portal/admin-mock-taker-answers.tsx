// Admin → one person's answers in a mock test with components: marks for each component, then
// every question with their answer and the right one, to give feedback from. Admins only.

import FormControlLabel from '@mui/material/FormControlLabel';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import { useLoaderData } from 'react-router';
import type { ClientLoaderFunctionArgs } from 'react-router';

import {
  LoadError,
  MockTakerAnswers,
  MockTakerMarksTable,
  MockTestsErrorBoundary,
  NotFoundPanel,
  PageHeader,
  SectionCard,
} from '@/components/portal';
import {
  MOCK_ADMIN_RESULTS,
  MOCK_TAKER_ANSWERS,
  PORTAL_SEO,
  adminMockExamResultsPath,
} from '@/constants';
import { answerOutcome } from '@/lib/mock-answers';
import { buildPortalMeta } from '@/lib/seo';
import { getMockTakerAnswers } from '@/services';

export function meta() {
  return buildPortalMeta(PORTAL_SEO.adminMockTakerAnswers);
}

// The layout refuses non-admins; the service sends no request for them, and the database refuses.
export async function clientLoader({ params }: ClientLoaderFunctionArgs) {
  return getMockTakerAnswers(params.examId ?? '', params.takerId ?? '');
}

export function ErrorBoundary() {
  return <MockTestsErrorBoundary />;
}

export default function AdminMockTakerAnswersPage() {
  const loaded = useLoaderData<typeof clientLoader>();
  const [onlyMistakes, setOnlyMistakes] = useState(false);

  if (!loaded.ok) {
    return loaded.error === 'notFound' ? (
      <NotFoundPanel />
    ) : (
      <LoadError error={loaded.error} retry />
    );
  }
  const { examId, title, name, components } = loaded.data;
  const submitted = components.filter((component) => component.status === 'submitted');

  return (
    <Stack spacing={3}>
      <PageHeader
        title={name ?? MOCK_ADMIN_RESULTS.noName}
        intro={MOCK_TAKER_ANSWERS.intro(title)}
        back={{ to: adminMockExamResultsPath(examId), label: MOCK_TAKER_ANSWERS.back }}
      />
      <MockTakerMarksTable components={components} />
      {submitted.length === 0 ? (
        <Typography color="textSecondary">{MOCK_TAKER_ANSWERS.nothingSubmitted}</Typography>
      ) : (
        <FormControlLabel
          label={MOCK_TAKER_ANSWERS.onlyMistakes}
          control={
            <Switch
              checked={onlyMistakes}
              onChange={(event) => setOnlyMistakes(event.target.checked)}
            />
          }
        />
      )}
      {submitted.map((component) => {
        const shown = onlyMistakes
          ? component.questions.filter((question) => answerOutcome(question) !== 'correct')
          : component.questions;
        return (
          <SectionCard key={component.id} title={component.title}>
            {shown.length === 0 ? (
              <Typography color="textSecondary">{MOCK_TAKER_ANSWERS.noMistakes}</Typography>
            ) : (
              <MockTakerAnswers questions={shown} />
            )}
          </SectionCard>
        );
      })}
    </Stack>
  );
}
