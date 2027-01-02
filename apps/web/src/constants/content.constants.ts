// All user-facing copy on the site, grouped by section (PRP Appendix A).
// To change any wording, edit it here. Components never contain text of their own.
// A section with empty content is hidden automatically.

import { BUSINESS, BUSINESS_ADDRESS } from './business.constants';
import type { SocialPlatform } from './business.constants';
import { CAREERS } from './careers.constants';
import { PROGRAMMES, PROGRAMME_SLUGS } from './programmes.constants';
import { ROUTES, SECTION_IDS, programmePath } from './routes.constants';

export const TAGLINE = 'Every student can rise.';

export const LOGO = {
  alt: 'AJ Classes logo',
  wordmarkBold: 'AJ',
  wordmarkRegular: 'Classes',
};

export const A11Y = {
  skipToContent: 'Skip to main content',
  mainNavigation: 'Main navigation',
  quickLinks: 'Fees and mock tests',
  openMenu: 'Open menu',
  closeMenu: 'Close menu',
  homeLink: 'AJ Classes home',
  socialLinks: 'AJ Classes on social media',
  captcha: 'Spam protection check', // the Turnstile check on portal sign-in
};

// Where classes run. Shown in the footer and the contact details card.
const LOCATION = `${BUSINESS.suburbsText} VIC · Online across Australia`;

// Header links. A link can have sub-links (shown as a small dropdown on desktop, indented in
// the phone menu). Programmes lists every programme page, with a "New" tag where it applies.
export const NAV = {
  links: [
    {
      label: 'Programmes',
      sectionId: SECTION_IDS.programmes,
      subLinks: PROGRAMMES.items.map((programme) => ({
        id: programme.slug,
        label: programme.menuLabel,
        href: programmePath(programme.slug),
        isNew: programme.isNew,
      })),
    },
    { label: 'Our Approach', sectionId: SECTION_IDS.approach },
    { label: 'About', sectionId: SECTION_IDS.about },
    { label: 'Contact', sectionId: SECTION_IDS.contact },
  ],
  // FAQ and News live in the footer, not here: the bar stays at five links (2026-10-30 tidy).
  // A page, not a home-page section, so it sits outside `links`. Always shown, last (DEC-HL-2).
  careersLink: { label: CAREERS.linkLabel, href: ROUTES.careers },
  // What most visitors come for, so always in view: a row under the logo on phones and tablets,
  // beside the menu on desktop.
  feesLink: { label: 'Fees', href: ROUTES.fees },
  mockTestsLink: { label: 'Mock tests', liveTag: 'Live' },
  cta: 'Register Interest',
  // One link for everyone: the portal sends each person to their own home by role.
  signIn: 'Sign in',
  signInLabel: 'Sign in to the AJ Classes portal (staff, students and parents)',
};

export const ANNOUNCEMENT = {
  icon: '🔥',
  text: 'Enrolling now for 2027:',
  cta: 'Register interest →',
};

export const HERO = {
  headline: 'AJ Classes: Selective Entry Exam & Interview Coaching',
  supporting: `Small-group coaching in Maths, Science and English for Years 5–10, plus NAPLAN preparation from Year 2. In person in ${BUSINESS.suburbsText}, or online anywhere in Australia.`,
  primaryCta: 'Register Interest',
  secondaryCta: 'Ask a Question',
  proofPoints: [
    '10 selective school offers in 2026',
    '20+ years of teaching experience',
    'Small groups, twice a week',
  ],
};

export const WHY_US = {
  heading: 'Why AJ Classes',
  cards: [
    {
      title: 'Exam and interview ready',
      text: 'We cover every part of selective entry, from reading, writing, maths and reasoning to mock interviews with written feedback.',
    },
    {
      title: 'Small groups, real attention',
      text: 'Two 1.5-hour classes a week in small groups (up to 10 students in person), so every student is seen, heard and challenged.',
    },
    {
      title: 'Aligned to the Victorian Curriculum',
      text: 'Our Maths, Science and English lessons follow what is taught in Victorian schools, so classes support schoolwork as well as exams.',
    },
    {
      title: 'A plan for every student',
      text: 'An initial assessment shows where your child stands, then we set personalised targets for the term.',
    },
    {
      title: 'Qualified, checked teachers',
      text: 'Qualified teachers with more than 20 years of combined teaching experience, each holding a Working with Children Check.',
    },
    {
      title: 'Learning for everyone',
      text: 'We believe every child should learn. Ask us about fee support.',
    },
  ],
};

export type ResultId = 'selective' | 'jmss' | 'scholarships';

type ResultItem = {
  id: ResultId;
  value: string;
  label: string;
  /** What the figure is made of, shown as a list (ui-polish.md §3, item 1). */
  breakdown: readonly { label: string; value: string }[];
  /** One line of context, for cards with little or no breakdown (general facts only). */
  about?: string;
  /** Short ticked points about how we prepared these students (our own services only). */
  highlights?: readonly string[];
  /** The programme that prepares for it, at the bottom of the card. */
  link: { href: string; label: string };
};

export const RESULTS = {
  heading: 'Our 2026 results',
  /** Visible text of every card's link; screen readers hear the full `link.label`. */
  linkText: 'How we prepare',
  items: [
    {
      id: 'selective',
      value: '10',
      label: 'Selective high school offers for Year 9',
      breakdown: [
        { label: 'Melbourne High School', value: '4' },
        { label: 'Suzanne Cory High School', value: '4' },
        { label: "The Mac.Robertson Girls' High School", value: '1' },
        { label: 'Nossal High School', value: '1' },
      ],
      link: {
        href: programmePath(PROGRAMME_SLUGS.selectiveEntry),
        label: 'How we prepare for the selective entry exam',
      },
    },
    {
      id: 'jmss',
      value: '5',
      label: 'John Monash Science School offers',
      breakdown: [
        { label: 'Year 10', value: '3' },
        { label: 'Year 11', value: '2' },
      ],
      about:
        "Victoria's specialist senior secondary school for science, maths and technology, with entry from Year 10.",
      link: {
        href: programmePath(PROGRAMME_SLUGS.selectiveEntry),
        label: 'How we prepare for entry exams',
      },
    },
    {
      id: 'scholarships',
      value: '3',
      label: 'Private school scholarships',
      breakdown: [],
      about:
        "Scholarships are usually awarded after the school's own scholarship exam, often followed by an interview.",
      highlights: [
        'Practice in the style and timing of each school’s scholarship exam',
        'Mock interviews with written feedback',
      ],
      link: {
        href: programmePath(PROGRAMME_SLUGS.sealAndScholarships),
        label: 'How we prepare for scholarships',
      },
    },
  ] satisfies readonly ResultItem[],
  note: 'Our students also exceeded expectations in NAPLAN and improved significantly in ICAS.',
};

