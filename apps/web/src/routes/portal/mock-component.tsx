// The paper of one component, on the same full screen as a single test. Anything but a running
// attempt goes back to the mock test: there is no result to show here.

import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import { Link, Navigate, useLoaderData, useLocation, useNavigate, useParams } from 'react-router';
import type { ClientLoaderFunctionArgs } from 'react-router';

import {
  LoadError,
  MockTestsErrorBoundary,
  MockTestTakeForm,
  NotFoundPanel,
} from '@/components/portal';
import { MOCK_COMPONENT_EDIT, PORTAL_SEO, mockExamPath } from '@/constants';
import { mockTestAreaFromPath } from '@/lib/mock-tests';
import { buildPortalMeta } from '@/lib/seo';
import {
  getMockComponentPassages,
  getMyMockComponent,
  saveMockComponentAnswer,
  saveMockComponentText,
  submitMockComponent,
} from '@/services';

export function meta() {
  return buildPortalMeta(PORTAL_SEO.mockTest);
}

export async function clientLoader({ params }: ClientLoaderFunctionArgs) {
  const componentId = params.componentId ?? '';
  const loaded = await getMyMockComponent(componentId);
  if (!loaded.ok || loaded.data.status !== 'in_progress') return { ...loaded, passages: [] };
  const passages = await getMockComponentPassages(componentId);
  // Never show questions without their text.
  return passages.ok ? { ...loaded, passages: passages.data } : { ...passages, passages: [] };
}

export function ErrorBoundary() {
  return <MockTestsErrorBoundary />;
}

export default function MockComponentPage() {
  const loaded = useLoaderData<typeof clientLoader>();
  const navigate = useNavigate();
  const { examId = '' } = useParams();
  const area = mockTestAreaFromPath(useLocation().pathname);

  if (!loaded.ok) {
    return loaded.error === 'notFound' ? (
      <NotFoundPanel />
    ) : (
      <Stack sx={{ gap: 2, alignItems: 'flex-start' }}>
        <LoadError error={loaded.error} retry />
        <Button component={Link} to={mockExamPath(area, examId)}>
          {MOCK_COMPONENT_EDIT.back}
        </Button>
      </Stack>
    );
  }
  const paper = loaded.data;
  const back = mockExamPath(area, paper.examId);
  if (paper.status !== 'in_progress') return <Navigate to={back} replace />;

  return (
    <MockTestTakeForm
      key={paper.id}
      test={paper}
      passages={loaded.passages}
      secondsLeft={paper.secondsLeft}
      exitTo={back}
      onSubmitted={(result) => void navigate(back, { state: result })}
      onSave={saveMockComponentAnswer}
      onSubmit={submitMockComponent}
      onSaveText={saveMockComponentText}
      allowBlank
      focusOnShow
    />
  );
}
