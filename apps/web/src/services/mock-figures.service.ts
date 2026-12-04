// The files behind question figures (docs/delivery/2026-12-04-mock-test-figures). The bucket is
// private: pages show a short-lived signed link. The database decides who may upload, see or
// remove a file.

import { MOCK_FIGURE_BUCKET, MOCK_FIGURE_LIMITS } from '@/constants';

import type { getSupabase } from './supabase.client';
import type { MockFigureRef } from './types';

type Client = Awaited<ReturnType<typeof getSupabase>>;

const EXTENSIONS: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
};

/** Stores a prepared picture under the test's folder. Returns its path, or null if refused. */
export async function uploadMockFigure(
  supabase: Client,
  testId: string,
  picture: Blob,
): Promise<string | null> {
  const extension = EXTENSIONS[picture.type];
  if (!extension) return null;
  const path = `${testId}/${crypto.randomUUID()}.${extension}`;
  const { error } = await supabase.storage
    .from(MOCK_FIGURE_BUCKET)
    .upload(path, picture, { contentType: picture.type });
  return error ? null : path;
}

/** Best effort: a file left behind only takes up space, so a failure is not reported. */
export async function removeMockFigures(
  supabase: Client,
  paths: (string | null | undefined)[],
): Promise<void> {
  const present = paths.filter((path): path is string => Boolean(path));
  if (present.length === 0) return;
  try {
    await supabase.storage.from(MOCK_FIGURE_BUCKET).remove(present);
  } catch {
    // The row change already worked; that is what the person asked for.
  }
}

/** The questions with a link on each figure. A link that can't be made stays null. */
export async function withFigureUrls<Question extends { figure?: MockFigureRef }>(
  supabase: Client,
  questions: Question[],
): Promise<Question[]> {
  const paths = questions.flatMap((question) => (question.figure ? [question.figure.path] : []));
  if (paths.length === 0) return questions;

  const urls = await signedUrls(supabase, paths);
  return questions.map((question) =>
    question.figure
      ? {
          ...question,
          figure: { path: question.figure.path, url: urls.get(question.figure.path) ?? null },
        }
      : question,
  );
}

// A missing picture must not stop anyone reading or answering the questions.
async function signedUrls(supabase: Client, paths: string[]): Promise<Map<string, string>> {
  const urls = new Map<string, string>();
  try {
    const { data } = await supabase.storage
      .from(MOCK_FIGURE_BUCKET)
      .createSignedUrls(paths, MOCK_FIGURE_LIMITS.urlSeconds);
    for (const item of data ?? []) {
      if (item.path && item.signedUrl) urls.set(item.path, item.signedUrl);
    }
  } catch {
    return urls;
  }
  return urls;
}