export type ApproachStepId = 'assess' | 'plan' | 'practise' | 'review';

// `assertion` is a short, school-as-subject ("We…") headline; optional keeps the
// renderer null-safe for any step that doesn't have one (ui-polish.md §3, item 2).
type ApproachStep = { id: ApproachStepId; name: string; text: string; assertion?: string };

export const APPROACH = {
  heading: 'Our Approach',
  paragraphs: [
    'At AJ Classes, we believe every student can rise with the right guidance at the right time. We teach in small groups, so each student gets real attention while learning alongside motivated peers.',
    "Selective entry isn't only about the exam. We build strong foundations in Maths, Science and English, sharpen exam technique under timed conditions, and prepare students to speak with confidence at interview.",
    "Parents are part of the journey too. We keep you informed about your child's progress and next steps.",
  ],
  stepLabel: (step: number, total: number) => `Step ${step} of ${total}`,
  steps: [
    {
      id: 'assess',
      name: 'Assess',
      assertion: 'We start by knowing your child.',
      text: 'A first assessment pinpoints exactly where your child stands — their strengths, gaps and goals.',
    },
    {
      id: 'plan',
      name: 'Plan',
      assertion: 'We build a plan that fits.',
      text: 'We place your child in the right small group and set clear, personal targets for the term.',
    },
    {
      id: 'practise',
      name: 'Practise',
      assertion: 'We turn practice into confidence.',
      text: 'Twice-weekly classes build real skill, and timed practice builds exam confidence.',
    },
    {
      id: 'review',
      name: 'Review',
      assertion: 'We keep you in the loop.',
      text: 'You get regular feedback and progress updates, and focused interview preparation when it counts.',
    },
  ] satisfies readonly ApproachStep[],
};

export const ABOUT = {
  heading: 'About Us',
  story: `AJ Classes started with a simple belief: every child can learn and rise, whatever their background. From our classrooms in ${BUSINESS.suburbsText}, and online for families across Australia, we prepare students for Victoria's selective entry high schools, from the exam through to the interview, and support them from their first NAPLAN to choosing VCE subjects and beyond. We keep our groups small and our standards high, and we offer fee support so that more motivated students can learn with us.`,
  teamHeading: 'Our team',
  team: 'Our qualified teachers bring more than 20 years of combined teaching experience in Maths, Science and English, and in preparing students for selective entry exams and interviews.',
  badge: 'Working with Children Check held',
  // The badge links to the Victorian Government's WWC Check page (checked 22 Oct 2026).
  badgeUrl: 'https://www.vic.gov.au/working-with-children-check',
  badgeLinkLabel:
    'Working with Children Check held: about the check on vic.gov.au (opens in a new tab)',
};

export const FAQ = {
  heading: 'Frequently Asked Questions',
  items: [
    {
      question: 'What is the Victorian selective entry exam?',
      answer:
        "Victoria's selective entry high schools offer places for Year 9 through a statewide entrance exam that students sit in Year 8. The exam tests skills such as reading, writing, mathematics and reasoning. We cover every section: reading comprehension, creative and persuasive writing, mathematics, and verbal and quantitative reasoning. Places are highly competitive, so early, structured preparation makes a real difference.",
    },
    {
      question: 'Which year levels does AJ Classes teach?',
      answer:
        'NAPLAN preparation starts in Year 2, and Maths, Science and English tutoring runs from Year 5 to Year 10. Selective entry exam preparation runs from Year 6, and interview coaching from Year 8. We also offer SEAL and scholarship preparation, VCE subject-selection counselling, and UCAT and GAMSAT preparation (classes start January 2027).',
    },
    {
      question: 'Do you help with choosing VCE subjects?',
      answer:
        "Yes. We run counselling sessions with students and their parents together, giving complete guidance on choosing VCE subjects that suit the student's strengths, interests and future goals.",
    },
    {
      question: 'Are classes online or in person?',
      answer: `Both. We run small in-person classes in ${BUSINESS.suburbsText}, and live online classes for students anywhere in Australia.`,
    },
    {
      question: 'How big are the groups?',
      answer:
        'In-person groups have up to 10 students, so everyone gets attention; online group sizes vary. Classes are live and teacher-led, and run for 1.5 hours, twice a week.',
    },
    {
      question: 'How do I enrol?',
      answer:
        "Register your interest using the form on this page. We'll get back to you within 3 business days to book an initial assessment, explain fees, and share term dates and the timetable. We have two 2027 batches, starting on 4 January 2027 and 11 January 2027. Joining mid-term is considered case by case.",
    },
    {
      question: 'How much are the fees?',
      answer:
        'Our fees depend on year level and class, and are listed on our fees page. We believe every child should learn, so please ask us about fee support.',
      link: { href: ROUTES.fees, label: 'See our fees' },
    },
    {
      question: 'Are your teachers checked and qualified?',
      answer:
        'Yes. All our teachers are qualified, with more than 20 years of combined teaching experience, and each holds a current Working with Children Check.',
    },
  ],
};

export const CONTACT_FORM = {
  heading: 'Register your interest',
  intro:
    "Leave your name and email, and we'll be in touch within 3 business days. There's no obligation.",
  labels: {
    name: 'Your name',
    email: 'Email',
    phone: 'Phone',
    message: 'How can we help?',
    updatesConsent: 'Email me about AJ Classes updates and enrolment openings.',
  },
  optional: '(optional)',
  privacyNoticeBefore: 'By submitting, you confirm you’ve read our',
  privacyLinkText: 'Privacy Policy',
  privacyNoticeAfter: '.',
  space: ' ',
  submit: 'Register interest',
  submitting: 'Sending…',
  emailSubjectPrefix: '[AJ Classes]',
  emailSubject: 'Website enquiry',
  yes: 'Yes',
  no: 'No',
  successHeading: 'Message sent',
  success: "Thank you! We've received your details and will be in touch within 3 business days.",
};

