// The three dates of a mock test with components, as the two dialogs edit them.

import type { Dayjs } from 'dayjs';
import { useRef, useState } from 'react';

import { MOCK_EXAM_VALIDATION } from '@/constants';
import { isoToMelbourne, melbourneToIso } from '@/lib/melbourne-time';

type DateKey = 'opensAt' | 'closesAt' | 'resultsAt';
type Dates = Record<DateKey, string | null>;

const KEYS: readonly DateKey[] = ['opensAt', 'closesAt', 'resultsAt'];

function toValue(iso: string | null): Dayjs | null {
  return iso ? isoToMelbourne(iso) : null;
}

const minute = (value: Dayjs | null) => value?.format('YYYY-MM-DDTHH:mm') ?? '';

export function useMockExamDates(initial: Dates) {
  const [values, setValues] = useState<Record<DateKey, Dayjs | null>>({
    opensAt: toValue(initial.opensAt),
    closesAt: toValue(initial.closesAt),
    resultsAt: toValue(initial.resultsAt),
  });
  const [errors, setErrors] = useState<Partial<Record<DateKey, string>>>({});
  const opensRef = useRef<HTMLInputElement>(null);
  const closesRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLInputElement>(null);
  const refs = { opensAt: opensRef, closesAt: closesRef, resultsAt: resultsRef };

  function set(key: DateKey, value: Dayjs | null) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  /** The instants to save, or null after marking the fields that are only half typed. */
  function read(): Dates | null {
    const found: Partial<Record<DateKey, string>> = {};
    for (const key of KEYS) {
      // The picker reports no value until every part is typed, so the text is checked too.
      const value = values[key];
      const typed = /\d/.test(refs[key].current?.value ?? '');
      if ((value && !value.isValid()) || (!value && typed)) {
        found[key] = MOCK_EXAM_VALIDATION.dateIncomplete;
      }
    }
    setErrors(found);
    if (Object.keys(found).length > 0) return null;
    const iso = (value: Dayjs | null) => (value ? melbourneToIso(value) : null);
    return {
      opensAt: iso(values.opensAt),
      closesAt: iso(values.closesAt),
      resultsAt: iso(values.resultsAt),
    };
  }

  /** Whether a field shows a different minute from the one it opened with. */
  function changed(key: DateKey): boolean {
    return minute(values[key]) !== minute(toValue(initial[key]));
  }

  return { values, errors, refs, set, read, changed };
}
