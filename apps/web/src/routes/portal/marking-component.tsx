// Marking one component's written answers, one at a time.

import { useLoaderData } from 'react-router';
import type { ClientLoaderFunctionArgs } from 'react-router';

import {
  LoadError,
  MockMarkingDesk,
  MockTestsErrorBoundary,
  NotFoundPanel,
  PageHeader,
} from '@/components/portal';
import { MOCK_MARKING, PORTAL_ROUTES, PORTAL_SEO } from '@/constants';
import { buildPortalMeta } from '@/lib/seo';
import { getMockMarkingSheet } from '@/services';

export function meta() {
  return buildPortalMeta(PORTAL_SEO.marking);
}

export async function clientLoader({ params }: ClientLoaderFunctionArgs) {
  return getMockMarkingSheet(params.componentId ?? '');
}

export function ErrorBoundary() {
  return <MockTestsErrorBoundary />;
}

export default function MarkingComponentPage() {
  const loaded = useLoaderData<typeof clientLoader>();

  if (!loaded.ok) {
    return loaded.error === 'notFound' ? (
      <NotFoundPanel />
    ) : (
      <LoadError error={loaded.error} retry />
    );
  }
  const sheet = loaded.data;

  return (
    <>
      <PageHeader
        title={sheet.title}
        intro={sheet.examTitle}
        back={{ to: PORTAL_ROUTES.marking, label: MOCK_MARKING.back }}
      />
      <MockMarkingDesk key={sheet.componentId} sheet={sheet} />
    </>
  );
}
