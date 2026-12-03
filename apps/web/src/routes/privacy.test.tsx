import { describe, expect, it } from 'vitest';

import { PRIVACY } from '@/constants';

const PORTAL_HEADING = 'Portal accounts';

describe('Privacy Policy content', () => {
  it('explains the optional permissions and how to withdraw them', () => {
    const section = PRIVACY.sections.find((item) => item.heading === 'Optional permissions');
    expect(section?.text).toContain('Account → Your choices');
    expect(section?.text).toContain('None of these is needed');
  });

  it('says how job applications are used and kept (we are hiring, 06-security 7-8)', () => {
    const section = PRIVACY.sections.find((item) => item.heading === 'Job applications');
    expect(section?.text).toContain('only to consider your application');
    expect(section?.text).toContain(
      "we don't add them to our customer records or use them for marketing",
    );
    expect(section?.text).toContain('we delete your application 12 months after we receive it');
    const collect = PRIVACY.sections.find((item) => item.heading === 'What we collect');
    expect(collect?.text).toContain('and the Working with Children Check');
    expect(collect?.text).toContain('(see Job applications)');
  });

  it('says what a mock test keeps and that admins see the name and score (ruling S-2)', () => {
    const portal = PRIVACY.sections.find((item) => item.heading === PORTAL_HEADING);
    expect(portal?.text).toContain(
      'If you take a mock test, we keep your answers and score until your account is deleted, and AJ Classes admins can see your name and score.',
    );
  });

  it('says parents and guardians can sign up, and what a signed-up account gets (open sign-up AC-43)', () => {
    const all = JSON.stringify(PRIVACY);
    expect(all).not.toContain('only by invitation');
    const portal = PRIVACY.sections.find((item) => item.heading === PORTAL_HEADING);
    expect(portal?.text).toContain(
      'or by parents and guardians signing up themselves when sign-up is open',
    );
    expect(portal?.text).toContain('whether you signed up with your e-mail or with Google');
    expect(portal?.text).toContain('sees only our latest news');
    const collect = PRIVACY.sections.find((item) => item.heading === 'What we collect');
    expect(collect?.text).toContain('or sign up for a portal account');
    const choices = PRIVACY.sections.find((item) => item.heading === 'Optional permissions');
    expect(choices?.text).toContain('Parents linked to a student can choose');
    expect(PRIVACY.lastUpdated).toBe('Last updated: December 2026');
  });

  it('covers class recordings, health information and the two new permissions (December 2026)', () => {
    const recordings = PRIVACY.sections.find((item) => item.heading === 'Class recordings');
    expect(recordings?.text).toContain(
      'only if every parent of the students taking part has agreed',
    );
    expect(recordings?.text).toContain('never publicly');
    const health = PRIVACY.sections.find((item) => item.heading === 'Health information');
    expect(health?.text).toContain('The portal doesn’t store health information.');
    expect(health?.text).toContain('This is sensitive information');
    const collect = PRIVACY.sections.find((item) => item.heading === 'What we collect');
    expect(collect?.text).toContain('(see Health information)');
    const choices = PRIVACY.sections.find((item) => item.heading === 'Optional permissions');
    expect(choices?.text).toContain('to let us record online classes and walkthroughs');
    expect(choices?.text).toContain('to let their child leave the centre on their own after class');
    const portal = PRIVACY.sections.find((item) => item.heading === PORTAL_HEADING);
    expect(portal?.text).toContain('when they agreed to our health and pick-up terms');
    expect(portal?.text).toContain('when they agreed to our student code of conduct');
  });

  it('has each section once (merges have duplicated sections before)', () => {
    const headings = PRIVACY.sections.map((section) => section.heading);
    expect(new Set(headings).size).toBe(headings.length);
  });

  it('says where enquiries are kept and who invoices', () => {
    const text = PRIVACY.sections.map((section) => section.text).join(' ');
    expect(text).toContain('Zoho CRM');
    expect(text).toContain('Zoho Invoice');
  });

  it('says every page asks the database whether there is news (ADR-0001)', () => {
    const section = PRIVACY.sections.find((item) => item.heading === 'Who handles it');
    expect(section?.text).toContain(
      'When you visit a page, your browser asks our database provider (Supabase, Sydney) whether there is any news to show.',
    );
    // Supabase does keep request logs for a while, so the policy must not say nothing is stored
    expect(section?.text).toContain('Supabase keeps these in short-lived technical logs');
    expect(section?.text).toContain(
      "We don't save them in our own records or use them to identify you.",
    );
    expect(section?.text).not.toContain("We don't store it");
  });

  it('names all three portal emails and where to turn each off (ADR-0004, ADR-0008)', () => {
    const section = PRIVACY.sections.find((item) => item.heading === PORTAL_HEADING);
    expect(section?.text).toContain(
      "We email you and your child (if they have their own account) when new work is set, the day before online work is due if it hasn't been handed in yet, and when work is marked and returned.",
    );
    expect(section?.text).toContain(
      'These are service emails; you can turn each one off in Account → Notifications.',
    );
    expect(section?.text).not.toContain("When your child's work is marked and returned");
  });

  it('names Resend as the overseas service that sends portal emails (APP 1.4)', () => {
    const section = PRIVACY.sections.find((item) => item.heading === PORTAL_HEADING);
    expect(section?.text).toContain(
      'Resend (United States) sends our sign-in and portal emails; all of these may process data outside Australia.',
    );
  });

  it('says staff phone numbers are kept, why, and who can see them (item 4, AC-4.9)', () => {
    const section = PRIVACY.sections.find((item) => item.heading === PORTAL_HEADING);
    expect(section?.text).toContain('For tutors and other staff we also keep a phone number');
    expect(section?.text).toContain('given at account setup or added later on My profile');
    expect(section?.text).toContain('kept up to date by them or an admin');
    expect(section?.text).toContain('We use it to contact them about classes');
    expect(section?.text).toContain(
      'only they and AJ Classes admins can see it, and it is never published',
    );
  });

  it('no longer calls the portal section student and parent only', () => {
    const headings = PRIVACY.sections.map((section) => section.heading);
    expect(headings).not.toContain('Student and parent portal accounts');
  });

  it('covers photos, videos and testimonials by age, with a release, safety rules and removal (December 2026)', () => {
    const media = PRIVACY.sections.find(
      (item) => item.heading === 'Photos, videos and testimonials',
    );
    expect(media?.text).toContain('we also ask for a signed media release for that photo or video');
    expect(media?.text).toContain(
      'For a student under 18, a parent or guardian signs, and we also ask the student',
    );
    expect(media?.text).toContain('When a student turns 18, we ask them to confirm');
    expect(media?.text).toContain('makes no difference to enrolment, classes or fees');
    expect(media?.text).toContain(
      'never show a school uniform or crest, a home suburb or a location tag',
    );
    expect(media?.text).toContain('Google and Meta, in the United States');
    expect(media?.text).toContain('at least every 2 years');
    // Saurabh, 3 Dec 2026; the written media consent form (docs/requirements/release-2) matches.
    expect(media?.text).toContain('within 5 business days we unpublish the item');
    expect(media?.text).toContain(
      'within 30 to 45 days, depending on each platform’s own deletion process, we delete it from every platform we posted it on',
    );
    expect(media?.text).toContain('stop any paid promotion');
    const choices = PRIVACY.sections.find((item) => item.heading === 'Optional permissions');
    expect(choices?.text).not.toContain('we can’t always remove something already shared');
    expect(choices?.text).toContain('see Photos, videos and testimonials');
  });

  it('has a plain-English summary for students, a breach statement and complaint times (December 2026)', () => {
    expect(PRIVACY.sections[0]?.heading).toBe('For students: the short version');
    expect(PRIVACY.sections[0]?.text).toContain('If anything ever makes you feel unsafe');
    expect(PRIVACY.intro).toContain('we follow the Australian Privacy Principles');
    const children = PRIVACY.sections.find((item) => item.heading === 'Children');
    expect(children?.text).toContain('we ask the student');
    const breaches = PRIVACY.sections.find((item) => item.heading === 'Data breaches');
    expect(breaches?.text).toContain('likely to cause serious harm');
    const complaints = PRIVACY.sections.find((item) => item.heading === 'Complaints');
    expect(complaints?.text).toContain('within 5 business days');
    expect(complaints?.text).toContain('within 30 days');
  });
});
