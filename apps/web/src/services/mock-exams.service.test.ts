import { describe, expect, it, vi } from 'vitest';

import { updateMockExamDates } from './mock-exams.service';
import { getSupabase } from './supabase.client';

vi.mock('./supabase.client', () => ({ getSupabase: vi.fn() }));

describe('saving the dates of a released mock test', () => {
  it('writes nothing, and succeeds, when no date changed', async () => {
    await expect(updateMockExamDates('e1', {})).resolves.toEqual({ ok: true, data: undefined });
    expect(getSupabase).not.toHaveBeenCalled();
  });
});
