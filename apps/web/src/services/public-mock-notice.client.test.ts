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

  it('returns when each test opens', async () => {
    const later = { ...ROW, opens_at: '2027-01-02T05:00:00Z', closes_at: null };
    expect(await fetchMockNotices(CONFIG, answering([ROW, later]))).toEqual([
      { opensAt: '2027-01-01T05:00:00Z' },
      { opensAt: '2027-01-02T05:00:00Z' },
    ]);
  });

  it.each([
    ['no rows', answering([])],
    ['a row missing a field', answering([{ title: 'x' }])],
    ['something that is not a list', answering({ message: 'nope' })],
    ['a failed request', answering([ROW], false)],
    ['a network error', vi.fn().mockRejectedValue(new Error('offline'))],
  ])('returns nothing for %s', async (_name, fetcher) => {
    expect(await fetchMockNotices(CONFIG, fetcher, [0, 0])).toEqual([]);
  });

  it('tries again after a dropped connection', async () => {
    const fetcher = answering([ROW]).mockRejectedValueOnce(new Error('offline'));
    expect(await fetchMockNotices(CONFIG, fetcher, [0, 0])).toEqual([{ opensAt: ROW.opens_at }]);
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it('asks only once when the answer is that no test is live', async () => {
    const fetcher = answering([]);
    await fetchMockNotices(CONFIG, fetcher, [0, 0]);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it('gives up after the last retry', async () => {
    const fetcher = vi.fn().mockRejectedValue(new Error('offline'));
    await fetchMockNotices(CONFIG, fetcher, [0, 0]);
    expect(fetcher).toHaveBeenCalledTimes(3);
  });
});
