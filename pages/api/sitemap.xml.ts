import type { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';

// Sitemap index and child sitemaps. /sitemap.xml is rewritten to this route (next.config.mjs).
const BASE_URL = 'https://www.appointpanda.com';
const PAGE_SIZE = 1000; // Supabase returns at most 1000 rows per request
const MIN_CITY_CLINICS = 2; // matches the noindex rule on city pages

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

function unwrap<T>(result: { data: T | null; error: { message: string } | null }): T {
  if (result.error) throw new Error(result.error.message);
  return result.data as T;
}

async function entries(type: string, page: number): Promise<Entry[] | null> {
  if (type === 'static') return STATIC_PATHS.map((path) => ({ path: path || '/' }));

  const db = client();
  switch (type) {
    case 'states': {
      const rows = unwrap<any[]>(await db.from('states').select('slug, updated_at').eq('is_active', true));
      return rows.map((r) => ({ path: `/${r.slug}`, lastmod: r.updated_at }));
    }
    case 'cities': {
      // Count listings here: asking the database to count per city times out.
      const total = await clinicCount();
      const pages = Array.from({ length: Math.ceil(total / PAGE_SIZE) }, (_, i) => i * PAGE_SIZE);
      const batches = await Promise.all(
        pages.map(async (from) =>
          unwrap<any[]>(
            await db
              .from('clinics')
              .select('city_id')
              .eq('is_active', true)
              .eq('is_duplicate', false)
              .order('id')
              .range(from, from + PAGE_SIZE - 1),
          ),
        ),
      );
      const perCity = new Map<string, number>();
      for (const row of batches.flat()) {
        if (row.city_id) perCity.set(row.city_id, (perCity.get(row.city_id) ?? 0) + 1);
      }
      const rows = unwrap<any[]>(
        await db
          .from('cities')
          .select('id, slug, updated_at, states!inner(slug)')
          .eq('is_active', true)
          .order('slug')
          .range(0, PAGE_SIZE - 1),
      );
      return rows
        .filter((r) => (perCity.get(r.id) ?? 0) >= MIN_CITY_CLINICS)
        .map((r) => ({ path: `/${r.states.slug}/${r.slug}`, lastmod: r.updated_at }));
    }
    case 'services': {
      const rows = unwrap<any[]>(await db.from('treatments').select('slug, updated_at').eq('is_active', true));
      return rows.map((r) => ({ path: `/services/${r.slug}`, lastmod: r.updated_at }));
    }
    case 'insurance': {
      const rows = unwrap<any[]>(await db.from('insurances').select('slug').eq('is_active', true));
      return rows.map((r) => ({ path: `/insurance/${r.slug}` }));
    }
    case 'blog': {
      const rows = unwrap<any[]>(
        await db.from('blog_posts').select('slug, updated_at').eq('status', 'published').range(0, PAGE_SIZE - 1),
      );
      return rows.map((r) => ({ path: `/blog/${r.slug}`, lastmod: r.updated_at }));
    }
    case 'clinics': {
      const from = (page - 1) * PAGE_SIZE;
      const rows = unwrap<any[]>(
        await db
          .from('clinics')
          .select('slug, updated_at')
          .eq('is_active', true)
          .eq('is_duplicate', false)
          .order('id')
          .range(from, from + PAGE_SIZE - 1),
      );
      return rows.filter((r) => r.slug).map((r) => ({ path: `/clinic/${r.slug}`, lastmod: r.updated_at }));
    }
    default:
      return null;
  }
}

async function clinicCount(): Promise<number> {
  const { count, error } = await client()
    .from('clinics')
    .select('id', { count: 'exact', head: true })
    .eq('is_active', true)
    .eq('is_duplicate', false);
  if (error) throw new Error(error.message);
  return count ?? 0;
}

async function index(): Promise<string[]> {
  const clinicPages = Math.max(1, Math.ceil((await clinicCount()) / PAGE_SIZE));
  const children = ['static', 'states', 'cities', 'services', 'insurance', 'blog'].map((t) => `type=${t}`);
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
