import type { NextApiRequest, NextApiResponse } from 'next';

// Target of the search form. Only slug shapes are accepted, so it cannot redirect off-site.
export default function handler(req: NextApiRequest, res: NextApiResponse) {
  const city = String(req.query.city ?? '');
  const treatment = String(req.query.treatment ?? '');
  const plan = String(req.query.plan ?? '');
  const slugged = /^[a-z0-9-]+$/;
  let target = '/find-a-dentist';
  if (/^(ca|ma|ct|nj)\/[a-z0-9-]+$/.test(city)) {
    target = `/${city}`;
    if (slugged.test(treatment)) target += `/${treatment}`;
    else if (slugged.test(plan)) target += `/${plan}-dentists`;
  } else if (slugged.test(treatment)) {
    target = `/services/${treatment}`;
  } else if (slugged.test(plan)) {
    target = `/insurance/${plan}`;
  }
  res.setHeader('Cache-Control', 's-maxage=86400');
  res.redirect(307, target);
}
