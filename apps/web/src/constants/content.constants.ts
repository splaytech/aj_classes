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
      text: 'Two 1-hour classes a week in small groups (up to 10 students in person), so every student is seen, heard and challenged.',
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
      text: 'Qualified teachers with more than 20 years of combined teaching experience, each holding a Working With Children Check.',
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
  badge: 'Working With Children Check held',
  // The badge links to the Victorian Government's WWC Check page (checked 22 Oct 2026).
  badgeUrl: 'https://www.vic.gov.au/working-with-children-check',
  badgeLinkLabel:
    'Working With Children Check held: about the check on vic.gov.au (opens in a new tab)',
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
        'In-person groups have up to 10 students, so everyone gets attention; online group sizes vary. Classes are live and teacher-led, and run for 1 hour, twice a week.',
    },
    {
      question: 'How do I enrol?',
      answer:
        "Register your interest using the form on this page. We'll get back to you within 3 business days to book an initial assessment, explain fees, and share term dates and the timetable. Our 2027 batch starts on 12 October 2026. Joining mid-term is considered case by case.",
    },
    {
      question: 'How much are the fees?',
      answer:
        "We'll explain fees on our first call. We believe every child should learn, so please ask us about fee support.",
    },
    {
      question: 'Are your teachers checked and qualified?',
      answer:
        'Yes. All our teachers are qualified, with more than 20 years of combined teaching experience, and each holds a current Working With Children Check.',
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
  privacyNoticeBefore: 'By submitting, you agree to our',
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
  whatsapp: 'WhatsApp',
};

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
  // Short form of the "Accuracy of information" section in PRIVACY.
  disclaimer:
    'Every effort has been made to verify the information on this website. However, AJ Classes is not liable for any action taken based on it, to the extent permitted by law.',
};