// The card beside the form. A row with no value (e.g. phone or hours still TBC) is hidden.
export const CONTACT_DETAILS = {
  heading: 'Contact details',
  emailLabel: 'Email',
  phoneLabel: 'Phone',
  addressLabel: 'Address',
  // Shown because the structured data carries it, and Google only trusts markup it can see.
  address: BUSINESS_ADDRESS,
  locationLabel: 'Classes',
  location: LOCATION,
  hoursLabel: 'Class hours',
  responseLabel: 'Response time',
  response: 'Within 3 business days',
};

// Navy band halfway down the page, with the same single CTA label as everywhere else (F2.2).
export const CTA_BANNER = {
  heading: 'Ready to see what your child can achieve?',
  text: "Register your interest and we'll contact you to book an initial assessment. No obligation, just a clear picture of where your child stands today.",
  cta: 'Register Interest',
};

// Sticky bar at the bottom of the screen on phones (F2.6).
export const MOBILE_CTA_BAR = {
  label: 'Register interest',
  cta: 'Register Interest',
};

export const SUBSCRIBE = {
  heading: 'Stay in the loop',
  blurb: 'A weekly update for parents and guardians: news, events, enrolments and study tips.',
  emailLabel: 'Parent or guardian email',
  // Clear consent wording beside the button (Spam Act 2003). Kit's confirmation email
  // (double opt-in) is the record that they asked to subscribe.
  consentNotice:
    "By subscribing, you agree to receive AJ Classes updates by email. We'll email you a link to confirm. Unsubscribe any time.",
  submit: 'Subscribe',
  submitting: 'Subscribing…',
  success: (email: string) =>
    `Almost done! We've sent a confirmation link to ${email}. Please check your inbox, and your spam folder if it's not there.`,
};

// The page Kit sends people to after they click the confirmation link.
// (Set this as the "redirect after confirming" URL in the Kit form settings.)
export const SUBSCRIBED_PAGE = {
  heading: "You're subscribed!",
  text: "Thanks for joining the AJ Classes weekly update. You'll get news, events, enrolment updates and study tips once a week.",
  tip: `So our emails reach your inbox, add ${BUSINESS.email} to your contacts.`,
  backHome: 'Back to the home page',
};

export const SOCIAL_LABELS: Record<SocialPlatform, string> = {
  instagram: 'Instagram',
  facebook: 'Facebook',
  youtube: 'YouTube',
  tiktok: 'TikTok',
  whatsapp: 'WhatsApp',
};

/** The strip of social media icons above the header, on the home page. */
export const SOCIAL_STRIP = { label: 'Follow us' };

export const WHATSAPP_BUTTON = {
  label: 'Chat on WhatsApp',
  ariaLabel: 'Chat with AJ Classes on WhatsApp (opens WhatsApp)',
};

export const FOOTER = {
  followHeading: 'Follow AJ Classes',
  contactHeading: 'Contact',
  address: BUSINESS_ADDRESS,
  location: LOCATION,
  privacyLink: 'Privacy Policy',
  newsLink: 'News', // first in the legal row, only once at least one post exists (ADR-0001)
  faqLink: 'FAQ', // the home page FAQ section, moved here from the header (2026-10-30 tidy)
  copyright: (year: number) => `© ${year} AJ Classes. All rights reserved.`,
  // Short form of the "Information on our website" section in TERMS.
  disclaimer:
    'We work to keep this website accurate, but details such as class times and fees can change. Please check with us before you decide.',
};

type PrivacySection = {
  heading: string;
  text: string;
  link?: { href: string; label: string };
};

