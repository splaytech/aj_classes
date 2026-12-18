// Generates /sitemap.xml at build time from the list of public pages (PRP F6.5.2).

import { GUIDE_PATHS, PROGRAMME_PATHS, ROUTES, AREA_PATHS, CENTRE_PATHS } from '@/constants';
import { absoluteUrl } from '@/lib/seo';
import { isPublicSupabaseConfigured } from '@/services';

const ALWAYS_LISTED = [
  ROUTES.home,
  ...PROGRAMME_PATHS,
  ROUTES.resources,
  ...GUIDE_PATHS,
  ...AREA_PATHS,
  ...CENTRE_PATHS,
  ROUTES.privacy,
  ROUTES.terms,
  ROUTES.deleteAccount,
  ROUTES.careers,
  ROUTES.fees,
  ROUTES.makeUpClasses,
  ROUTES.videos,
];

/** /posts reads live from Supabase, so a build that can't read it leaves it out (AC-1.11). */
export function publicSitemapPaths(supabaseConfigured: boolean): string[] {
  return supabaseConfigured ? [...ALWAYS_LISTED, ROUTES.posts] : [...ALWAYS_LISTED];
}

function urlEntry(path: string, lastModified: string): string {
  return `  <url><loc>${absoluteUrl(path)}</loc><lastmod>${lastModified}</lastmod></url>`;
}

export function loader() {
  const today = new Date().toISOString().slice(0, 10);
  const paths = publicSitemapPaths(isPublicSupabaseConfigured());
  const entries = paths.map((path) => urlEntry(path, today)).join('\n');

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    entries,
    '</urlset>',
  ].join('\n');

  return new Response(xml, { headers: { 'Content-Type': 'application/xml' } });
}
