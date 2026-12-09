import { ONLINE_REQUESTS } from '@/dir/flags';
import type { GetStaticPaths, GetStaticProps } from 'next';
import { Frame } from '@/dir/chrome';
import { BookDays } from '@/dir/BookDays';
import { SEOHead } from '@/components/seo/SEOHead';
import { A, Card, clock, ClinicRows, Crumbs, Faq, JsonLd, Lanes, SITE, telHref, weekRows, DAYS, type RowClinic } from '@/dir/parts';
import { cityFor, CLINIC_COLUMNS, db, extraClinics, findExtra, fromExtra, getHoursFor, getPlaces, miles, toClinic, type ClinicRow, type Week } from '@/dir/data';
import { isDentalListing } from '@/dir/listing';
import { DAY, row } from '@/dir/server';
import { focusOf, SPECIALTIES, TREATMENT_SPECIALTY } from '@/dir/specialty';
import { GUIDES } from '@/dir/content/guides';
import { ownDescription } from '@/lib/ownDescription';

type Props = {
  clinic: RowClinic & { id: string; website: string | null; updated: string | null };
  about: string;
  week: Week | null;
  place: { stateName: string; stateSlug: string; abbr: string; cityName: string; citySlug: string } | null;
  nearby: RowClinic[];
  dentists: { name: string; slug: string; title: string | null }[];
  guides: { slug: string; name: string }[];
};

