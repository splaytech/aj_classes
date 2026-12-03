import { describe, expect, it } from 'vitest';

import {
  NO_CONSENTS,
  asksForConsents,
  consentsFromColumns,
  describeConsentChoices,
  setupConsents,
} from './consents';

describe('consents', () => {
  it('are offered to parents only', () => {
    expect(asksForConsents('parent')).toBe(true);
    expect(asksForConsents('student')).toBe(false);
    expect(asksForConsents('tutor')).toBe(false);
    expect(asksForConsents('admin')).toBe(false);
  });

  it('come from the two setup boxes: Terms (news, recordings) and media (results, videos)', () => {
    expect(setupConsents(true, false)).toEqual({
      marketing: true,
      resultsPublicity: false,
      videoPublicity: false,
      recording: true,
      leaveAlone: false,
    });
    expect(setupConsents(true, true)).toMatchObject({
      resultsPublicity: true,
      videoPublicity: true,
    });
    expect(setupConsents(false, false)).toEqual(NO_CONSENTS);
  });

  it('start with nothing agreed', () => {
    expect(Object.values(NO_CONSENTS).every((agreed) => !agreed)).toBe(true);
  });

  it('read an "agreed at" time as yes and an empty one as no', () => {
    expect(
      consentsFromColumns({
        marketing_consent_at: '2026-10-23T01:00:00Z',
        results_publicity_consent_at: null,
        video_publicity_consent_at: '2026-10-23T01:00:00Z',
        recording_consent_at: null,
        leave_alone_consent_at: '2026-12-02T01:00:00Z',
      }),
    ).toEqual({
      marketing: true,
      resultsPublicity: false,
      videoPublicity: true,
      recording: false,
      leaveAlone: true,
    });
  });

  it('describes the choices an activity entry records', () => {
    expect(
      describeConsentChoices({
        role: 'parent',
        marketing: true,
        results_publicity: false,
        video_publicity: true,
      }),
    ).toBe('News by email/SMS: yes · Name and results: no · Parent testimonial video: yes');
    expect(describeConsentChoices({ marketing: false, video_publicity: true })).toBe(
      'News by email/SMS: no · Parent testimonial video: yes',
    );
    expect(describeConsentChoices({ recording: true, leave_alone: false })).toBe(
      'Class recordings: yes · Leaves on their own: no',
    );
    expect(describeConsentChoices({})).toBe('');
  });
});