export const PRIVACY: {
  heading: string;
  lastUpdated: string;
  intro: string;
  sections: PrivacySection[];
  backHome: string;
} = {
  heading: 'Privacy Policy',
  lastUpdated: 'Last updated: December 2026',
  intro:
    'AJ Classes ("we", "us") respects your privacy. This notice explains what personal information we collect through ajclasses.com.au, our portal, enrolment and classes, how we use it and how we protect it. Whether or not the Privacy Act applies to us as a small business, we aim to follow the Australian Privacy Principles, and we handle health information under Victoria’s Health Records Act 2001. In this policy, “parent” includes a legal guardian.',
  sections: [
    {
      // December 2026 review: a plain-English summary for younger students (the draft Children's
      // Online Privacy Code asks for age-appropriate notices). Draft for Saurabh's approval.
      heading: 'For students: the short version',
      text: 'We keep your name, your classes, your work and your marks so your tutors can teach you and your parents can see how you’re going. Only you, your parents and AJ Classes staff can see them. We never put your photo, a video of you, your full name or your results online unless your parent or guardian signs a form saying yes, and we ask you too: if you say no, we don’t. We never ask you to make a social media account or follow us. If you don’t want something shared, tell us or your parent at any time and we’ll take it down. If anything ever makes you feel unsafe, tell a tutor you trust, your parent or us.',
    },
    {
      heading: 'What we collect',
      text: 'When you register interest, contact us, subscribe, or sign up for a portal account, we collect the details you give us: your name, email address, and, if you choose to give them, your phone number and message. The only sensitive information we collect is the health details parents send us about their child (see Health information) and the Working with Children Check or VIT registration details we ask job applicants for (see Job applications). With written consent, we may also collect photos and videos (see Photos, videos and testimonials). For enrolled families and staff we also keep the details listed under Portal accounts, and a media release records the child’s date of birth, the parent’s mobile number and their relationship to the child.',
    },
    {
      heading: 'Why we collect it',
      text: 'To respond to your enquiry, contact you in the way you prefer, and send you news and enrolment updates if you’re an enrolled parent, ticked the box on our enquiry form, or subscribed. Every newsletter email has an unsubscribe link, and you can unsubscribe at any time.',
    },
    {
      // December 2026 review (Spam Act 2003: service and marketing messages). Parents agree to news by
      // email and SMS in their one Terms box at setup (Saurabh, 3 Dec 2026). Draft for his approval.
      heading: 'Messages we send',
      text: 'Service messages are part of our service: invoices, class changes and cancellations, account emails, and portal notices about work. Marketing messages are news, offers, enrolment openings and programme promotions. We send them to parents who agreed when they set up their account, people who ticked the box on our enquiry form, and newsletter subscribers. Each one says it’s from AJ Classes, every email has a working unsubscribe link and every SMS tells you how to opt out (for example, reply STOP), and we don’t put offers into service messages. An email address on an enquiry or an invoice isn’t agreement to marketing on its own, and a parent’s agreement doesn’t extend to their child.',
    },
    {
      // The news check wording (ADR-0001, Security item 1 finding 6) is for the owner to approve with B1.
      heading: 'Who handles it',
      text: "Enquiry form submissions are delivered to us by email through a form-processing service (Web3Forms). We also keep a copy of each enquiry in our database (Supabase) and in our customer records system (Zoho CRM), so we can follow up; if you enrol, invoices are sent through Zoho Invoice. Newsletter sign-ups are managed by Kit (kit.com), our email newsletter service, which stores your email address and sends our updates. To block spam, our enquiry form uses a hidden check that doesn't collect any extra information. Our website is hosted by Vercel, and we use Vercel Web Analytics, which is cookieless and does not identify you personally. The providers we use to run our service handle your information only for that purpose; the platforms where we publish videos follow their own terms (see Photos, videos and testimonials). We don't sell your information, and we don't let anyone else use it to market to you. When you visit a page, your browser asks our database provider (Supabase, Sydney) whether there is any news to show. Like any web request, this sends your IP address and browser type. Supabase keeps these in short-lived technical logs for security and troubleshooting. We don't save them in our own records or use them to identify you.",
    },
    {
      // December 2026 review (APP 1.4, APP 8). Regions from configs.md: Supabase ap-southeast-2, Zoho
      // .com.au, Resend Tokyo. Draft for Saurabh's approval.
      heading: 'Where your information is stored',
      text: 'Our database, sign-in and portal: Supabase, in Sydney, Australia. Customer records and invoices: Zoho CRM and Zoho Invoice, in Zoho’s Australian data centre. Sign-in and portal emails: Resend, a United States company, sending from Japan. Newsletter: Kit, in the United States. Enquiry form delivery: Web3Forms, outside Australia. Website hosting and visit statistics: Vercel, in the United States and its global network. The check that you’re a person on our sign-in, sign-up and password pages and when you sign in to the app: Cloudflare Turnstile, on its global network. Online classes: Zoom, in the United States. Signed media releases: Google Forms and Google Sheets, in the United States. Health details, job applications and other emails you send us: our business email provider. Messages and videos you send us on WhatsApp: WhatsApp (Meta). Google sign-in: Google, in the United States. Videos and photos we publish: YouTube (Google), Instagram and Facebook (Meta), in the United States; TikTok, in the United States, Singapore and other countries. The AI assistant we use to help edit videos: Anthropic, in the United States (see AI and automated decisions). Support staff of these providers may reach the information from other countries under their own security terms. We choose providers that protect data and limit their access to what they need to run their service.',
    },
    {
      // R3b review F19: family accounts. Wording for the owner to review.
      // Open sign-up (AC-43): the first two sentences are a draft for Saurabh's approval. What
      // Google sends is from GoTrue's provider code (name, email, picture link); "security
      // notices" because Auth emails "Your password was changed" (05-dev-notes, slice 19).
      // The portal-emails sentence (ADR-0004, ADR-0008) and the Resend mention (Security item 3,
      // finding 3) are drafts for the owner to approve with B17. The mock test sentence is
      // approved by Saurabh as written (mock-test-scoring ruling S-2).
      // The uploaded-work sentences (homework uploads, ADR-0003) are approved by Saurabh as written
      // (2 Jan 2027).
      heading: 'Portal accounts',
      text: "Portal accounts are created by invitation from AJ Classes, or by parents and guardians signing up themselves when sign-up is open. When you sign up, we collect your name and email address, when you agreed to our Terms & Conditions and this policy, and whether you signed up with your email or with Google. When parents set up an invited account, we also keep when they agreed to our Terms, including the health and pick-up terms; for students, when they agreed to our student code of conduct. If you sign in with Google, Google gives us your name, your email address and a link to your Google profile picture. Our sign-in provider keeps these in your sign-in record; we use only your name and email address and never show the picture. A signed-up account that isn't linked to a student sees our latest news and can take our mock tests, and gets only account emails, such as confirming your address, password resets and security notices. For each account we keep your name, email address and sign-in times. For tutors and other staff we also keep a phone number, given at account setup or added later on My profile, and kept up to date by them or an admin. We use it to contact them about classes; only they and AJ Classes admins can see it, and it is never published. For students we also keep their classes and timetable, their assignment answers, marks, and tutor feedback and comments. A student's account is only created after a parent or guardian agrees, in the portal or on our enrolment form. Parents linked to a student can see that student's assignments, answers once handed in, marks, progress and tutor comments; they never see other students. Students can upload photos, PDFs or Word documents of their work, and tutors can attach worksheets. Only the student can see a file until they hand it in; after that, their tutors, our admins and their linked parents can too. Photos are shrunk in the browser before upload, which also removes location data; PDFs and Word documents are stored as they are, including any details saved inside them, such as the author's name. Files are stored privately with Supabase (Sydney) and are deleted when the assignment is deleted. If you take a mock test, we keep your answers, including anything you write, your scores and any teacher’s comments until your account is deleted. AJ Classes admins can see your name and scores. AJ Classes tutors and admins read written answers to mark them; your name is not shown on the marking screen. We compare your score with the scores of others who took the same test and show you your rank or percentile. Some mock tests with several parts also have a leaderboard: others who took the same test, and their linked parents, can see each final score, rank and percentile, without names. For these tests, a parent linked to a student can see that student’s scores, rank and percentile, but not their answers. No one is shown another person’s name. Portal data is stored with Supabase (database and sign-in), our sign-in pages use Cloudflare Turnstile to check that you are a person, and Resend (a United States company, sending from Japan) sends our sign-in and portal emails; all of these may process data outside Australia. We never use portal information for marketing. We email you and your child (if they have their own account) when new work is set, the day before online work is due if it hasn't been handed in yet, and when work is marked and returned. These are service emails; you can turn each one off in Account → Notifications.",
    },
    {
      // Mobile app backend B6: only what the app's code does (its pubspec, manifests and sign-in).
      // Draft for Saurabh's approval; publish with the app's first store release.
      heading: 'The AJ Classes app',
      text: 'The AJ Classes app for iPhone and Android uses the same portal account and database as the portal on our website, so what this policy says about portal accounts applies to the app too, including for students under 18. To keep you signed in, the app keeps your sign-in session on your phone. If you turn on unlocking with your face, fingerprint or passcode, your phone does the check: the app is told only whether it passed, and never receives your face, fingerprint or passcode. When you sign in, the app shows the same Cloudflare Turnstile check as our website, which, like any web request, sends your IP address and details about your device to Cloudflare. The app has no advertising and no analytics, and it doesn’t ask for your location or contacts.',
    },
    {
      // Two boxes at setup (Saurabh, 3 Dec 2026, after Aspire Academics' one-box registration): the
      // one box agrees to everything (7 Dec 2026); each of results, video, news and recordings can be
      // opted out of by e-mailing us, leaving alone is set by e-mailing us, media also in Account.
      heading: 'Your choices',
      text: 'When parents set up their account, they tick one box to agree to our Terms & Conditions and this policy. That agreement covers emails and SMS from AJ Classes, including news and offers, recording online classes for students to review, and sharing their child’s name, result and photo, and the parent’s own testimonial video; each item still needs a signed release, and a result needs its own permission (see Photos, videos and testimonials). Parents can opt out of sharing results, videos, news and offers, or class recordings, each separately, at any time by emailing hello@ajclasses.com.au, and we update their account. To unsubscribe from news and offers, they can also use the link in any email or reply STOP to an SMS. To let their child leave the centre on their own after class, parents email us at hello@ajclasses.com.au. Changing a choice stops future use. To take down a photo, video or result that’s already published, also email us at hello@ajclasses.com.au and we’ll follow the steps in Withdrawing media consent. To stop our newsletter, use the unsubscribe link in any newsletter. Emails, SMS and calls about classes, accounts and invoices are part of our service and are covered by our Terms.',
    },
    {
      // December 2026 reviews: consent by age and by item, child's objection, copyright licence,
      // results kept separate, platforms, editing, retention. Draft for Saurabh's approval.
      heading: 'Photos, videos and testimonials',
      text: 'This covers photos, videos and interviews we record, parents’ testimonial videos, and students’ results and achievements, wherever we might use them: our website, YouTube, Instagram, Facebook, TikTok, paid ads or printed brochures. We never publish any of it without a signed media release for that item. The release says what it is and who appears in it, which places and uses it may go to (each chosen separately), how long we may use it, and how we may edit it. A testimonial release doesn’t cover a child’s results: publishing a result needs its own permission. For a student under 18, a parent or guardian signs, and we also ask the student: if the student says no, we don’t publish, even if a parent agreed. A parent who appears in a video signs for themselves. When a student turns 18, we ask them to confirm before we keep using anything. Adults, such as past students and tutors, sign their own release. We ask again before we use an item in a materially different way. Taking part is voluntary and makes no difference to enrolment, classes, marks or fees. To keep students safe, we show a first name and surname initial unless a parent chooses the full name, and we never show a school uniform or crest, a home suburb or a location tag. Please tell us if a court order or a safety concern means a child or parent shouldn’t be identified, and we won’t publish them. We edit only to shorten a video, add captions, background music and our branding, and take out names of other people; we never change what someone meant, and if you ask, we show you the final version before we publish it. Testimonials are genuine and in the person’s own words, and if we ever give anything in return for one, we say so next to it. You keep the copyright in a video or photo you make; your release gives AJ Classes a licence to use and edit it only as the release says, and confirms you’re allowed to give it, including any music or images in it. If we ever use a marketing agency, it works only for us and gets only what it needs. YouTube, Instagram, Facebook and TikTok are run by overseas companies (such as Google and Meta in the United States, and TikTok in Singapore) under their own privacy terms; once something is posted there, we can’t control how those companies or other people use or copy it. If you send us a video by WhatsApp or email, it passes through those services. We review everything we publish at least every 2 years and ask for consent again before we keep using it.',
    },
    {
      // December 2026 review (Child Safe Standard 9, online environments). Draft for Saurabh's approval.
      heading: 'Keeping published content safe',
      text: 'We never publish a student’s home address, phone number, email address, timetable or where they will be at a given time, school reports or test papers, or anything that could embarrass them. We don’t tag students, and we hide or remove public comments that could expose a child to unwanted contact. Staff may not download, keep or reuse student photos, videos or recordings for any purpose of their own. We never use students’ photos, videos or voices for face recognition, voice cloning or to train AI.',
    },
    {
      // Removal times set by Saurabh (3 Dec 2026); the written media consent form says the same.
      // Draft for Saurabh's approval.
      heading: 'Withdrawing media consent',
      text: 'Parents, adults for themselves, and students themselves can ask us to take down any photo, video, testimonial or result at any time by emailing hello@ajclasses.com.au. If it isn’t published yet, we won’t publish it. Within 5 business days we unpublish the item from our website and our social media accounts, stop any paid promotion, and stop using it in new printed material. Within 30 to 45 days, depending on each platform’s own deletion process, we delete it from every platform we posted it on and from our own copies, including the original recording (copies in backups are removed as those backups expire), and we ask any marketing agency or other provider we gave it to to delete theirs. We also ask the platforms to remove copies shared by others that we know of, though we can’t guarantee they will, and copies already downloaded or reshared by others may not be fully removable. We keep a record of the consent and its withdrawal, so we can show what was agreed.',
    },
    {
      // December 2026, from the school consent forms Saurabh shared; part of the Terms box at setup
      // since 3 Dec 2026, with an opt-out in Account. Draft for his approval.
      heading: 'Class recordings',
      text: 'Our online classes run on Zoom. Recording online classes and walkthroughs so students can review them is part of our service, and parents agree to it when they set up their account. A parent can opt out by emailing hello@ajclasses.com.au, and we don’t record a class where any parent of a student taking part has opted out. A recording can include a student’s name, voice and image, and anything they share on screen. We use recordings only so students can review the lesson: we share them only with the students and parents of that class and AJ Classes staff, never publicly. Staff may not download or keep their own copies, and we delete each recording at the end of the term it was made in.',
    },
    {
      // December 2026: medical details stay outside the portal. Expanded after the December review
      // (Health Records Act: purpose, access, disclosure, correction, destruction). Draft for Saurabh's approval.
      heading: 'Health information',
      text: 'The portal doesn’t store health information. We ask parents to tell us in writing, by email or on our enrolment form, about any medical condition, allergy, medication or action plan their child has. Our Terms ask you to tell us, because we can’t plan for a condition we don’t know about. This is sensitive information. We use it only to keep the child safe in class and in an emergency. Only the staff who teach or supervise the child and our admins can see it. We share it with ambulance and other emergency services when needed, and otherwise only with the child’s parents or guardians. You can ask to see or correct it at any time. We keep it while the child is enrolled and securely destroy it within 3 months after they leave, except a record of an incident involving the child, which we keep for as long as the law requires.',
    },
    {
      // December 2026 review (APP 1.7-1.9 from 10 December 2026). Whether the AI provider may train on what
      // we share is to be checked on the AJ Classes Anthropic account before saying anything about it. Draft for Saurabh's approval.
      heading: 'AI and automated decisions',
      text: 'We don’t use AI to mark students’ work, decide placements or make other decisions about students. Multiple-choice questions in mock tests are marked automatically against their answer key, and written answers are marked by our tutors. Scores are for practice and don’t decide enrolment or placement. When we edit a video, captions are made on our own computers, and an AI assistant (Claude, by Anthropic, in the United States) may read the transcript and see still frames to help with the edit.',
    },
    {
      // We're hiring page (06-security findings 7 and 8). Retention set by the owner, 27 Oct 2026.
      heading: 'Job applications',
      text: "If you apply to work with us, you email us at hello@ajclasses.com.au; this website doesn't collect applications through a form. We use what you send us, such as your name, contact details, CV, experience and your Working with Children Check or VIT registration details, only to consider your application and to confirm your check or registration with the body that issued it. Applications stay in our email inbox; we don't add them to our customer records or use them for marketing. If you aren't offered a role, we delete your application 12 months after we receive it. You can ask us to delete it sooner at any time by emailing hello@ajclasses.com.au.",
    },
    {
      // December 2026 review: a retention schedule by record type. Periods are proposals for Saurabh;
      // the 5 years for financial records follows the ATO.
      heading: 'How long we keep it',
      text: 'Different records are kept for different times. Enquiries that don’t lead to enrolment: 2 years after we last hear from you. Newsletter details: until you unsubscribe. Students’ portal records (classes, work, marks and feedback): while the student is enrolled, then deleted within 12 months after they leave, or sooner if a parent asks. Mock test answers (including written answers), scores and teacher’s comments: until the account is closed. Health information: as described in Health information. Class recordings: until the end of the term they were made in. Published photos, videos and results, and the original recordings behind them: while consent lasts, reviewed every 2 years; unused recordings are deleted within 12 months. Records of consents and withdrawals: for 7 years after the item stops being used. Invoices and other financial records: 5 years, as tax law requires. Job applications from people we don’t hire: 12 months, as described above. We check for and delete old records at least every 3 months.',
    },
    {
      // December 2026 review: account closure. Draft for Saurabh's approval; needs an admin process.
      heading: 'Closing an account and deleting information',
      text: 'Parents can ask us to close their own account or their child’s student account, and adults can ask for their own, by emailing hello@ajclasses.com.au. We do it within 30 days: we delete the portal account and, for a student, their work, marks, feedback and mock tests, and the matching records in our customer records system. A parent’s account stays open unless they ask us to close it too. We keep invoices for 5 years, as tax law requires, and the record of any media consent. Our log of changes to portal accounts is kept too, and its entries can still include an invited person’s email address and a child’s name. Other records are kept as described in How long we keep it. Copies in our providers’ backups are removed as those backups expire.',
      link: { href: ROUTES.deleteAccount, label: 'How to ask us to delete your account' },
    },
    {
      heading: 'Children',
      text: 'Most of our students are under 18. A parent or guardian enrols a child and makes the choices in this policy on the child’s behalf, and a child’s portal account is only set up with a parent’s or guardian’s permission. We ask parents or guardians to make enquiries for children where possible. For photos, videos and results we also ask the student (see Photos, videos and testimonials). Students can also ask us about their own information or raise a concern themselves, and we listen to them. Adult students give their own consent. Consent a parent gave for publicity doesn’t carry on automatically once a student turns 18: we ask the student. We never send marketing to students, and we never ask them to create social media accounts, follow our pages or engage with our posts.',
    },
    {
      heading: 'Access and correction',
      text: 'You can ask to see, correct or delete the information we hold about you by emailing hello@ajclasses.com.au. We’ll reply within 30 days.',
    },
    {
      // December 2026 review: a named privacy contact, response times and a breach statement.
      // Drafts for Saurabh's approval.
      heading: 'Keeping information secure',
      text: 'We keep personal information secure. Only people who need information for their work can see it: staff and tutors have their own accounts, admins use two-step sign-in, and access ends when someone leaves. Staff, tutors and contractors must keep student information confidential. If we suspect a data breach, we act straight away to contain it, for example by locking accounts and changing keys, and we work out within 30 days what was affected and how serious it is. If it’s likely to cause serious harm, we tell the people affected as soon as we can, explain what happened and what they can do, and notify the Office of the Australian Information Commissioner where the law requires. We keep a record of every breach and what we did about it.',
    },
    {
      heading: 'Complaints',
      text: 'Our privacy contact is the AJ Classes Privacy Officer, at hello@ajclasses.com.au. Parents can complain on behalf of their child, and students can complain themselves. We acknowledge a complaint within 5 business days, look into it, and give you a written response within 30 days. If you’re not satisfied, you can contact the Office of the Australian Information Commissioner (oaic.gov.au) about privacy, or, for health information, the Health Complaints Commissioner Victoria (hcc.vic.gov.au).',
    },
  ],
  backHome: '← Back to home',
};

