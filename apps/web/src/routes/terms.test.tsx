import { screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { BUSINESS, PRIVACY, ROUTES, SEO, TERMS } from '@/constants';
import { renderAt } from '@/test/render';

import TermsPage, { ErrorBoundary, meta } from './terms';

vi.mock('@/lib/use-has-news', () => ({ useHasNews: () => false }));

describe('/terms (open sign-up AC-50)', () => {
  it('has one h1, the date, the intro and every section', () => {
    renderAt(<TermsPage />, ROUTES.terms);
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(TERMS.heading);
    expect(screen.getByText(TERMS.lastUpdated)).toBeInTheDocument();
    expect(screen.getByText(TERMS.intro)).toBeInTheDocument();
    for (const section of TERMS.sections) {
      expect(screen.getByRole('heading', { level: 2, name: section.heading })).toBeInTheDocument();
    }
  });

  it('says exactly what the first official mock test is, costs and leaves out', () => {
    renderAt(<TermsPage />, ROUTES.terms);
    const section = screen.getByRole('heading', { level: 2, name: 'First official mock test' })
      .parentElement as HTMLElement;
    const text = section.textContent ?? '';
    expect(text).toContain(
      'three components: Mathematics, Quantitative Reasoning, and Reading and Verbal Reasoning',
    );
    expect(text).toContain('It has no Writing component');
    expect(text).toContain('Writing is not taken online and is not part of this mock test');
    expect(text).toContain('does not count towards your score, rank or percentile');
    expect(text).toContain('calculated from the three components above only');
    expect(text).toContain('The fee to attempt this mock test is $5');
    expect(text).toContain(BUSINESS.email);
  });

  it('explains how a mock test works: components, time, zero for a missed one, practice only', () => {
    renderAt(<TermsPage />, ROUTES.terms);
    const section = screen.getByRole('heading', { level: 2, name: 'Mock tests' })
      .parentElement as HTMLElement;
    const text = section.textContent ?? '';
    expect(text).toContain('does not predict, and does not replace');
    expect(text).toContain('one at a time');
    expect(text).toContain('its time keeps running');
    expect(text).toContain('scores zero');
  });

  it('links to the Privacy Policy', () => {
    renderAt(<TermsPage />, ROUTES.terms);
    // The footer links Privacy too; this is the page's own link, in its "Your information" part.
    const section = screen.getByRole('heading', {
      level: 2,
      name: 'Your information',
    }).parentElement;
    if (!section) throw new Error('no Your information section');
    expect(within(section).getByRole('link', { name: 'Privacy Policy' })).toHaveAttribute(
      'href',
      ROUTES.privacy,
    );
  });

  it('has its own meta and ErrorBoundary', () => {
    const tags = meta() as { title?: string; content?: string }[];
    expect(tags.some((tag) => tag.title?.includes(SEO.terms.title))).toBe(true);
    expect(tags.some((tag) => tag.content === SEO.terms.description)).toBe(true);
    renderAt(<ErrorBoundary />, ROUTES.terms);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      TERMS.errorBoundary.heading,
    );
  });

  it('has each section once', () => {
    const headings = TERMS.sections.map((section) => section.heading);
    expect(new Set(headings).size).toBe(headings.length);
  });

  it('says only true things: signed-up accounts get mock tests, and the contact email is the business one', () => {
    const all = JSON.stringify(TERMS).toLowerCase();
    // Mock tests are live for signed-up accounts (December 2026 review, finding 3).
    expect(all).toContain('mock test');
    expect(all).toContain(BUSINESS.email.toLowerCase());
  });

  it('agrees with the Privacy Policy that service e-mails are part of the service', () => {
    const emails = TERMS.sections.find((section) => section.heading === 'Emails and SMS');
    const permissions = PRIVACY.sections.find((section) => section.heading === 'Your choices');
    expect(emails?.text).toContain('part of our service');
    expect(permissions?.text).toContain('part of our service');
  });

  it('has the health, supervision and conduct sections the setup boxes refer to (December 2026)', () => {
    const text = (heading: string) =>
      TERMS.sections.find((section) => section.heading === heading)?.text ?? '';
    expect(text('Health and emergencies')).toContain('call an ambulance');
    expect(text('Health and emergencies')).toContain('Any costs, including ambulance costs');
    expect(text('Supervision, drop-off and pick-up')).toContain(
      'during their class times at our centres',
    );
    // The leaving-alone permission is given by e-mailing us, like the Privacy Policy says.
    expect(text('Supervision, drop-off and pick-up')).toContain(
      'by emailing hello@ajclasses.com.au',
    );
    expect(text('Supervision, drop-off and pick-up')).not.toContain('Account → Your choices');
    expect(text('Student code of conduct')).toContain(
      'not to record, screenshot or share classes, tests, answers or other students’ work',
    );
    expect(TERMS.lastUpdated).toBe('Last updated: December 2026');
  });

  it('has the payment and refund policy, keeping Australian Consumer Law rights (December 2026)', () => {
    const text = (heading: string) =>
      TERMS.sections.find((section) => section.heading === heading)?.text ?? '';
    expect(TERMS.intro).toContain('enrolment with AJ Classes');
    expect(text('Fees and payment')).toContain('paid in full and in advance');
    expect(text('Fees and payment')).toContain('Before you pay');
    expect(text('Refunds')).toContain('Once paid, term fees are non-refundable');
    expect(text('Refunds')).toContain('Australian Consumer Law');
    const order = TERMS.sections.map((section) => section.heading);
    expect(order.indexOf('Refunds')).toBe(order.indexOf('Fees and payment') + 1);
  });

  it('has a public child safety commitment and says how to raise a concern (December 2026)', () => {
    const text = TERMS.sections.find((section) => section.heading === 'Child safety')?.text ?? '';
    expect(text).toContain('zero tolerance for child abuse');
    expect(text).toContain('Working with Children Check or Victorian teacher registration');
    expect(text).toContain('report to Victoria Police or Child Protection when required');
    expect(text).toContain(BUSINESS.email);
    expect(text).toContain('call 000');
  });

  it('says who may film or record students (December 2026)', () => {
    const text =
      TERMS.sections.find((section) => section.heading === 'Photos, filming and recording')?.text ??
      '';
    expect(text).toContain(
      'There is no private filming of students: no one may photograph, film or record a student in private or without consent.',
    );
    expect(text).toContain('only AJ Classes staff photograph, film or record students');
    expect(text).toContain('must not photograph, film or record other students');
  });

  it('says how the terms are accepted and that emails and SMS come with enrolling (Saurabh, 3 Dec 2026)', () => {
    const text = (heading: string) =>
      TERMS.sections.find((section) => section.heading === heading)?.text ?? '';
    expect(text('Accepting these terms')).toContain('including Fees and payment and Refunds');
    expect(text('Accepting these terms')).toContain('tick the box to agree');
    expect(text('Emails and SMS')).toContain('news and offers by email and SMS');
    expect(text('Emails and SMS')).toContain('by replying STOP to an SMS');
  });
});