export const PRIVACY = {
  heading: 'Privacy Policy',
  lastUpdated: 'Last updated: December 2026',
  intro:
    'AJ Classes ("we", "us") respects your privacy. This notice explains what personal information we collect through ajclasses.com.au, our portal, enrolment and classes, and how we use it. Whether or not the Privacy Act’s small business exemption applies to us, we follow the Australian Privacy Principles, and we handle health information in line with Victoria’s Health Records Act 2001.',
  sections: [
    {
      // December 2026 review: a plain-English summary for younger students (the draft Children's
      // Online Privacy Code asks for age-appropriate notices). Draft for Saurabh's approval.
      heading: 'For students: the short version',
      text: 'We keep your name, your classes, your work and your marks so your tutors can teach you and your parents can see how you’re going. Only you, your parents and AJ Classes staff can see them. We never put your photo, a video of you, your full name or your results online unless your parent or guardian signs a form saying yes, and we ask you too. If you don’t want something shared, tell us or your parent at any time and we’ll take it down. If anything ever makes you feel unsafe, tell a tutor you trust, your parent or us.',
    },
    {
      heading: 'What we collect',
      text: "When you register interest, contact us, subscribe, or sign up for a portal account, we collect the details you give us: your name, email address, and, if you choose to give them, your phone number and message. We don't ask for sensitive information, except health details parents send us about their child (see Health information) and the Working with Children Check or VIT registration details we ask job applicants for (see Job applications).",
    },
    {
      heading: 'Why we collect it',
      text: 'To respond to your enquiry, contact you in the way you prefer, and, if you ticked the box or subscribed, send you news and enrolment updates. Every newsletter email has an unsubscribe link, and you can unsubscribe at any time.',
    },
    {
      // The news check wording (ADR-0001, Security item 1 finding 6) is for the owner to approve with B1.
      heading: 'Who handles it',
      text: "Enquiry form submissions are delivered to us by email through a form-processing service (Web3Forms). We also keep a copy of each enquiry in our database (Supabase) and in our customer records system (Zoho CRM), so we can follow up; if you enrol, invoices are sent through Zoho Invoice. Newsletter sign-ups are managed by Kit (kit.com), our email newsletter service, which stores your email address and sends our updates. Both may process data outside Australia (including the United States). To block spam, our enquiry form uses a hidden check that doesn't collect any extra information. Our website is hosted by Vercel, and we use Vercel Web Analytics, which is cookieless and does not identify you personally. We don't sell or share your information with anyone for marketing. When you visit a page, your browser asks our database provider (Supabase, Sydney) whether there is any news to show. Like any web request, this sends your IP address and browser type. Supabase keeps these in short-lived technical logs for security and troubleshooting. We don't save them in our own records or use them to identify you.",
    },
    {
      // Owner request (Oct 2026). Wording for the owner to review; consumer law limits what can be excluded.
      heading: 'Accuracy of information',
      text: 'Every effort has been made to verify the information on this website, including our results, programmes, class times and fees. However, details can change and mistakes can happen, and AJ Classes is not liable for any action taken based on this information, to the extent permitted by law. Please contact us to confirm details before making decisions, and let us know if you spot something that is wrong.',
    },
    {
      // R3b review F19: family accounts. Wording for the owner to review.
      // Open sign-up (AC-43): the first two sentences are a draft for Saurabh's approval. What
      // Google sends is from GoTrue's provider code (name, e-mail, picture link); "security
      // notices" because Auth e-mails "Your password was changed" (05-dev-notes, slice 19).
      // The portal-emails sentence (ADR-0004, ADR-0008) and the Resend mention (Security item 3,
      // finding 3) are drafts for the owner to approve with B17. The mock test sentence is
      // approved by Saurabh as written (mock-test-scoring ruling S-2).
      heading: 'Portal accounts',
      text: "Portal accounts are created by invitation from AJ Classes, or by parents and guardians signing up themselves when sign-up is open. When you sign up, we collect your name and e-mail address, when you agreed to our Terms & Conditions and this policy, and whether you signed up with your e-mail or with Google. When parents set up an invited account, we also keep when they agreed to our health and pick-up terms; for students, when they agreed to our student code of conduct. If you sign in with Google, Google gives us your name, your e-mail address and a link to your Google profile picture; we use only your name and e-mail address. A signed-up account that isn't linked to a student sees only our latest news, and gets only account e-mails, such as confirming your address, password resets and security notices. For each account we keep your name, email address and sign-in times. For tutors and other staff we also keep a phone number, given at account setup or added later on My profile, and kept up to date by them or an admin. We use it to contact them about classes; only they and AJ Classes admins can see it, and it is never published. For students we also keep their classes and timetable, their assignment answers, marks, and tutor feedback and comments. A student's account is only created after a parent or guardian agrees, in the portal or on our enrolment form. Parents linked to a student can see that student's assignments, answers once handed in, marks, progress and tutor comments; they never see other students. If you take a mock test, we keep your answers and score until your account is deleted, and AJ Classes admins can see your name and score. Portal data is stored with Supabase (database and sign-in), our sign-in pages use Cloudflare Turnstile to check that you are a person, and Resend (United States) sends our sign-in and portal emails; all of these may process data outside Australia. We never use portal information for marketing. We email you and your child (if they have their own account) when new work is set, the day before online work is due if it hasn't been handed in yet, and when work is marked and returned. These are service emails; you can turn each one off in Account → Notifications.",
    },
    {
      // invite-onboarding.md, "Consents". Wording for the owner to review. The recording and
      // leaving-alone permissions are drafts for Saurabh's approval (December 2026).
      heading: 'Optional permissions',
      text: 'Parents linked to a student can choose, when they set up their account or later in Account → Your choices, separately and only if they want to: to receive news, offers and enrolment updates by email and SMS; to let us share their child’s name and selective school or scholarship result on our website and social media; to let us publish a testimonial video they provide (each one also needs a signed release, see Photos, videos and testimonials); to let us record online classes and walkthroughs their child takes part in, for students to review; and to let their child leave the centre on their own after class. None of these is needed to use the portal. Parents can change or withdraw any of them at any time in Account → Your choices, or by emailing hello@ajclasses.com.au; withdrawing stops future use, and for photos, videos and results we follow the removal steps in Photos, videos and testimonials. Emails, SMS and calls about classes, accounts and invoices are part of our service and are covered by our Terms.',
    },
    {
      // December 2026 review of the testimonial wording (consent by age, a signed release per
      // item, identifiability, platforms, editing, retention, takedown). Removal times set by Saurabh
      // (3 Dec 2026): unpublish within 5 business days, delete within 30 to 45 days depending on the platform; the written media
      // consent form says the same. Draft for Saurabh's approval.
      heading: 'Photos, videos and testimonials',
      text: 'We never publish a student’s photo, video, name or result without written consent. The portal choices above tell us what a parent is open to; before we publish anything, we also ask for a signed media release for that photo or video. The release says what is recorded and who appears in it, where it will be used (our website, YouTube, Instagram, Facebook, paid ads or printed brochures), for how long, and how we may edit it. For a student under 18, a parent or guardian signs, and we also ask the student, who must be happy to take part. When a student turns 18, we ask them to confirm before we keep using it. Adults, such as parents, past students and tutors, sign their own release. Taking part is voluntary and makes no difference to enrolment, classes or fees. To keep students safe, we show a first name and surname initial unless a parent chooses the full name, and we never show a school uniform or crest, a home suburb or a location tag. Please tell us if a court order or a safety concern means a child or parent shouldn’t be identified, and we won’t publish them. We edit only to shorten a video, add captions and our branding, and take out names of other people; we never change what someone meant. Captions are made on our own computers. Testimonials are genuine and in the person’s own words, and if we ever give anything in return for one, we say so next to it. YouTube, Instagram and Facebook are run by overseas companies (Google and Meta, in the United States) under their own privacy terms; once something is posted there, we can’t control how those companies or other people use or copy it. If you send us a video by WhatsApp or email, it passes through those services. We review everything we publish at least every 2 years and ask for consent again before we keep using it. To withdraw consent, email hello@ajclasses.com.au: within 5 business days we unpublish the item from our website and our social media accounts and stop any paid promotion, and within 30 to 45 days, depending on each platform’s own deletion process, we delete it from every platform we posted it on. We also ask the platforms to remove copies shared by others that we know of, though we can’t guarantee they will.',
    },
    {
      // December 2026, from the school consent forms Saurabh shared. Draft for his approval.
      heading: 'Class recordings',
      text: 'We record an online class or walkthrough only if every parent of the students taking part has agreed in the portal. A recording can include a student’s name, voice and image, and anything they share on screen. We use recordings only so students can review the lesson: we share them only with the students and parents of that class and AJ Classes staff, never publicly, and delete them once they’re no longer needed for review.',
    },
    {
      // December 2026: the health box on the setup form. Medical details stay outside the portal.
      // Draft for Saurabh's approval.
      heading: 'Health information',
      text: 'The portal doesn’t store health information. Parents tell us about a child’s medical conditions, allergies, medication and action plans in writing, by email or on our enrolment form. This is sensitive information: we use it only to keep the child safe in class and in an emergency, share it only with the staff who teach or supervise them and with emergency services when needed, and keep it only while the child is enrolled.',
    },
    {
      // We're hiring page (06-security findings 7 and 8). Retention set by the owner, 27 Oct 2026.
      heading: 'Job applications',
      text: "If you apply to work with us, you email us at hello@ajclasses.com.au; this website doesn't collect applications through a form. We use what you send us, such as your name, contact details, CV, experience and your Working with Children Check or VIT registration details, only to consider your application and to confirm your check or registration with the body that issued it. Applications stay in our email inbox; we don't add them to our customer records or use them for marketing. If you aren't offered a role, we delete your application 12 months after we receive it. You can ask us to delete it sooner at any time by emailing hello@ajclasses.com.au.",
    },
    {
      heading: 'How long we keep it',
      text: "Only as long as we need it to respond to you and provide our services, then we delete it. Applications from people we don't hire are kept for up to 12 months, as described above. Published photos, videos and results are reviewed at least every 2 years, and class recordings are deleted once they're no longer needed for review.",
    },
    {
      heading: 'Children',
      text: "Most of our students are under 18. A parent or guardian enrols a child and makes the choices in this policy on the child's behalf, and a child's portal account is only set up with a parent's or guardian's permission. We ask parents or guardians to make enquiries for children where possible. For photos, videos and results we also ask the student (see Photos, videos and testimonials). Adult students give their own consent. Consent a parent gave for publicity doesn't carry on automatically once a student turns 18: we ask the student.",
    },
    {
      heading: 'Access and correction',
      text: 'You can ask to see, correct or delete the information we hold about you by emailing hello@ajclasses.com.au. We’ll reply within 30 days.',
    },
    {
      // December 2026 review: a named privacy contact, response times and a breach statement.
      // Drafts for Saurabh's approval.
      heading: 'Data breaches',
      text: "We keep personal information secure: only people who need it can see it, admins use two-step sign-in, and our providers protect data in transit. If a data breach is likely to cause serious harm to anyone, we'll tell the people affected as soon as we can, explain what happened and what they can do, and notify the Office of the Australian Information Commissioner where the law requires.",
    },
    {
      heading: 'Complaints',
      text: "Our privacy contact is the AJ Classes Privacy Officer, at hello@ajclasses.com.au. If you have a privacy concern, email us first: we'll acknowledge it within 5 business days and aim to resolve it within 30 days. If you're not satisfied with our response, you can contact the Office of the Australian Information Commissioner (oaic.gov.au).",
    },
  ],
  backHome: '← Back to home',
};

