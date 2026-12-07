import { beforeEach, describe, expect, it, vi } from 'vitest';

import { listEmailProblems } from './notifications.service';

const rpc = vi.fn();

// The admin list asks staff-client for its client (E-60 pattern); staff-access.test.ts covers who
// gets one. Here every caller is treated as an admin with two-step.
vi.mock('./staff-client', () => ({ getAdminClient: async () => ({ rpc }) }));

beforeEach(() => rpc.mockReset());

describe('listEmailProblems', () => {
  it('maps the admin RPC rows', async () => {
    rpc.mockResolvedValue({
      data: [
        {
          id: 'r1',
          created_at: '2026-10-25T01:00:00Z',
          kind: 'due_tomorrow',
          recipient_role: 'parent',
          assignment_title: 'Paper one',
          state: 'failed',
          reason: 'too_late',
        },
      ],
      error: null,
    });
    expect(await listEmailProblems()).toEqual({
      ok: true,
      data: [
        {
          id: 'r1',
          at: '2026-10-25T01:00:00Z',
          kind: 'due_tomorrow',
          recipientRole: 'parent',
          assignmentTitle: 'Paper one',
          state: 'failed',
          reason: 'too_late',
        },
      ],
    });
    expect(rpc).toHaveBeenCalledWith('admin_email_problems', { max_rows: 100 });
  });

  it('maps "not_admin" to "not allowed"', async () => {
    rpc.mockResolvedValue({ data: null, error: { code: '42501', message: 'not_admin' } });
    expect(await listEmailProblems()).toEqual({ ok: false, error: 'notAllowed' });
  });
});
