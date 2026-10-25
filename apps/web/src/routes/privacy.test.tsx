import { describe, expect, it } from 'vitest';

import { PRIVACY } from '@/constants';

describe('Privacy Policy content', () => {
  it('explains the optional permissions and how to withdraw them', () => {
    const section = PRIVACY.sections.find((item) => item.heading === 'Optional permissions');
    expect(section?.text).toContain('Account → Your choices');
    expect(section?.text).toContain('None of these is needed');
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

  it('says families get a "work returned" email and where to turn it off (ADR-0004)', () => {
    const section = PRIVACY.sections.find(
      (item) => item.heading === 'Student and parent portal accounts',
    );
    expect(section?.text).toContain(
      "When your child's work is marked and returned, we email you and your child (if they have their own account).",
    );
    expect(section?.text).toContain('you can turn them off in Account → Notifications');
  });

  it('says what can be uploaded, who sees it, and what stays in documents (item 2, S3)', () => {
    const section = PRIVACY.sections.find(
      (item) => item.heading === 'Student and parent portal accounts',
    );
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
    const section = PRIVACY.sections.find(
      (item) => item.heading === 'Student and parent portal accounts',
    );
    expect(section?.text).toContain(
      'Resend (United States) sends our sign-in and portal emails; all of these may process data outside Australia.',
    );
  });
});