// DRAFT for Saurabh's approval before release (AC-50, A14). Covers every portal account.
// Kept consistent with PRIVACY above; claims nothing that isn't built. Mock tests are covered
// in PRIVACY (Portal accounts: answers, score and admin access; ruling S-2), not here.
export const TERMS = {
  heading: 'Terms & Conditions',
  lastUpdated: 'Last updated: December 2026',
  intro:
    'These terms cover enrolment with AJ Classes and every AJ Classes portal account: staff, students, parents and guardians, and people who sign up on our website. By enrolling, or by creating or using an account, you agree to them.',
  sections: [
    {
      heading: 'Who we are',
      text: `AJ Classes is a tutoring business in Melbourne. You can contact us at ${BUSINESS.email}.`,
    },
    {
      heading: 'Who can have an account',
      text: "Staff, students and parents get their accounts by invitation from AJ Classes. A student's account is only created after a parent or guardian agrees. Parents and guardians can also sign up on our website when sign-up is open. Students can't sign up themselves.",
    },
    {
      heading: 'What a signed-up account is for',
      text: "An account you create yourself shows our latest news. It doesn't give access to classes, students or anyone else's information. If you enrol with us, we can link your account to your child, and you then see what a parent sees.",
    },
    {
      heading: 'Keeping your account safe',
      text: 'Use your own e-mail address and keep your password to yourself. Don’t share your account with anyone, including your child. Tell us straight away if you think someone else has used it.',
    },
    {
      heading: 'Using the portal',
      text: "Don't use the portal to break the law, to harass anyone, to try to see information that isn't yours, to upload anything harmful, or to get around its security.",
    },
    {
      // December 2026 sections (health, supervision, conduct), from the school consent forms
      // Saurabh shared; parents and students tick matching boxes at setup. Drafts for his approval.
      heading: 'Health and emergencies',
      text: `Parents must tell us in writing, by e-mail to ${BUSINESS.email} or on our enrolment form, about any medical condition, allergy or medication their child has (for example asthma, anaphylaxis, epilepsy or diabetes), give us any action plan from their doctor, and keep their contact details up to date. In an emergency, our staff may give first aid and call an ambulance, and we’ll contact a parent as soon as we can. Any costs, including ambulance costs, are the parent’s. We don’t provide accident insurance or ambulance cover.`,
    },
    {
      heading: 'Supervision, drop-off and pick-up',
      text: 'We supervise students only during their class times at our centre. Parents are responsible for getting their child to class and collecting them on time. A child leaves the centre on their own only if a parent has agreed to it in the portal (Account → Your choices); otherwise they wait to be collected.',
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
      text: 'There is no private filming of students. No one photographs, films or records a student in private or without consent. Only AJ Classes staff photograph, film or record students, only for AJ Classes purposes, with the consent described in our Privacy Policy, and always openly. Parents, visitors and students must not photograph, film or record other students at our centre or in online classes.',
    },
    {
      // December 2026 (Saurabh): term fees in full and in advance, no refunds once paid. The
      // Australian Consumer Law guarantees can't be excluded, so the refund section keeps them.
      heading: 'Fees and payment',
      text: 'Fees for each term must be paid in full and in advance, by the due date on your invoice and before the term begins. Fees are in Australian dollars. Before you pay, please make sure the class, its level, timetable and location suit your child. We’re happy to answer any questions or talk through your child’s needs before you enrol.',
    },
    {
      heading: 'Refunds',
      text: 'Once paid, term fees are non-refundable. This includes when a student misses classes, stops attending or withdraws during the term, or when you change your mind. Nothing in these terms excludes, restricts or changes any right or remedy you have under the Australian Consumer Law that can’t lawfully be excluded, for example if we don’t provide a service you have paid for.',
    },
    {
      heading: 'E-mails from us',
      text: 'We send account e-mails, such as confirming your address and resetting your password. Families who enrol also get e-mails, SMS and calls about classes, their account and invoices, which are part of our service. We only send news and offers if you agree to them separately.',
    },
    {
      heading: 'Closing accounts',
      text: `We may deactivate an account that breaks these terms, that is no longer needed, or to protect students and families. You can ask us to close your account at any time by e-mailing ${BUSINESS.email}.`,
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
      heading: 'The portal itself',
      text: 'We try to keep the portal available and accurate, but it may sometimes be unavailable or change. Nothing in these terms limits your rights under the Australian Consumer Law.',
    },
    {
      heading: 'Changes to these terms',
      text: 'We may update these terms. The date at the top shows when they last changed.',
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
