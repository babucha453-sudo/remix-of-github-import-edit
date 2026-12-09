import type { NextApiRequest, NextApiResponse } from 'next';

// Target of the search form. Only slug shapes are accepted, so it cannot redirect off-site.
export default function handler(req: NextApiRequest, res: NextApiResponse) {
  const city = String(req.query.city ?? '');
  const treatment = String(req.query.treatment ?? '');
  let target = '/search';
  if (/^(ca|ma|ct|nj)\/[a-z0-9-]+$/.test(city)) {
    target = `/${city}`;
    if (/^[a-z0-9-]+$/.test(treatment)) target += `/${treatment}`;
  } else if (/^[a-z0-9-]+$/.test(treatment)) {
    target = `/services/${treatment}`;
  }
  res.setHeader('Cache-Control', 's-maxage=86400');
  res.redirect(307, target);
}
