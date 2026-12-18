// Videos from the AJ Classes YouTube channel (youtube.com/@ajclassesau), newest first, as listed
// on 16 Dec 2026. All are vertical Shorts. Add a new one at the top, with its thumbnail file.
// Saurabh confirmed on 16 Dec 2026 that the parents shown agreed to appear on the website.

export type Video = { id: string; title: string; topic: string; group: 'parents' | 'tutors' };

export const VIDEO_LIST: readonly Video[] = [
  {
    id: '2_5bpmep6LQ',
    title: '“They feel like a support system”',
    topic: 'Confidence and study habits',
    group: 'parents',
  },
  {
    id: 'ebcv9P548CA',
    title: '“A lot of effort went into helping her”',
    topic: 'John Monash Science School offer',
    group: 'parents',
  },
  {
    id: 'OABAoZcR55E',
    title: '“She is growing day by day”',
    topic: 'Concentration and study habits',
    group: 'parents',
  },
  {
    id: 'FBPX0acc0Pw',
    title: '“Our daughter has been selected”',
    topic: 'Selective entry school',
    group: 'parents',
  },
  {
    id: 'Zs4bYv3HzGg',
    title: '“We have seen a lot of improvement”',
    topic: 'Maths, English and science',
    group: 'parents',
  },
  {
    id: 'GeBoEbkfp7g',
    title: '“A very positive experience”',
    topic: 'Confidence and commitment',
    group: 'parents',
  },
  {
    id: 'EdLeYfBIeTc',
    title: '“It gives us great joy”',
    topic: 'Selective school admission',
    group: 'parents',
  },
  {
    id: 'QwjA7KEnPfg',
    title: '“We are very thankful”',
    topic: 'John Monash Science School offer',
    group: 'parents',
  },
  {
    id: '4bVFs2jShUc',
    title: '“She went into the exam feeling ready and calm”',
    topic: 'Parent story',
    group: 'parents',
  },
  {
    id: 'HtkRI8FoHF8',
    title: '“Very experienced and supportive”',
    topic: 'VCE Chemistry',
    group: 'parents',
  },
  {
    id: 'uHzszVjwz68',
    title: '“Excellent support and guidance”',
    topic: 'Maths, English and science',
    group: 'parents',
  },
  {
    id: 'Kdfs-BkxEic',
    title: '“My daughter has recently cleared” the selective exam',
    topic: 'Parent story',
    group: 'parents',
  },
  {
    id: 'B7HKIZwktVE',
    title: '“A very proud moment for us”',
    topic: 'Selective entry offer',
    group: 'parents',
  },
  {
    id: '2IxnlP9FvYE',
    title: '“Very happy and proud”',
    topic: 'Year 9 offer at Melbourne High',
    group: 'parents',
  },
  { id: 'FTsrgH7YxAI', title: '“A deep understanding”', topic: 'Parent story', group: 'parents' },
  { id: 'mNxpt-t8Hgo', title: '“A love for learning”', topic: 'Parent story', group: 'parents' },
  {
    id: 'I1K8x8mYCtk',
    title: '“He looks forward to class now”',
    topic: 'Parent story',
    group: 'parents',
  },
  {
    id: 'mmjAUg07rEY',
    title: 'Meet our chemistry tutor, Dr Premnath Kurup',
    topic: 'Our tutors',
    group: 'tutors',
  },
];

export const VIDEOS = {
  seo: {
    title: 'Videos | AJ Classes',
    description:
      'Parents on their children’s progress, and our tutors, in short videos from AJ Classes.',
  },
  heading: 'Hear from our families',
  intro: 'Parents tell their own story, in their own words.',
  /** Under every block of parent testimonials, as the business worded it (18 Dec 2026). */
  privacyNote:
    "To protect our students' privacy and safety, we use avatars instead of photographs. Testimonials are shared with parent or guardian permission.",
  /** On the home page: videos whose thumbnail shows the parent's words. */
  homeIds: ['Zs4bYv3HzGg', 'GeBoEbkfp7g', 'EdLeYfBIeTc', 'QwjA7KEnPfg'],
  footerLabel: 'Videos',
  seeAll: 'See all videos',
  channel: 'Watch on our YouTube channel',
  channelUrl: 'https://www.youtube.com/@ajclassesau',
  groups: { parents: 'Parent stories', tutors: 'Meet our tutors' },
  // Read aloud after the card's own words, so a link's name starts with what people see.
  opensOnYouTube: '(watch on YouTube, opens in a new tab)',
  link: (id: string) => `https://www.youtube.com/shorts/${id}`,
  // Our own copy of each video's YouTube thumbnail, cropped to 9:16, so visitors load nothing
  // from YouTube until they click (public/video-thumbs/<id>.jpg).
  thumbnail: (id: string) => `/video-thumbs/${id}.jpg`,
} as const;
