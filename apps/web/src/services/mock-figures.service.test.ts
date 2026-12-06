import { describe, expect, it, vi } from 'vitest';

import { removeMockFigures, withFigureUrls } from './mock-figures.service';

type Client = Parameters<typeof removeMockFigures>[0];

function clientWith(bucket: object): Client {
  return { storage: { from: () => bucket } } as unknown as Client;
}

const questions = [
  { id: 'q1', figure: { path: 't/a.png', url: null } },
  { id: 'q2' },
  { id: 'q3', figure: { path: 't/b.png', url: null } },
];

describe('withFigureUrls', () => {
  it('puts each link on its own question and leaves a missing one null', async () => {
    const client = clientWith({
      createSignedUrls: async () => ({ data: [{ path: 't/a.png', signedUrl: 'https://a' }] }),
    });
    expect(await withFigureUrls(client, questions)).toEqual([
      { id: 'q1', figure: { path: 't/a.png', url: 'https://a' } },
      { id: 'q2' },
      { id: 'q3', figure: { path: 't/b.png', url: null } },
    ]);
  });

  it('still returns the questions when signing fails', async () => {
    const client = clientWith({ createSignedUrls: () => Promise.reject(new Error('offline')) });
    expect(await withFigureUrls(client, questions)).toEqual(questions);
  });

  it('asks for nothing when no question has a figure', async () => {
    const createSignedUrls = vi.fn();
    await withFigureUrls(clientWith({ createSignedUrls }), [{ figure: undefined }]);
    expect(createSignedUrls).not.toHaveBeenCalled();
  });
});

describe('removeMockFigures', () => {
  it('does not fail the caller when removal fails', async () => {
    const client = clientWith({ remove: () => Promise.reject(new Error('offline')) });
    await expect(removeMockFigures(client, ['t/a.png'])).resolves.toBeUndefined();
  });
});