// DRAFT for Saurabh's approval before release (AC-50, A14). Covers enrolment and every portal
// account. Kept consistent with PRIVACY above; claims nothing that isn't built. What a mock test
// keeps is in PRIVACY (Portal accounts; ruling S-2).
export const TERMS = {
  heading: 'Terms & Conditions',
  lastUpdated: 'Last updated: December 2026',
  intro:
    'These terms cover enrolment with AJ Classes and every AJ Classes portal account: staff, students, parents and guardians, and people who sign up on our website. By enrolling, or by creating or using an account, you agree to them. If you’re under 18, your parent accepts these terms for you, and you agree to follow Using the portal and the Student code of conduct. “Parent” includes a legal guardian.',
  sections: [
    {
      heading: 'Who we are',
      text: `AJ Classes is a tutoring business in Melbourne. You can contact us at ${BUSINESS.email}.`,
    },
    {
      // Saurabh, 3 Dec 2026: one required box at setup covers the Terms, payments and the Privacy
      // Policy, like Aspire Academics' registration.
      heading: 'Accepting these terms',
      text: 'You accept these terms, including Fees and payment and Refunds, and our Privacy Policy when you enrol, when you create or use an account, or when you tick the box to agree when you set up your account. Parents accept them for their children under 18.',
    },
    {
      heading: 'Who can have an account',
      text: "Staff, students and parents get their accounts by invitation from AJ Classes. A student's account is only created after a parent or guardian agrees. Parents and guardians can also sign up on our website when sign-up is open. Students can't sign up themselves.",
    },
    {
      heading: 'What a signed-up account is for',
      text: "An account you create yourself shows our latest news and our mock tests, and your child may use it with you to take a mock test. It doesn't give access to classes, students or anyone else's information. If you enrol with us, we can link your account to your child, and you then see what a parent sees.",
    },
    {
      heading: 'Keeping your account safe',
      text: 'Use your own email address and keep your password to yourself. Don’t share your account with anyone else; your child may use it only with you, to take a mock test. Tell us straight away if you think someone else has used it.',
    },
    {
      heading: 'Using the portal',
      text: "Don't use the portal to break the law, to harass anyone, to try to see information that isn't yours, to upload anything harmful, or to get around its security.",
    },
    {
      // December 2026 sections (health, supervision, conduct), from the school consent forms
      // Saurabh shared; parents accept them with their Terms box at setup, and students tick the code of
      // conduct. Drafts for his approval.
      heading: 'Health and emergencies',
      text: `Parents must tell us in writing, by email to ${BUSINESS.email} or on our enrolment form, about any medical condition, allergy or medication their child has (for example asthma, anaphylaxis, epilepsy or diabetes), give us any action plan from their doctor, and keep their contact details up to date. In an emergency, our staff may give first aid and call an ambulance, and we’ll contact a parent as soon as we can. Any costs, including ambulance costs, are the parent’s. We don’t provide accident insurance or ambulance cover.`,
    },
    {
      heading: 'Supervision, drop-off and pick-up',
      text: 'We supervise students during their class times at our centres. Parents are responsible for getting their child to class and collecting them on time. A child leaves on their own only if a parent has agreed to it by emailing hello@ajclasses.com.au; otherwise a staff member stays with them until they’re collected.',
    },
    {
      heading: 'Student code of conduct',
      text: 'Students agree to be respectful to tutors and other students, not to record, screenshot or share classes, tests, answers or other students’ work, and to do their own work in tests. If a student breaks these rules, we’ll talk to their parent, and we may deactivate the student’s account.',
    },
    {
      // December 2026 child safety review: the public commitment the Victorian Child Safe
      // Standards expect (Standards 1-3, 5-7, 9). Draft for Saurabh's approval.
      heading: 'Child safety',
      text: `AJ Classes is committed to the safety and wellbeing of every child and has zero tolerance for child abuse. We welcome and respect every child, including Aboriginal and Torres Strait Islander children, children from every culture and background, and children with disability. Everyone who teaches or supervises students holds a current Working with Children Check or Victorian teacher registration. Staff don’t contact students privately on social media or personal messaging. If you or your child are worried about a child’s safety, tell any staff member or email us at ${BUSINESS.email}: we treat every concern seriously and confidentially, act to keep the child safe, and report to Victoria Police or Child Protection when required. Students can tell a tutor they trust, a parent or us at any time. If a child is in immediate danger, call 000.`,
    },
    {
      // December 2026 review (Victorian Child Safe Standards: image and filming rules). Draft for
      // Saurabh's approval.
      heading: 'Photos, filming and recording',
      text: 'There is no private filming of students: no one may photograph, film or record a student in private or without consent. At our centres and in online classes, only AJ Classes staff photograph, film or record students, only for AJ Classes purposes, openly and with the consent described in our Privacy Policy. Parents, visitors and students must not photograph, film or record other students.',
    },
    {
      // December 2026 (Saurabh): term fees in full and in advance, no refunds once paid. The
      // Australian Consumer Law guarantees can't be excluded, so the refund section keeps them.
      heading: 'Fees and payment',
      text: 'Fees for each term must be paid in full and in advance, by the due date on your invoice and before the term begins (or before the first class, if your child joins during the term). Fees are in Australian dollars. Before you pay, please make sure the class, its level, timetable and location suit your child. We’re happy to answer any questions or talk through your child’s needs before you enrol.',
    },
    {
      heading: 'Refunds',
      text: 'Once paid, term fees are non-refundable. This includes when a student misses classes, stops attending or withdraws during the term, or when you change your mind. Nothing in these terms excludes, restricts or changes any right or remedy you have under the Australian Consumer Law that can’t lawfully be excluded, for example if we don’t provide a service you have paid for.',
    },
    {
      // 17 Dec 2026 (Saurabh): the first official mock test has three components and costs $5, and
      // Writing is not part of it. Draft wording for his approval, not legal advice.
      heading: 'Mock tests',
      text: 'A mock test is a practice exercise. It does not predict, and does not replace, the result of any school entrance or selective entry exam, and we do not guarantee any outcome. Each component of a mock test has its own questions and time limit. You may start the components in any order, one at a time, while the mock test is open. Each component can be started once, and its time keeps running if you leave the page or close your browser. A component that is not completed before the mock test closes, including one you did not start, scores zero. Your score, rank and percentile are worked out from the components of that mock test only.',
    },
    {
      heading: 'First official mock test',
      text: `The first official AJ Classes mock test has three components: Mathematics, Quantitative Reasoning, and Reading and Verbal Reasoning. It has no Writing component. Writing is not taken online and is not part of this mock test, so it is not marked and does not count towards your score, rank or percentile. Your final score is calculated from the three components above only. The fee to attempt this mock test is $5. AJ Classes emails the parents of enrolled students one free code. For more codes, contact us at ${BUSINESS.email} or pay the $5 fee by PayID; a code unlocks the mock test for one account. By paying the fee, redeeming a code or starting the mock test, you confirm that you have read this section and understand what the mock test does and does not include. Nothing in this section limits your rights under the Australian Consumer Law.`,
    },
    {
      heading: 'Emails and SMS',
      text: 'We send account emails, such as confirming your address and resetting your password. Enrolling includes emails, SMS and calls from AJ Classes about classes, your account and invoices, which are part of our service, and news and offers by email and SMS. You can unsubscribe from news and offers at any time, using the link in an email, or by replying STOP to an SMS.',
    },
    {
      heading: 'Closing accounts',
      text: `We may deactivate an account that breaks these terms, that is no longer needed, or to protect students and families. You can ask us to close your account at any time by emailing ${BUSINESS.email}.`,
    },
    {
      heading: 'Your information',
      text: '',
      privacyLink: {
        before: 'Our ',
        label: 'Privacy Policy',
        after: ' explains what we collect and how we use it.',
      },
    },
    {
      // Moved from PRIVACY (December 2026 review): it's about the website, not privacy. Consumer law
      // limits what can be excluded; the footer has the short form.
      heading: 'Information on our website',
      text: 'Every effort has been made to verify the information on this website, including our results, programmes, class times and fees. However, details can change and mistakes can happen, and AJ Classes is not liable for any action taken based on this information, to the extent permitted by law. Please contact us to confirm details before making decisions, and let us know if you spot something that is wrong.',
    },
    {
      heading: 'The portal itself',
      text: 'We try to keep the portal available and accurate, but it may sometimes be unavailable or change. Nothing in these terms limits your rights under the Australian Consumer Law.',
    },
    {
      heading: 'Changes to these terms',
      text: 'We may update these terms. If a change affects fees, refunds or how we look after your child, we’ll email enrolled families before it takes effect. The date at the top shows when they last changed.',
    },
  ] as {
    heading: string;
    text: string;
    privacyLink?: { before: string; label: string; after: string };
  }[],
  errorBoundary: {
    heading: 'Something went wrong',
    text: "This page couldn't be shown. Please try again later.",
    backHome: 'Back to the home page',
  },
  backHome: '← Back to home',
};

