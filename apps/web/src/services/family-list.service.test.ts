import { beforeEach, describe, expect, it, vi } from 'vitest';

import { listFamilies } from './family-list.service';
import { getAdminClient } from './staff-client';

vi.mock('./staff-client', () => ({ getAdminClient: vi.fn() }));

const rpc = vi.fn();

beforeEach(() => {
  rpc.mockReset();
  vi.mocked(getAdminClient).mockResolvedValue({ rpc } as never);
});

describe('listFamilies', () => {
  it('asks the database and renames its fields', async () => {
    const child = { id: 's1', name: 'Kid Demo', year_level: 8, email: null };
    const parent = { id: 'p1', name: 'Pat Demo', email: 'pat@example.test' };
    rpc.mockResolvedValue({
      data: {
        families: [{ parents: [parent], children: [child] }],
        parents_without_children: [],
        students_without_parents: [child],
        other_users: [parent],
      },
      error: null,
    });

    const result = await listFamilies();

    expect(rpc).toHaveBeenCalledWith('admin_list_families');
    const renamed = { id: 's1', name: 'Kid Demo', yearLevel: 8, email: null };
    expect(result).toEqual({
      ok: true,
      data: {
        families: [{ parents: [parent], children: [renamed] }],
        parentsWithoutChildren: [],
        studentsWithoutParents: [renamed],
        otherUsers: [parent],
      },
    });
  });

  it('does not call the database for anyone but an admin with two-step', async () => {
    vi.mocked(getAdminClient).mockResolvedValue(null);
    const result = await listFamilies();
    expect(result.ok).toBe(false);
    expect(rpc).not.toHaveBeenCalled();
  });
});