export default function ClinicPage({ clinic, about, week, place, nearby, dentists, guides }: Props) {
  const where = place ? `${place.cityName}, ${place.abbr}` : null;
  const address = clinic.address?.replace(/, (USA|United States)$/, '') ?? null;
  const openDays = week ? week.filter(Boolean).length : 0;
  const title = where ? `${clinic.name}, ${where}` : clinic.name;
  const description = [
    `${clinic.name}${address ? `, ${address}` : where ? ` in ${where}` : ''}.`,
    week ? `Open ${openDays} days a week${week[6] ? ', including Saturday' : ''}.` : '',
    clinic.phone ? `Phone ${clinic.phone}.` : '',
  ].filter(Boolean).join(' ');
  const maps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${clinic.name} ${address ?? where ?? ''}`)}`;
  const crumbs = [
    { name: 'Home', href: '/' },
    ...(place ? [{ name: place.stateName, href: `/${place.stateSlug}` }, { name: place.cityName, href: `/${place.stateSlug}/${place.citySlug}` }] : []),
    { name: clinic.name, href: `/clinic/${clinic.slug}` },
  ];

  const hoursOn = (d: number) => (week?.[d] ? `${clock(week[d]![0])} to ${clock(week[d]![1])}` : null);
  const openList = week ? [1, 2, 3, 4, 5, 6, 0].filter((d) => week[d]).map((d) => `${DAYS[d]} ${hoursOn(d)}`) : [];
  const canRequest = ONLINE_REQUESTS && !clinic.record;
  const faqs = [
    week && { q: `What are the opening hours of ${clinic.name}?`, a: `As listed: ${openList.join('; ')}.${openList.length < 7 ? ' Closed on the other days.' : ''}` },
    week && { q: `Is ${clinic.name} open on Saturday?`, a: week[6] ? `Yes, the listing shows ${hoursOn(6)} on Saturday. Call to confirm.` : `No Saturday hours are listed.` },
    address && { q: `Where is ${clinic.name}?`, a: `${address}.${nearby[0] ? ` The nearest other practice in the directory is ${nearby[0].name}.` : ''}` },
    {
      q: `How do I get an appointment at ${clinic.name}?`,
      a: clinic.record
        ? clinic.phone ? `Call ${clinic.phone}. This page was built from public records, so online requests are not offered.` : 'Use the practice’s website. This page was built from public records.'
        : !ONLINE_REQUESTS
        ? clinic.phone ? `Call ${clinic.phone}. Online requests are paused for now.` : 'Check the practice’s website for how to book.'
        : clinic.claimed
        ? `Send a request from this page${clinic.phone ? ` or call ${clinic.phone}` : ''}. The practice confirms the time.`
        : clinic.phone ? `Call ${clinic.phone}. The practice has not joined AppointPanda, so online requests are not delivered to it automatically.` : 'The listing has no phone number. Check the practice’s website.',
    },
  ].filter(Boolean) as { q: string; a: string }[];

  return (
    <Frame>
      <SEOHead title={title} description={description} canonical={`/clinic/${clinic.slug}`} noindex={clinic.record && !week} />
      <JsonLd id="dentist" data={{
        '@context': 'https://schema.org', '@type': 'Dentist', name: clinic.name, url: `${SITE}/clinic/${clinic.slug}`,
        telephone: clinic.phone ?? undefined, image: clinic.image ?? undefined, address: address ?? undefined,
        sameAs: clinic.website ?? undefined,
        openingHoursSpecification: week?.flatMap((d, i) => (d ? [{ '@type': 'OpeningHoursSpecification', dayOfWeek: DAYS[i], opens: d[0], closes: d[1] }] : [])),
      }} />
      <div className="x-callbar">
        {clinic.phone && <a className={canRequest ? 'x-btn ghost' : 'x-btn'} href={telHref(clinic.phone)}>Call</a>}
        {canRequest && <A className="x-btn" href={`/book/${clinic.id}`} rel="nofollow">Request appointment</A>}
      </div>
      <div className="x-wrap">
        <div className="x-hero">
          <Crumbs items={crumbs} />
          <h1 className="x-h1">{clinic.name}{where && <em> · {where}</em>}</h1>
          {address && <p className="x-lead">{address}</p>}
          <div className="x-chips">
            {clinic.verified ? <span className="x-chip dark">Verified practice</span> : clinic.claimed ? <span className="x-chip dark">Claimed by the practice</span> : <span className="x-chip">{clinic.record ? 'From public records' : 'Not yet claimed'}</span>}
            {clinic.tags?.map((t) => <span key={t} className="x-chip">{t}</span>)}
          </div>
          <div className="x-chips" style={{ marginTop: 16 }}>
            {canRequest && <A className="x-btn" href={`/book/${clinic.id}`} rel="nofollow">Request an appointment</A>}
            {clinic.phone && <a className={canRequest ? 'x-btn ghost' : 'x-btn'} href={telHref(clinic.phone)}>Call {clinic.phone}</a>}
            {clinic.website && <a className="x-btn ghost" href={clinic.website} target="_blank" rel="nofollow noopener">Website</a>}
            <a className="x-btn ghost" href={maps} target="_blank" rel="nofollow noopener">Directions</a>
          </div>
          {week && canRequest && <BookDays id={clinic.id} week={week} />}
          {clinic.record && (
            <p className="x-source">
              Name, address and phone come from the US National Provider registry{week || clinic.website ? ' and OpenStreetMap (© OpenStreetMap contributors)' : ' or OpenStreetMap'}.
              The practice has not confirmed them, so call before you go.
            </p>
          )}
        </div>

        <div className="x-window">
          <div className="x-window-head">
            <h2>The week <em>at this practice</em></h2>
            {place && <A className="x-suggest" href={`/${place.stateSlug}/${place.citySlug}`}>Compare {place.cityName} practices <i aria-hidden="true">→</i></A>}
          </div>
          <div className="x-grid">
            <Card span={8} title="Opening hours" sub={week ? 'As listed. Holidays may differ, so call first.' : 'This listing has no hours yet.'}>
              {week
                ? <Lanes rows={[1, 2, 3, 4, 5, 6, 0].map((d) => ({ name: DAYS[d], href: `#day-${d}`, day: week[d] }))} />
                : <p style={{ fontSize: 14 }}>Call the office to ask when it is open.</p>}
            </Card>
            <Card span={4} title="Details" sub={clinic.updated ? `Listing updated ${clinic.updated}` : 'From the listing'}>
              <table className="x-table">
                <tbody>
                  {week
                    ? weekRows(week).map((r) => <tr key={r.day} id={`day-${r.index}`}><td>{r.day}</td><td>{r.value}</td></tr>)
                    : (
                      <>
                        {clinic.phone && <tr><td>Phone</td><td>{clinic.phone}</td></tr>}
                        {where && <tr><td>City</td><td>{where}</td></tr>}
                      </>
                    )}
                </tbody>
              </table>
            </Card>
          </div>
        </div>

        <section className="x-section">
          <div className="x-two">
            <article className="x-prose">
              <h2>About {clinic.name}</h2>
              {about.split('\n').filter(Boolean).map((p) => <p key={p}>{p}</p>)}
              {dentists.length > 0 && (
                <>
                  <h2>Dentists listed here</h2>
                  <ul>{dentists.map((d) => <li key={d.slug}><A href={`/dentist/${d.slug}`}>{d.name}</A>{d.title ? `, ${d.title}` : ''}</li>)}</ul>
                </>
              )}
              <h2>Before you go</h2>
              <ul>
                <li>Call to confirm the time and that the office takes your insurance plan.</li>
                <li>Say if you are in pain, pregnant, taking blood thinners or anxious about treatment.</li>
                <li>Bring photo ID, your insurance card and a list of medicines.</li>
              </ul>
              {guides.length > 0 && <p>Related guides: {guides.map((g, i) => <span key={g.slug}>{i > 0 && ', '}<A href={`/services/${g.slug}`}>{g.name}</A></span>)}.</p>}
            </article>
            <aside className="x-aside">
              <div className="x-card x-feature">
                <div>
                  <h3>Is this your practice?</h3>
                  <p>{clinic.record ? 'Send us your details to confirm this page, add hours and take requests.' : 'Claim the listing to fix your details, set hours and receive requests.'}</p>
                </div>
                {clinic.record
                  ? <A className="x-btn" href="/list-your-practice" rel="nofollow">Add your details</A>
                  : <A className="x-btn" href={`/claim-profile?clinic=${encodeURIComponent(clinic.name)}`} rel="nofollow">Claim this listing</A>}
              </div>
              <div className="x-card">
                <h3>Something wrong?</h3>
                <p className="x-sub" style={{ marginTop: 6 }}>Tell us about an error, or ask for the listing to be removed.</p>
                <A className="x-btn ghost" href="/contact">Report or remove</A>
              </div>
            </aside>
          </div>
        </section>

        <Faq heading={`Questions about ${clinic.name}`} items={faqs} />

        {nearby.length > 0 && (
          <section className="x-section">
            <h2>Practices nearby</h2>
            <ClinicRows clinics={nearby} />
          </section>
        )}
      </div>
    </Frame>
  );
}

