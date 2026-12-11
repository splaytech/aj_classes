// Public fees page (/fees). Figures are from the AJ Classes fee sheet Saurabh supplied on
// 11 Dec 2026: per 10 weeks, GST not included. `perClass` is the price of one 1.5-hour class in
// one subject. Card points say only what the site already says we do.

import { VCE_SUBJECTS } from './programmes.constants';

export type FeeOption = {
  name: string;
  perClass: number;
  classesPerWeek: number;
  total: number;
  points: readonly string[];
  /** The card we draw the eye to when a year has more than one pathway. */
  badge?: string;
};

export type FeeYear = {
  year: number;
  options: readonly FeeOption[];
  science?: Pick<FeeOption, 'perClass' | 'total'>;
};

const SELECTIVE_BADGE = 'Selective pathway';
const CORE = 'Maths and English, 3 hours a week';
const CURRICULUM = 'Aligned to the Victorian Curriculum';
const FOUNDATIONS = 'Strong foundations for NAPLAN and beyond';
const EXAM_PRACTICE = 'Timed practice that builds exam confidence';

function primary(perClass: number, total: number): FeeOption {
  return {
    name: 'Maths and English',
    perClass,
    classesPerWeek: 2,
    total,
    points: [CORE, CURRICULUM, FOUNDATIONS],
  };
}

function excellence(perClass: number, total: number, name = 'Academic Excellence'): FeeOption {
  return {
    name,
    perClass,
    classesPerWeek: 2,
    total,
    points: [CORE, CURRICULUM, 'Personal targets for every term'],
  };
}

function selective(perClass: number, total: number, name: string, extra: string): FeeOption {
  return {
    name,
    perClass,
    classesPerWeek: 2,
    total,
    points: [CORE, extra, EXAM_PRACTICE],
    badge: SELECTIVE_BADGE,
  };
}

function vce(units: string): FeeOption {
  return {
    name: units,
    perClass: 75,
    classesPerWeek: 1,
    total: 750,
    points: [
      'One 1.5-hour class a week, for each subject',
      VCE_SUBJECTS.map((subject) => subject.name).join(', '),
      'Choose only the subjects you need',
    ],
  };
}

const TEST_PREP = 'Exclusive selective test preparation';

export const FEES = {
  seo: {
    title: 'Fees | AJ Classes',
    description:
      'AJ Classes fees for Years 2 to 10 Maths, English and Science, selective entry preparation and VCE.',
  },
  navLabel: 'Fees',
  eyebrow: 'Fees',
  heading: 'Invest in their next big step',
  intro:
    'Small groups, qualified teachers and a plan built around your child. Pick a year level and see exactly what a term costs.',
  proof: [
    { value: '10', label: 'selective school offers in 2026' },
    { value: '20+', label: 'years of teaching experience' },
    { value: '10', label: 'students at most in a class, in person' },
  ],
  pickerHeading: 'Which year is your child in?',
  yearLabel: (year: number) => `Year ${year}`,
  priceNote: 'for 10 weeks, plus GST',
  perClass: (price: string) => `${price} per 1.5-hour class`,
  cta: 'Register your interest',
  science: {
    heading: 'Add Science',
    text: 'One extra 1.5-hour class a week.',
  },
  years: [
    { year: 2, options: [primary(33, 660)] },
    { year: 3, options: [primary(35, 700)] },
    { year: 4, options: [primary(35, 700)] },
    { year: 5, options: [primary(37, 740)] },
    { year: 6, options: [primary(40, 800)], science: { perClass: 40, total: 400 } },
    {
      year: 7,
      options: [excellence(40, 800), selective(42, 840, 'Selective Entry preparation', TEST_PREP)],
      science: { perClass: 42, total: 420 },
    },
    {
      year: 8,
      options: [
        excellence(42, 840, 'Academic Excellence (and Terms 3 and 4)'),
        selective(
          45,
          900,
          'Selective School Readiness and Preparation',
          'Selective school readiness and preparation',
        ),
      ],
      science: { perClass: 45, total: 450 },
    },
    {
      year: 9,
      options: [
        excellence(45, 900, 'Academic Excellence (and Terms 3 and 4)'),
        selective(47, 940, 'Selective Entry preparation', TEST_PREP),
      ],
      science: { perClass: 48, total: 480 },
    },
    {
      year: 10,
      options: [excellence(52, 1040, 'Maths and English')],
      science: { perClass: 55, total: 550 },
    },
    { year: 11, options: [vce('VCE Units 1 and 2')] },
    { year: 12, options: [vce('VCE Units 3 and 4')] },
  ] satisfies readonly FeeYear[],
  /** The year shown first: it has both pathways and the Science add-on. */
  defaultYear: 7,
  included: {
    heading: 'What your child gets',
    items: [
      {
        title: 'A first assessment',
        text: 'We find their strengths and gaps before choosing the class.',
      },
      {
        title: 'Small groups',
        text: 'Real attention for every student, alongside motivated classmates.',
      },
      {
        title: 'Feedback and progress',
        text: 'Regular updates, so you always know how they are going.',
      },
      {
        title: 'Student portal',
        text: 'Online assignments and mock tests, with marks in one place.',
      },
    ],
  },
  support: {
    heading: 'Every child should learn',
    text: 'If fees are a worry, talk to us. Ask about fee support.',
    link: 'Ask about fee support',
  },
  closing: {
    heading: 'Not sure which class fits?',
    text: 'Tell us your child’s year level. We reply within 3 business days to arrange an assessment.',
  },
  smallPrint:
    'Fees are in Australian dollars, do not include GST, and are paid in full before the term begins.',
  termsLink: 'Fees, payment and refund terms',
  price: (amount: number) => `$${amount.toLocaleString('en-AU')}`,
  errorBoundary: {
    heading: 'We couldn’t show our fees',
    text: 'Please try again, or contact us and we’ll send them to you.',
    backHome: 'Back to the home page',
  },
} as const;
