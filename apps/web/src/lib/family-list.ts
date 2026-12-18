// Searching and copying on Admin → Families.

import type { FamilyList, Household } from '@/services';

type Person = { name: string; email: string | null };

function matches(person: Person, needle: string): boolean {
  return `${person.name} ${person.email ?? ''}`.toLowerCase().includes(needle);
}

/** A family stays whole when anyone in it matches. */
export function searchFamilyList(list: FamilyList, search: string): FamilyList {
  const needle = search.trim().toLowerCase();
  if (!needle) return list;
  const found = (person: Person) => matches(person, needle);
  return {
    families: list.families.filter(
      (family) => family.parents.some(found) || family.children.some(found),
    ),
    parentsWithoutChildren: list.parentsWithoutChildren.filter(found),
    studentsWithoutParents: list.studentsWithoutParents.filter(found),
    otherUsers: list.otherUsers.filter(found),
  };
}

/** Every address in a family, parents first, each one once. */
export function familyEmails(family: Household): string[] {
  const all = [...family.parents, ...family.children].flatMap((person) => person.email ?? []);
  return [...new Set(all)];
}
