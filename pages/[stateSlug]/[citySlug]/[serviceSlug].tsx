import type { GetStaticPaths, GetStaticProps } from 'next';
import { Frame } from '@/dir/chrome';
import { SEOHead } from '@/components/seo/SEOHead';
import { A, Card, ClinicRows, Columns, Crumbs, Faq, JsonLd, Lanes, LinkCloud, Meters, SITE, WeekChart, DAYS, type RowClinic } from '@/dir/parts';
import { getHoursFor, getIndex, getInsurers, getTreatments, nearbyCities, placesIn, statsFor, type CityLink, type ClinicRow, type Stats, type Week } from '@/dir/data';
import { DAY, findCity, row } from '@/dir/server';
import { GUIDES } from '@/dir/content/guides';
import { CITY_NOTES } from '@/dir/cityProps';
import { MIN_LOCAL_MATCHES, MIN_WEEKEND_FOR_EMERGENCY, PRIMARY_TREATMENT, SPECIALTIES, specialtyOf, TREATMENT_ALIASES, TREATMENT_SPECIALTY } from '@/dir/specialty';

type Props = {
  kind: 'treatment' | 'insurance';
  stateName: string; abbr: string; stateSlug: string; cityName: string; citySlug: string;
  slug: string; name: string; summary: string | null; county: string | null;
  focusPlural: string | null; indexable: boolean;
  featured: RowClinic[]; others: RowClinic[]; otherTotal: number;
  stats: Stats; featuredStats: Stats;
  lanes: { day: number; rows: { name: string; href: string; day: [string, string] | null }[] };
  zips: { name: string; count: number }[];
  nearby: CityLink[];
  otherTreatments: { slug: string; name: string }[];
};

