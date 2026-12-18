// Admin → Families. The database does the grouping and checks the caller is an admin with two-step
// (admin_list_families); this only renames the fields.

import { toErrorKey } from './auth-errors';
import { attempt, fail, succeed } from './result';
import { getAdminClient } from './staff-client';
import type { FamilyChild, FamilyContact, FamilyList, Result } from './types';

type ChildRow = { id: string; name: string; year_level: number | null; email: string | null };

type FamilyListRow = {
  families: { parents: FamilyContact[]; children: ChildRow[] }[];
  parents_without_children: FamilyContact[];
  students_without_parents: ChildRow[];
  other_users: FamilyContact[];
};

function toChild(row: ChildRow): FamilyChild {
  return { id: row.id, name: row.name, yearLevel: row.year_level, email: row.email };
}

export async function listFamilies(): Promise<Result<FamilyList>> {
  return attempt(async () => {
    const supabase = await getAdminClient();
    if (!supabase) return fail('notAllowed');
    const { data, error } = await supabase.rpc('admin_list_families');
    if (error) return fail(toErrorKey(error));
    const row = data as unknown as FamilyListRow;
    return succeed({
      families: row.families.map((family) => ({
        parents: family.parents,
        children: family.children.map(toChild),
      })),
      parentsWithoutChildren: row.parents_without_children,
      studentsWithoutParents: row.students_without_parents.map(toChild),
      otherUsers: row.other_users,
    });
  });
}