// Flyer-style slides beside the hero headline. Each one links to the contact form.
// `art` picks the illustration; `tone` picks the colour scheme (see HeroSlideshow.module.css).
export const HERO_SLIDES = {
  label: 'AJ Classes highlights',
  previous: 'Previous slide',
  next: 'Next slide',
  pause: 'Pause slideshow',
  play: 'Play slideshow',
  previousIcon: '←',
  nextIcon: '→',
  pauseIcon: '❚❚',
  playIcon: '▶',
  goToSlide: (slideNumber: number) => `Go to slide ${slideNumber}`,
  slideOf: (slideNumber: number, total: number) => `Slide ${slideNumber} of ${total}`,
  slides: [
    {
      eyebrow: 'Our 2026 results',
      title: '10 selective high school offers',
      points: [
        '5 John Monash Science School offers',
        '3 private school scholarships',
        '20+ years of teaching experience',
      ],
      cta: 'Join the 2027 batch →',
      art: 'chart',
      tone: 'navy',
    },
    {
      eyebrow: 'Selective Entry 2027',
      title: "Ready for next year's selective entry exam?",
      points: [
        'Reading, writing, maths and reasoning',
        'Timed practice under exam conditions',
        'Mock interviews with written feedback',
      ],
      cta: 'Register interest →',
      art: 'books',
      tone: 'blue',
    },
    {
      eyebrow: 'Strong foundations',
      title: 'Start early, stay ahead',
      points: [
        'NAPLAN preparation from Year 2',
        'Maths, Science and English tutoring',
        'Small groups, twice a week',
      ],
      cta: 'Book an assessment →',
      art: 'openBook',
      tone: 'gold',
    },
    {
      eyebrow: 'New for 2027',
      title: 'UCAT and GAMSAT preparation',
      points: [
        'Enrolments are open now',
        'Classes start in January 2027',
        'Register now to secure a place',
      ],
      cta: 'Register interest →',
      art: 'target',
      tone: 'blue',
    },
  ],
} as const;

