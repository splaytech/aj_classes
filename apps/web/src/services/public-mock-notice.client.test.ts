import { describe, expect, it, vi } from 'vitest';

import { fetchMockNotices } from './public-mock-notice.client';

const CONFIG = { url: 'https://db.example.test', publishableKey: 'sb_publishable_test' };
const ROW = {
  title: 'Year 7 Mock Test',
  opens_at: '2027-01-01T05:00:00Z',
  closes_at: '2027-01-04T12:59:00Z',
  stream: 'selective-entry',
};

function answering(body: unknown, ok = true) {
  return vi.fn().mockResolvedValue({ ok, json: () => Promise.resolve(body) });
}

describe('fetchMockNotices', () => {
  it('returns nothing, and asks nothing, when Supabase is not configured', async () => {
    const fetcher = answering([ROW]);
    expect(await fetchMockNotices({ url: '', publishableKey: '' }, fetcher)).toEqual([]);
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('calls the public function with only the publishable key', async () => {
    const fetcher = answering([ROW]);
    await fetchMockNotices(CONFIG, fetcher);
    const [url, init] = fetcher.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://db.example.test/rest/v1/rpc/mock_exam_public_notice');
    expect(init.method).toBe('POST');
    expect(init.headers).toEqual({
      apikey: 'sb_publishable_test',
      'Content-Type': 'application/json',
    });
  });

  it('returns the title, window and type of each row', async () => {
    expect(await fetchMockNotices(CONFIG, answering([ROW, { ...ROW, closes_at: null }]))).toEqual([
      {
        title: 'Year 7 Mock Test',
        opensAt: '2027-01-01T05:00:00Z',
        closesAt: '2027-01-04T12:59:00Z',
        stream: 'selective-entry',
      },
      {
        title: 'Year 7 Mock Test',
        opensAt: '2027-01-01T05:00:00Z',
        closesAt: null,
        stream: 'selective-entry',
      },
    ]);
  });

  it.each([
    ['no rows', answering([])],
    ['a row missing a field', answering([{ title: 'x' }])],
    ['something that is not a list', answering({ message: 'nope' })],
    ['a failed request', answering([ROW], false)],
    ['a network error', vi.fn().mockRejectedValue(new Error('offline'))],
  ])('returns nothing for %s', async (_name, fetcher) => {
    expect(await fetchMockNotices(CONFIG, fetcher)).toEqual([]);
  });
});