const join = (names: string[]) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`);

export default function CityServicePage(p: Props) {
  const base = `/${p.stateSlug}/${p.citySlug}`;
  const path = `${base}/${p.slug}`;
  const place = `${p.cityName}, ${p.abbr}`;
  const emergency = p.slug === 'emergency-dental-care';
  const insurance = p.kind === 'insurance';
  const lower = p.name.toLowerCase();
  const focused = p.featured.length > 0;
  const heading = insurance ? `${p.name} dentists in ${place}` : `${p.name} in ${place}`;

  const lead = insurance
    ? `We have not confirmed which ${p.cityName} practices take ${p.name}. Use the list to call offices, and check your plan’s own directory.`
    : emergency
      ? p.stats.saturday + p.stats.sunday > 0
        ? `${p.stats.saturday} ${p.cityName} practices list Saturday hours and ${p.stats.sunday} list Sunday hours. Phone before travelling, and describe your symptoms.`
        : `No ${p.cityName} practice lists weekend hours. Call a weekday office early, or try a nearby city below.`
      : focused
        ? `Going by their names, ${p.cityName} has ${p.featured.length === 1 ? `one of the ${p.focusPlural} to ask` : `${p.featured.length} ${p.focusPlural}`}: ${join(p.featured.slice(0, 3).map((c) => c.name))}${p.featured.length > 3 ? ', among others' : ''}.`
        : `Ask any of ${p.stats.total} listed ${p.cityName} practices whether they provide ${lower}, or whether they refer it out.`;

  const description = insurance
    ? `Call list of ${p.cityName} dental offices to ask about ${p.name} coverage. Network status is not confirmed here.`
    : emergency
      ? `Urgent dental care in ${place}: ${p.stats.saturday} practices with Saturday hours, ${p.stats.sunday} with Sunday hours. Phone numbers and times.`
      : focused
        ? `${p.featured.length} ${p.focusPlural} in ${place} to ask about ${lower}, including ${p.featured[0].name}. Hours and phone numbers.`
        : `Find a ${p.cityName} dentist to ask about ${lower}. ${p.stats.total} practices with addresses, hours and phone numbers.`;

  const faqs = insurance ? [] : [
    focused && {
      q: `Who in ${p.cityName} focuses on ${lower}?`,
      a: `By practice name: ${join(p.featured.slice(0, 5).map((c) => c.name))}. A name is only a hint, so confirm the treatment when you call.`,
    },
    focused && p.featuredStats.withHours > 0 && {
      q: `Can I see them on a Saturday or after work?`,
      a: `Of the ${p.featuredStats.withHours} with listed hours, ${p.featuredStats.saturday} open Saturday and ${p.featuredStats.evening} open to 6pm or later on a weekday.`,
    },
    !focused && p.nearby.length > 0 && {
      q: `What if no ${p.cityName} office offers it?`,
      a: `Try ${join(p.nearby.slice(0, 3).map((c) => `${c.name} (about ${c.miles} miles)`))}.`,
    },
  ].filter(Boolean) as { q: string; a: string }[];

  return (
    <Frame>
      <SEOHead title={heading} description={description} canonical={path} noindex={!p.indexable} />
      {p.featured.length > 0 && (
        <JsonLd id="list" data={{
          '@context': 'https://schema.org', '@type': 'ItemList', name: heading,
          itemListElement: p.featured.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, url: `${SITE}/clinic/${c.slug}` })),
        }} />
      )}
      <div className="x-wrap">
        <div className="x-hero">
          <Crumbs items={[{ name: 'Home', href: '/' }, { name: p.stateName, href: `/${p.stateSlug}` }, { name: p.cityName, href: base }, { name: p.name, href: path }]} />
          <h1 className="x-h1">{insurance ? `${p.name} dentists in` : `${p.name} in`} <em>{place}</em></h1>
          <p className="x-lead">{lead}</p>
          <div className="x-chips">
            {!insurance && <A className="x-suggest" href={`/services/${p.slug}`}>What {lower} involves <i aria-hidden="true">→</i></A>}
            {insurance && <A className="x-suggest" href={`/insurance/${p.slug.replace(/-dentists$/, '')}`}>Checking {p.name} cover <i aria-hidden="true">→</i></A>}
            {p.county && <span className="x-chip">{p.county}</span>}
          </div>
        </div>

        {p.lanes.rows.length > 0 && (
          <div className="x-window">
            <div className="x-window-head">
              <h2>{DAYS[p.lanes.day]} <em>{focused ? `at ${p.focusPlural}` : `in ${p.cityName}`}</em></h2>
              <a className="x-suggest" href="#practices">Phone numbers <i aria-hidden="true">↓</i></a>
            </div>
            <div className="x-grid">
              <Card span={8} title="Listed opening hours" sub={focused ? 'Practices matched to this treatment' : `Practices in ${p.cityName}`}>
                <Lanes rows={p.lanes.rows} />
              </Card>
              <Card span={4} title="Open each day" sub={`${(focused ? p.featuredStats : p.stats).withHours} with listed hours`}>
                <WeekChart perDay={(focused ? p.featuredStats : p.stats).perDay} />
              </Card>
              {p.zips.length > 1 && (
                <Card span={6} title="Where to go" sub={focused ? 'Matched practices by ZIP code' : 'Listings by ZIP code'}>
                  <Columns items={p.zips.slice(0, 5).map((z) => ({ label: z.name, value: z.count }))} />
                </Card>
              )}
              <Card span={p.zips.length > 1 ? 6 : 12} title="Times that suit work and school" sub={`All ${p.cityName} practices with hours`}>
                <Meters total={p.stats.withHours} items={[
                  { label: 'By 8am', value: p.stats.early },
                  { label: 'To 6pm or later', value: p.stats.evening },
                  { label: 'Saturday', value: p.stats.saturday },
                ]} />
              </Card>
            </div>
          </div>
        )}

        <section className="x-section" id="practices">
          {focused && (
            <>
              <h2>{emergency ? `Weekend openings in ${p.cityName}` : `${p.cityName} practices with this focus`}</h2>
              <p className="x-note">{emergency ? 'Hours as listed. Call before you travel.' : 'Matched by practice name. Confirm the treatment when you call.'}</p>
              <ClinicRows clinics={p.featured} />
            </>
          )}
          {p.others.length > 0 && (
            <>
              <h2 style={{ fontSize: 28, fontWeight: 400, margin: focused ? '36px 0 8px' : '0 0 8px' }}>{focused ? `General practices in ${p.cityName}` : `${p.cityName} practices to ask`}</h2>
              <p className="x-note" style={{ color: '#667085', marginBottom: 16 }}>Ask whether they provide this or refer it.</p>
              <ClinicRows clinics={p.others} />
              {p.otherTotal > p.others.length && <p style={{ marginTop: 14 }}><A className="x-btn ghost" href={base}>All {p.stats.total} dentists in {p.cityName}</A></p>}
            </>
          )}
          {!focused && !p.others.length && <p className="x-card">No practice is listed in {p.cityName} yet. See the nearby cities below.</p>}
        </section>

        {faqs.length > 0 && <Faq heading={`${p.name}: ${p.cityName} questions`} items={faqs} />}

        {p.nearby.length > 0 && (
          <section className="x-section">
            <h2>{p.name} near {p.cityName}</h2>
            <LinkCloud items={p.nearby.map((c) => ({ href: `${c.href}/${p.slug}`, label: c.name, note: `${c.miles} mi` }))} />
          </section>
        )}

        <section className="x-section">
          <h2>Other care in {p.cityName}</h2>
          <LinkCloud items={p.otherTreatments.map((t) => ({ href: `${base}/${t.slug}`, label: t.name }))} />
        </section>
      </div>
    </Frame>
  );
}

// Thousands of city and treatment combinations: build each on its first visit, then cache it.
export const getStaticPaths: GetStaticPaths = async () => ({ paths: [], fallback: 'blocking' });

export const getStaticProps: GetStaticProps<Props> = async ({ params }) => {
  const stateSlug = String(params?.stateSlug);
  const citySlug = String(params?.citySlug);
  const slug = String(params?.serviceSlug);
  const missing = { notFound: true as const, revalidate: DAY };
  if (TREATMENT_ALIASES[slug]) return { redirect: { destination: `/${stateSlug}/${citySlug}/${TREATMENT_ALIASES[slug]}`, permanent: true } };

  const [index, treatments] = await Promise.all([getIndex(), getTreatments()]);
  const found = findCity(index, stateSlug, citySlug);
  if (!found) return missing;
  const { state, city, clinics } = found;

  let kind: Props['kind'] = 'treatment';
  let name = GUIDES[slug]?.name;
  if (!name && slug.endsWith('-dentists')) {
    const plan = (await getInsurers()).find((i) => `${i.slug.replace(/-dental$/, '')}-dentists` === slug || `${i.slug}-dentists` === slug);
    if (plan) { kind = 'insurance'; name = plan.name; }
  }
  if (!name) return missing;

  const hours = await getHoursFor(clinics.map((c) => c.id));
  const emergency = slug === 'emergency-dental-care';
  const key = TREATMENT_SPECIALTY[slug];
  const weekend = (c: ClinicRow, h: Map<string, Week>) => Boolean(h.get(c.id)?.[6] || h.get(c.id)?.[0]);

  let featured: ClinicRow[] = [];
  if (kind === 'treatment') {
    if (emergency) featured = clinics.filter((c) => weekend(c, hours));
    else if (key) featured = clinics.filter((c) => specialtyOf(c.name).includes(key));
  }
  const rest = clinics.filter((c) => !featured.includes(c));
  const indexable = kind === 'treatment' && featured.length >= (emergency ? MIN_WEEKEND_FOR_EMERGENCY : MIN_LOCAL_MATCHES) && (emergency || (Boolean(key) && PRIMARY_TREATMENT[key!] === slug));

  const shown = featured.length ? featured : clinics;
  const day = emergency ? 6 : 2;
  const nearbyFilter = (list: ClinicRow[]) => (key ? list.filter((c) => specialtyOf(c.name).includes(key)).length >= MIN_LOCAL_MATCHES : true);

  return {
    props: {
      kind, stateSlug, citySlug, slug, name, indexable,
      stateName: state.name, abbr: state.abbr, cityName: city.name,
      summary: GUIDES[slug]?.summary ?? null,
      county: CITY_NOTES[stateSlug]?.[citySlug]?.county ?? null,
      focusPlural: emergency ? 'weekend practices' : key ? SPECIALTIES.find((s) => s.key === key)!.plural : null,
      featured: featured.slice(0, 20).map((c) => row(c, [], hours.get(c.id))),
      others: rest.slice(0, featured.length ? 6 : 15).map((c) => row(c, [], hours.get(c.id))),
      otherTotal: rest.length,
      stats: statsFor(clinics, hours),
      featuredStats: statsFor(featured, hours),
      lanes: { day, rows: shown.filter((c) => hours.get(c.id)?.[day]).slice(0, 8).map((c) => ({ name: c.name, href: `/clinic/${c.slug}`, day: hours.get(c.id)![day] })) },
      zips: placesIn(shown).zips,
      nearby: nearbyCities(index, city, 8, nearbyFilter),
      otherTreatments: treatments.filter((t) => t.slug !== slug),
    },
    revalidate: 7 * DAY,
  };
};