export type HeroSlide = (typeof HERO_SLIDES.slides)[number];

// /delete-account (mobile app backend B3): the web page Google Play requires. Every promise here is
// already in PRIVACY ("Closing an account and deleting information", "How long we keep it").
export const ACCOUNT_DELETION = {
  heading: 'Delete your AJ Classes account',
  intro:
    'This page is about the account you use to sign in to the AJ Classes portal and the AJ Classes app.',
  sections: [
    {
      heading: 'How to ask',
      text: 'Email us at the address below from the email address on your account, and ask us to delete the account. Parents can ask for their own account or their child’s student account, and adults can ask for their own.',
    },
    {
      heading: 'What we delete, and when',
      text: 'We do it within 30 days: we delete the portal account and, for a student, their work, marks, feedback and mock tests, and the matching records in our customer records system. Mock test answers and scores are deleted with any account. A parent’s account stays open unless they ask us to close it too.',
    },
    {
      heading: 'What we keep',
      text: 'We keep invoices for 5 years, as tax law requires, and the record of any media consent, for 7 years after the item stops being used. Our log of changes to portal accounts is kept too, and its entries can still include an invited person’s email address and a child’s name. Copies in our providers’ backups are removed as those backups expire.',
    },
  ],
  emailSubject: 'Delete my AJ Classes account',
  privacyLink: 'Read our Privacy Policy',
  backHome: '← Back to home',
  errorBoundary: {
    heading: 'Something went wrong',
    text: 'We couldn’t show this page. Email hello@ajclasses.com.au to ask us to delete your account.',
    backHome: 'Back to home',
  },
};
