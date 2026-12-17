// Admin → one component of a mock test: its details and questions. The questions use the single
// test's editor, because a component is stored as one.

import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import { useLoaderData, useRevalidator } from 'react-router';
import type { ClientLoaderFunctionArgs } from 'react-router';

import {
  LoadError,
  MockComponentDialog,
  MockQuestionList,
  MockTestsErrorBoundary,
  NotFoundPanel,
  PageHeader,
  SectionCard,
} from '@/components/portal';
import { MOCK_COMPONENT_EDIT, MOCK_SCORING, PORTAL_SEO, adminMockExamPath } from '@/constants';
import { totalMarks } from '@/lib/questions';
import { buildPortalMeta } from '@/lib/seo';
import { getMockExamForEdit, getMockTestForEdit } from '@/services';

export function meta() {
  return buildPortalMeta(PORTAL_SEO.adminMockTest);
}

export async function clientLoader({ params }: ClientLoaderFunctionArgs) {
  const [exam, paper] = await Promise.all([
    getMockExamForEdit(params.examId ?? ''),
    getMockTestForEdit(params.componentId ?? ''),
  ]);
  if (!exam.ok) return exam;
  if (!paper.ok) return paper;
  const component = exam.data.components.find((item) => item.id === paper.data.id);
  if (!component) return { ok: false as const, error: 'notFound' as const };
  return {
    ok: true as const,
    data: { exam: exam.data, component, questions: paper.data.questions },
  };
}

export function ErrorBoundary() {
  return <MockTestsErrorBoundary />;
}

export default function AdminMockComponentPage() {
  const loaded = useLoaderData<typeof clientLoader>();
  const revalidator = useRevalidator();
  const [editing, setEditing] = useState(false);
  const [notice, setNotice] = useState('');

  if (!loaded.ok) {
    return loaded.error === 'notFound' ? (
      <NotFoundPanel />
    ) : (
      <LoadError error={loaded.error} retry />
    );
  }
  const { exam, component, questions } = loaded.data;
  const editable = exam.status === 'draft';

  function reload() {
    void revalidator.revalidate();
  }

  return (
    <>
      <PageHeader
        title={component.title}
        intro={exam.title}
        back={{ to: adminMockExamPath(exam.id), label: MOCK_COMPONENT_EDIT.back }}
        actions={
          editable && (
            <Button variant="outlined" onClick={() => setEditing(true)}>
              {MOCK_COMPONENT_EDIT.edit}
            </Button>
          )
        }
      />
      <Stack spacing={4}>
        {notice && <Alert severity="success">{notice}</Alert>}
        <SectionCard title={MOCK_COMPONENT_EDIT.detailsHeading}>
          <Stack spacing={1}>
            {component.timeLimitMinutes !== null && (
              <Typography>{MOCK_COMPONENT_EDIT.time(component.timeLimitMinutes)}</Typography>
            )}
            <Typography>{MOCK_COMPONENT_EDIT.weight(component.weight)}</Typography>
            <Typography>{MOCK_SCORING.totalMarks(totalMarks(questions))}</Typography>
            <Typography>
              {component.passMark === null
                ? MOCK_SCORING.noPassMark
                : MOCK_SCORING.passMarkLine(component.passMark)}
            </Typography>
            {component.instructions && (
              <Typography sx={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>
                {component.instructions}
              </Typography>
            )}
          </Stack>
        </SectionCard>
        <MockQuestionList
          testId={component.id}
          questions={questions}
          editable={editable}
          onChanged={reload}
          allowWritten
        />
      </Stack>
      {editing && (
        <MockComponentDialog
          examId={exam.id}
          existing={component}
          onSaved={() => {
            setEditing(false);
            setNotice(MOCK_COMPONENT_EDIT.saved);
            reload();
          }}
          onClose={() => setEditing(false)}
        />
      )}
    </>
  );
}
