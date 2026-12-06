import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getSupabase } from './supabase.client';
import { listStudents } from './students.service';

vi.mock('./supabase.client', () => ({ getSupabase: vi.fn() }));

const NO_MEDIA = {
  results_publicity_consent_at: null,
  video_publicity_consent_at: null,
  marketing_consent_at: null,
  recording_consent_at: null,
  leave_alone_consent_at: null,
};

function rosterRow(guardians: object[]) {
  return {
    id: 's1',
    full_name: 'Mia Chen',
    year_level: 6,
    is_active: true,
    enrolments: [],
    account: null,
    student_guardians: guardians,
  };
}

function fakeRoster(rows: object[]) {
  const query = {
    order: () => query,
    eq: () => query,
    then: (done: (reply: object) => unknown) => done({ data: rows, error: null }),
  };
  vi.mocked(getSupabase).mockResolvedValue({ from: () => ({ select: () => query }) } as never);
}

beforeEach(() => vi.mocked(getSupabase).mockReset());

describe('listStudents: parents and their consents', () => {
  it('summarises each parent, naming one by e-mail when they have no name', async () => {
    fakeRoster([
      rosterRow([
        {
          parent: {
            id: 'p1',
            full_name: 'Lin Chen',
            email: 'lin@example.com',
            terms_accepted_at: '2026-12-01T00:00:00Z',
            ...NO_MEDIA,
            results_publicity_consent_at: '2026-12-01T00:00:00Z',
            video_publicity_consent_at: '2026-12-01T00:00:00Z',
          },
        },
        {
          parent: {
            id: 'p2',
            full_name: '',
            email: 'joe@example.com',
            terms_accepted_at: null,
            ...NO_MEDIA,
          },
        },
      ]),
    ]);

    const result = await listStudents(false);
    expect(result).toMatchObject({ ok: true });
    const [student] = result.ok ? result.data : [];
    expect(student?.parents).toEqual([
      { id: 'p1', name: 'Lin Chen', consent: 'termsAndMedia' },
      { id: 'p2', name: 'joe@example.com', consent: 'notAgreed' },
    ]);
  });

  it('keeps counting a parent whose profile is hidden but shows no line for them', async () => {
    fakeRoster([rosterRow([{ parent: null }])]);

    const result = await listStudents(false);
    const [student] = result.ok ? result.data : [];
    expect(student?.parentCount).toBe(1);
    expect(student?.parents).toEqual([]);
  });
});