export const getStaticPaths: GetStaticPaths = async () => ({ paths: [], fallback: 'blocking' });

export const getStaticProps: GetStaticProps<Props> = async ({ params }) => {
  const slug = String(params?.clinicSlug);
  const [stored] = await db(`clinics?select=${CLINIC_COLUMNS},website,description,updated_at&slug=eq.${encodeURIComponent(slug)}&is_active=eq.true&limit=1`);
  const extra = stored ? undefined : findExtra(slug);
  const record = stored ?? (extra && { id: extra.i, name: extra.n, slug: extra.s, address: extra.a, phone: extra.p ?? null, website: extra.w ?? null, latitude: extra.g?.[0] ?? null, longitude: extra.g?.[1] ?? null });
  if (!record || !isDentalListing(record.name)) return { notFound: true, revalidate: DAY };

  const { states, cities } = await getPlaces();
  const city = cityFor(cities, record.city_id ?? null, record.address);
  const state = city && states.find((s) => s.slug === city.stateSlug);
  const claimed = record.claim_status === 'claimed';
  const here = { lat: record.latitude, lng: record.longitude };

  // Only this city's practices are read, to find the closest ones.
  // Towns without a city record are matched on the address instead.
  const byAddress = city && state ? `*, ${city.name}, ${state.abbr} *` : '';
  const filter = city?.id.startsWith('town:')
    ? `address=ilike.${encodeURIComponent(byAddress)}`
    : `or=${encodeURIComponent(`(city_id.eq.${city?.id},address.ilike."${byAddress}")`)}`;
  const local = city ? await db(`clinics?select=${CLINIC_COLUMNS}&${filter}&is_active=eq.true&is_duplicate=eq.false&limit=1000`) : [];
  const others: ClinicRow[] = local
    .filter((c: any) => c.slug && isDentalListing(c.name) && cityFor(cities, c.city_id, c.address)?.id === city!.id)
    .map((c: any) => toClinic(c, city!.id));
  const peers = others
    .concat(city ? extraClinics(cities).filter((c) => c.cityId === city.id) : [])
    .filter((c) => c.id !== record.id)
    .map((c) => ({ c, d: miles(here, c) }))
    .sort((a, b) => a.d - b.d)
    .slice(0, 5);

  const [hours, dentists] = await Promise.all([
    getHoursFor([record.id, ...peers.map((p) => p.c.id)]),
    extra ? [] : db(`dentists?select=name,slug,title&clinic_id=eq.${record.id}&is_active=eq.true&limit=20`),
  ]);
  const week = hours.get(record.id) ?? null;
  const website = (() => {
    if (!record.website) return null;
    try { return new URL(/^https?:\/\//i.test(record.website) ? record.website : `https://${record.website}`).toString(); } catch { return null; }
  })();

  const mine = extra ? fromExtra(extra, city?.id ?? null) : toClinic(record, city?.id ?? null);
  const focus = focusOf(mine);
  // A practice's own words if it has them; otherwise only facts from this listing.
  const about = ownDescription(record.description) || [
    `${record.name.trim()} is a dental listing${city && state ? ` in ${city.name}, ${state.name}` : ''}${record.address ? ` at ${record.address.replace(/, (USA|United States)$/, '')}` : ''}.`,
    week ? `Its listed week has ${week.filter(Boolean).length} open days${week[6] ? ', Saturday among them' : ''}.` : '',
    focus.length ? `Its ${extra ? 'registration or name' : 'name'} points to ${focus.map((k) => SPECIALTIES.find((s) => s.key === k)!.label.toLowerCase()).join(' and ')} work; confirm the services when you call.` : '',
    peers[0] && Number.isFinite(peers[0].d) ? `The closest other listing is ${peers[0].c.name}, about ${peers[0].d < 0.2 ? 'next door' : `${peers[0].d.toFixed(1)} miles away`}.` : '',
    extra ? 'These details come from public records and have not been confirmed by the practice.' : claimed ? '' : 'The practice has not claimed this page, so details have not been confirmed by its staff.',
  ].filter(Boolean).join(' ');

  const base = row(mine);

  return {
    props: {
      clinic: { ...base, id: record.id, website, updated: record.updated_at ? new Date(record.updated_at).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) : null },
      about, week,
      place: city && state ? { stateName: state.name, stateSlug: state.slug, abbr: state.abbr, cityName: city.name, citySlug: city.slug } : null,
      nearby: peers.map((p) => row(p.c, Number.isFinite(p.d) ? [`${Math.max(0.1, p.d).toFixed(1)} mi`] : [], hours.get(p.c.id))),
      dentists: dentists.filter((d: any) => d.slug).map((d: any) => ({ name: d.name, slug: d.slug, title: d.title ?? null })),
      guides: Object.keys(TREATMENT_SPECIALTY).filter((t) => focus.includes(TREATMENT_SPECIALTY[t])).slice(0, 4).map((t) => ({ slug: t, name: GUIDES[t].name })),
    },
    revalidate: 7 * DAY,
  };
};
