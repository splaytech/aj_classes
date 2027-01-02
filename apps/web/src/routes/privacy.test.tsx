import { describe, expect, it } from 'vitest';

import { PRIVACY } from '@/constants';

const PORTAL_HEADING = 'Portal accounts';

describe('Privacy Policy content', () => {
  it('explains the one setup box and how to change or withdraw a choice (Saurabh, 7 Dec 2026)', () => {
    const section = PRIVACY.sections.find((item) => item.heading === 'Your choices');
    expect(section?.text).not.toContain('Account → Your choices');
    expect(section?.text).toContain(
      'covers emails and SMS from AJ Classes, including news and offers',
    );
    expect(section?.text).toContain(
      'recording online classes for students to review, and sharing their child’s name, result and photo',
    );
    expect(section?.text).not.toContain('A second, optional box');
    expect(section?.text).toContain(
      'opt out of sharing results, videos, news and offers, or class recordings, each separately, at any time by emailing hello@ajclasses.com.au',
    );
    expect(section?.text).toContain('unsubscribe from news and offers');
    const messages = PRIVACY.sections.find((item) => item.heading === 'Messages we send');
    expect(messages?.text).toContain('parents who agreed when they set up their account');
    expect(messages?.text).toContain('a parent’s agreement doesn’t extend to their child');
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

  it('says what a mock test keeps and who sees it (ruling S-2, updated 16 Dec 2026)', () => {
    const portal = PRIVACY.sections.find((item) => item.heading === PORTAL_HEADING);
    expect(portal?.text).toContain(
      'we keep your answers, including anything you write, your scores and any teacher’s comments until your account is deleted. AJ Classes admins can see your name and scores.',
    );
    expect(portal?.text).toContain('your name is not shown on the marking screen');
    expect(portal?.text).toContain('can see each final score, rank and percentile, without names');
    expect(portal?.text).toContain('but not their answers. No one is shown another person’s name.');
  });

  it('says parents and guardians can sign up, and what a signed-up account gets (open sign-up AC-43)', () => {
    const all = JSON.stringify(PRIVACY);
    expect(all).not.toContain('only by invitation');
    const portal = PRIVACY.sections.find((item) => item.heading === PORTAL_HEADING);
    expect(portal?.text).toContain(
      'or by parents and guardians signing up themselves when sign-up is open',
    );
    expect(portal?.text).toContain('whether you signed up with your email or with Google');
    expect(portal?.text).toContain('sees our latest news and can take our mock tests');
    const collect = PRIVACY.sections.find((item) => item.heading === 'What we collect');
    expect(collect?.text).toContain('or sign up for a portal account');
    const choices = PRIVACY.sections.find((item) => item.heading === 'Your choices');
    expect(choices?.text).toContain(
      'they tick one box to agree to our Terms & Conditions and this policy',
    );
    expect(PRIVACY.lastUpdated).toBe('Last updated: December 2026');
  });

  it('covers class recordings, health information and the two new permissions (December 2026)', () => {
    const recordings = PRIVACY.sections.find((item) => item.heading === 'Class recordings');
    expect(recordings?.text).toContain(
      'we don’t record a class where any parent of a student taking part has opted out',
    );
    expect(recordings?.text).toContain('never publicly');
    const health = PRIVACY.sections.find((item) => item.heading === 'Health information');
    expect(health?.text).toContain('The portal doesn’t store health information.');
    expect(health?.text).toContain('This is sensitive information');
    const collect = PRIVACY.sections.find((item) => item.heading === 'What we collect');
    expect(collect?.text).toContain('(see Health information)');
    const choices = PRIVACY.sections.find((item) => item.heading === 'Your choices');
    expect(choices?.text).toContain('class recordings, each separately');
    expect(choices?.text).toContain('let their child leave the centre on their own after class');
    // Consents are opted out of by e-mail; there is no Your choices page in the portal.
    expect(choices?.text).not.toContain('Account → Your choices');
    expect(choices?.text).toContain('use the link in any email or reply STOP to an SMS');
    expect(choices?.text).toContain('parents email us at hello@ajclasses.com.au');
    const portal = PRIVACY.sections.find((item) => item.heading === PORTAL_HEADING);
    expect(portal?.text).toContain(
      'when they agreed to our Terms, including the health and pick-up terms',
    );
    expect(portal?.text).toContain('when they agreed to our student code of conduct');
  });

  it('covers the app without claiming more than its code does (mobile app backend AC-13)', () => {
    const app = PRIVACY.sections.find((item) => item.heading === 'The AJ Classes app');
    expect(app?.text).toContain('including for students under 18');
    expect(app?.text).toContain('never receives your face, fingerprint or passcode');
    expect(app?.text).toContain('Cloudflare Turnstile');
    expect(app?.text).toContain('no advertising and no analytics');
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

  it('says what can be uploaded, who sees it, and what stays in documents (item 2, S3)', () => {
    const section = PRIVACY.sections.find((item) => item.heading === PORTAL_HEADING);
    expect(section?.text).toContain(
      'Students can upload photos, PDFs or Word documents of their work, and tutors can attach worksheets.',
    );
    expect(section?.text).toContain(
      'Only the student can see a file until they hand it in; after that, their tutors, our admins and their linked parents can too.',
    );
    expect(section?.text).toContain(
      "Photos are shrunk in the browser before upload, which also removes location data; PDFs and Word documents are stored as they are, including any details saved inside them, such as the author's name.",
    );
    expect(section?.text).toContain(
      'Files are stored privately with Supabase (Sydney) and are deleted when the assignment is deleted.',
    );
    // No sweep of left-over copies exists yet, so the policy mustn't promise one.
    expect(section?.text).not.toContain('cleared out');
  });

  it('names Resend as the overseas service that sends portal emails (APP 1.4)', () => {
    const section = PRIVACY.sections.find((item) => item.heading === PORTAL_HEADING);
    // configs.md: the Resend domain is in the Tokyo region.
    expect(section?.text).toContain(
      'Resend (a United States company, sending from Japan) sends our sign-in and portal emails; all of these may process data outside Australia.',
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
    const text = (heading: string) =>
      PRIVACY.sections.find((item) => item.heading === heading)?.text ?? '';
    const media = text('Photos, videos and testimonials');
    expect(media).toContain(
      'We never publish any of it without a signed media release for that item',
    );
    expect(media).toContain('A testimonial release doesn’t cover a child’s results');
    expect(media).toContain('if the student says no, we don’t publish, even if a parent agreed');
    expect(media).toContain('When a student turns 18, we ask them to confirm');
    expect(media).toContain('makes no difference to enrolment, classes, marks or fees');
    expect(media).toContain(
      'never show a school uniform or crest, a home suburb or a location tag',
    );
    expect(media).toContain('You keep the copyright in a video or photo you make');
    expect(media).toContain('TikTok in Singapore');
    expect(media).toContain('at least every 2 years');
    const safe = text('Keeping published content safe');
    expect(safe).toContain('We don’t tag students');
    expect(safe).toContain('face recognition, voice cloning or to train AI');
    // Saurabh, 3 Dec 2026; the written media consent form (docs/requirements/release-2) matches.
    const withdraw = text('Withdrawing media consent');
    expect(withdraw).toContain('Within 5 business days we unpublish the item');
    expect(withdraw).toContain(
      'Within 30 to 45 days, depending on each platform’s own deletion process, we delete it from every platform we posted it on',
    );
    expect(withdraw).toContain('stop any paid promotion');
    const choices = text('Your choices');
    expect(choices).not.toContain('we can’t always remove something already shared');
    expect(choices).toContain('(see Photos, videos and testimonials)');
    expect(choices).toContain('we’ll follow the steps in Withdrawing media consent');
  });

  it('has a plain-English summary for students, a breach statement and complaint times (December 2026)', () => {
    expect(PRIVACY.sections[0]?.heading).toBe('For students: the short version');
    expect(PRIVACY.sections[0]?.text).toContain('If anything ever makes you feel unsafe');
    expect(PRIVACY.sections[0]?.text).toContain('We never ask you to make a social media account');
    // Not a claim of full APP compliance until the Privacy Act's coverage is confirmed.
    expect(PRIVACY.intro).toContain('we aim to follow the Australian Privacy Principles');
    const text = (heading: string) =>
      PRIVACY.sections.find((item) => item.heading === heading)?.text ?? '';
    expect(text('Children')).toContain('we ask the student');
    expect(text('Keeping information secure')).toContain('likely to cause serious harm');
    expect(text('Keeping information secure')).toContain('access ends when someone leaves');
    expect(text('Complaints')).toContain('within 5 business days');
    expect(text('Complaints')).toContain('within 30 days');
    expect(text('Complaints')).toContain('Health Complaints Commissioner Victoria');
  });

  it('names where data is stored, the AI use, retention by record type and account closure (December 2026)', () => {
    const text = (heading: string) =>
      PRIVACY.sections.find((item) => item.heading === heading)?.text ?? '';
    const stored = text('Where your information is stored');
    expect(stored).toContain('Supabase, in Sydney, Australia');
    expect(stored).toContain('Zoho’s Australian data centre');
    expect(stored).toContain('sending from Japan');
    const ai = text('AI and automated decisions');
    expect(ai).toContain('We don’t use AI to mark students’ work');
    expect(ai).toContain('Claude, by Anthropic');
    const keep = text('How long we keep it');
    expect(keep).toContain('Invoices and other financial records: 5 years');
    expect(keep).toContain('Class recordings: until the end of the term');
    expect(text('Closing an account and deleting information')).toContain('within 30 days');
    expect(text('Messages we send')).toContain(
      'a parent’s agreement doesn’t extend to their child',
    );
    expect(text('Health information')).toContain(
      'securely destroy it within 3 months after they leave',
    );
    expect(text('Portal accounts')).toContain('never show the picture');
  });
});
