// Name, street and ZIP search over the practices added from public records. They ship with
// the site as files, so this reads no database and the answer can be cached for a day.
import type { NextApiRequest, NextApiResponse } from 'next';
import ca from '@/dir/content/extra/ca.json';
import ct from '@/dir/content/extra/ct.json';
import ma from '@/dir/content/extra/ma.json';
import nj from '@/dir/content/extra/nj.json';

type Record_ = { i: string; s: string; n: string; a: string; p?: string | null };
const ALL = [ca, ct, ma, nj].flat() as Record_[];

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  const q = String(req.query.q ?? '').trim().toLowerCase().slice(0, 60);
  const found = q.length < 3 ? [] : ALL.filter((r) => r.n.toLowerCase().includes(q) || r.a.toLowerCase().includes(q)).slice(0, 30);
  res.setHeader('Cache-Control', 's-maxage=86400, stale-while-revalidate=604800');
  res.status(200).json(found.map((r) => ({ id: r.i, name: r.n, slug: r.s, address: r.a, phone: r.p ?? null, image: null, claimed: false, verified: false, record: true })));
}
