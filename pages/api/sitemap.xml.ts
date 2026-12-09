import type { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';

import { getAllHours, getIndex } from '@/dir/data';
import { isRankingList, MIN_CITY_CLINICS, MIN_LOCAL_MATCHES, MIN_WEEKEND_FOR_EMERGENCY, PRIMARY_TREATMENT, specialtyOf, type SpecialtyKey } from '@/dir/specialty';

// Sitemap index and child sitemaps. /sitemap.xml is rewritten to this route (next.config.mjs).
// The rules here match the noindex rules on the pages themselves.
const BASE_URL = 'https://www.appointpanda.com';
const PAGE_SIZE = 5000;

const STATIC_PATHS = [
  '', '/services', '/insurance', '/blog', '/emergency-dentist', '/how-it-works',
  '/about', '/contact', '/faq', '/pricing', '/privacy', '/terms',
];

type Entry = { path: string; lastmod?: string | null };

function client() {
  return createClient(
    (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL) as string,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string,
  );
}

const xml = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function urlTag(tag: 'url' | 'sitemap', loc: string, lastmod?: string | null) {
  const date = lastmod ? `<lastmod>${lastmod.slice(0, 10)}</lastmod>` : '';
  return `<${tag}><loc>${xml(loc)}</loc>${date}</${tag}>`;
}

async function localTreatmentEntries(): Promise<Entry[]> {
  const [index, hours] = await Promise.all([getIndex(), getAllHours()]);
  const out: Entry[] = [];
  for (const city of index.cities) {
    const clinics = index.byCity.get(city.id) ?? [];
    if (!clinics.length) continue;
    const counts = new Map<string, number>();
    for (const c of clinics) for (const key of specialtyOf(c.name)) counts.set(key, (counts.get(key) ?? 0) + 1);
    for (const [key, slug] of Object.entries(PRIMARY_TREATMENT) as [SpecialtyKey, string][]) {
      if ((counts.get(key) ?? 0) >= MIN_LOCAL_MATCHES) out.push({ path: `/${city.stateSlug}/${city.slug}/${slug}` });
    }
    const weekend = clinics.filter((c) => hours.get(c.id)?.[6] || hours.get(c.id)?.[0]).length;
    if (weekend >= MIN_WEEKEND_FOR_EMERGENCY) out.push({ path: `/${city.stateSlug}/${city.slug}/emergency-dental-care` });
  }
  return out;
}

async function entries(type: string, page: number): Promise<Entry[] | null> {
  switch (type) {
    case 'static':
      return STATIC_PATHS.map((path) => ({ path: path || '/' }));
    case 'states':
      return (await getIndex()).states.map((s) => ({ path: `/${s.slug}` }));
    case 'cities': {
      const index = await getIndex();
      return index.cities
        .filter((c) => (index.byCity.get(c.id)?.length ?? 0) >= MIN_CITY_CLINICS)
        .map((c) => ({ path: `/${c.stateSlug}/${c.slug}` }));
    }
    case 'services': {
      const { data, error } = await client().from('treatments').select('slug').eq('is_active', true);
      if (error) throw new Error(error.message);
      return (data ?? []).map((r) => ({ path: `/services/${r.slug}` }));
    }
    case 'city-treatments':
      return localTreatmentEntries();
    case 'blog': {
      const { data, error } = await client().from('blog_posts').select('slug, title, updated_at').eq('status', 'published');
      if (error) throw new Error(error.message);
      return (data ?? []).filter((r) => !isRankingList(r.title)).map((r) => ({ path: `/blog/${r.slug}`, lastmod: r.updated_at }));
    }
    case 'clinics': {
      const { clinics } = await getIndex();
      return clinics.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((c) => ({ path: `/clinic/${c.slug}` }));
    }
    default:
      return null;
  }
}

async function index(): Promise<string[]> {
  const { clinics } = await getIndex();
  const clinicPages = Math.max(1, Math.ceil(clinics.length / PAGE_SIZE));
  const children = ['static', 'states', 'cities', 'services', 'city-treatments', 'blog'].map((t) => `type=${t}`);
  for (let page = 1; page <= clinicPages; page++) children.push(`type=clinics&page=${page}`);
  return children.map((query) => urlTag('sitemap', `${BASE_URL}/api/sitemap.xml?${query}`));
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const type = typeof req.query.type === 'string' ? req.query.type : 'index';
  const page = Math.max(1, parseInt(String(req.query.page ?? '1'), 10) || 1);

  try {
    let root = 'urlset';
    let body: string[];
    if (type === 'index') {
      root = 'sitemapindex';
      body = await index();
    } else {
      const list = await entries(type, page);
      if (!list) return res.status(404).send('Unknown sitemap');
      body = list.map((e) => urlTag('url', `${BASE_URL}${e.path}`, e.lastmod));
    }
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 's-maxage=86400, stale-while-revalidate=86400');
    return res
      .status(200)
      .send(`<?xml version="1.0" encoding="UTF-8"?>\n<${root} xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body.join('\n')}\n</${root}>`);
  } catch (error) {
    // A 503 makes search engines retry; an empty 200 would tell them the pages are gone.
    console.error('Sitemap error:', error);
    res.setHeader('Cache-Control', 'no-store');
    return res.status(503).send('Sitemap temporarily unavailable');
  }
}
