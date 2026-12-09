import type { GetStaticProps } from 'next';
import { Frame } from '@/dir/chrome';
import { SEOHead } from '@/components/seo/SEOHead';
import { A, Card, Columns, Faq, JsonLd, Lanes, LinkCloud, Radar, SearchBar, SITE, WeekChart, Meters, DAYS } from '@/dir/parts';
import { getAllHours, getIndex, getTreatments, statsFor, topCities, type CityLink, type Stats } from '@/dir/data';
import { DAY, searchCities } from '@/dir/server';

type Props = {
  stats: Stats;
  cities: ReturnType<typeof searchCities>;
  treatments: { slug: string; name: string }[];
  states: { slug: string; name: string; practices: number; cityCount: number; top: CityLink[] }[];
  popular: CityLink[];
  lanes: { city: string; href: string; rows: { name: string; href: string; day: [string, string] | null }[] };
  updated: string;
};

const FEATURED = ['dental-implants', 'invisalign', 'teeth-cleaning', 'emergency-dental-care', 'pediatric-dentistry', 'root-canal-treatment', 'dental-crowns', 'teeth-whitening'];
const BLURB: Record<string, string> = {
  'dental-implants': 'Replacing a missing tooth root and crown.',
  'invisalign': 'Clear aligners, and who they suit.',
  'teeth-cleaning': 'What happens at a hygiene visit.',
  'emergency-dental-care': 'Pain, swelling or a knocked-out tooth.',
  'pediatric-dentistry': 'Care from the first tooth to teens.',
  'root-canal-treatment': 'Saving an infected tooth.',
  'dental-crowns': 'Covering a weak or broken tooth.',
  'teeth-whitening': 'Office and take-home options.',
};

export default function Home({ stats, cities, treatments, states, popular, lanes, updated }: Props) {
  const n = (v: number) => v.toLocaleString('en-US');
  return (
    <Frame>
      <SEOHead
        title="Find a Dentist in CA, MA, CT & NJ | AppointPanda"
        description={`Search ${n(stats.total)} dental practices by city and treatment. See opening hours, weekend and evening times, then call or request an appointment.`}
        canonical="/"
      />
      <JsonLd id="org" data={{ '@context': 'https://schema.org', '@type': 'WebSite', name: 'AppointPanda', url: `${SITE}/` }} />

      <div className="x-wrap">
        <div className="x-hero">
          <div className="x-chips" style={{ justifyContent: 'space-between' }}>
            <div className="x-chips">
              <span className="x-chip">Dental directory</span>
              <span className="x-chip">{n(stats.total)} practices</span>
              <span className="x-chip">Free to search</span>
            </div>
            <span className="x-chip dark">California · Massachusetts · Connecticut · New Jersey</span>
          </div>
          <div className="x-giant" aria-hidden="true">AppointPanda</div>
          <h1 className="x-h1">Find a dentist near you, <em>with hours you can plan around</em></h1>
          <p className="x-lead">Choose a city and a treatment. See who is open early, late or on Saturday, then call the office or ask for an appointment.</p>
          <SearchBar cities={cities} treatments={treatments} />
        </div>

        <div className="x-window">
          <div className="x-window-head">
            <h2>Dental care, <em>at a glance</em></h2>
            <div className="x-chips">
              {states.map((s) => <A key={s.slug} className="x-chip solid" href={`/${s.slug}`}>{s.name}</A>)}
            </div>
          </div>
          <div className="x-grid">
            <Card span={8} title={`A weekday in ${lanes.city}`} sub="Opening hours as the practices list them for Tuesday" href={lanes.href}>
              <Lanes rows={lanes.rows} />
            </Card>
            <section className="x-card x-c4 x-feature">
              <div>
                <h3>Need a visit this weekend?</h3>
                <p>{n(stats.saturday)} listed practices open on Saturday and {n(stats.sunday)} on Sunday. Check the hours, then call before you travel.</p>
              </div>
              <A className="x-btn" href="/services/emergency-dental-care">Urgent dental care guide</A>
            </section>
            <Card span={4} title="Practices open each day" sub={`Of ${n(stats.withHours)} that list their hours`}>
              <WeekChart perDay={stats.perDay} />
            </Card>
            <Card span={4} title="Listings by state" sub="Dental practices in the directory">
              <Columns items={[...states].sort((a, b) => b.practices - a.practices).map((s) => ({ label: s.slug.toUpperCase(), value: s.practices }))} />
            </Card>
            <Card span={4} title="Practices by focus" sub="Where the practice name states a specialty">
              <Radar items={stats.specialties.slice(0, 6)} />
            </Card>
            <Card span={5} title="When you can be seen" sub="Practices with listed hours">
              <Meters total={stats.withHours} items={[
                { label: 'Open by 8am on a weekday', value: stats.early },
                { label: 'Open until 6pm or later', value: stats.evening },
                { label: `Open on ${DAYS[6]}`, value: stats.saturday },
              ]} />
            </Card>
            <Card span={7} title="Cities with the most practices" sub="Open a city to compare hours and addresses">
              <div className="x-chips">
                {popular.map((c) => <A key={c.href} className="x-chip solid" href={c.href}>{c.name} <span style={{ color: '#667085' }}>{c.count}</span></A>)}
              </div>
              <div style={{ marginTop: 16 }}>
                <A className="x-suggest" href="/search">Search by practice name <i aria-hidden="true">→</i></A>
              </div>
            </Card>
          </div>
        </div>

        <section className="x-section">
          <h2>Browse dentists by location</h2>
          <p className="x-note">Each city page has its own hours chart, ZIP codes and practice list.</p>
          <div className="x-tiles">
            {states.map((s) => (
              <div className="x-tile" key={s.slug}>
                <div className="x-num">{n(s.practices)}</div>
                <h3><A href={`/${s.slug}`}>Dentists in {s.name}</A></h3>
                <p>{s.cityCount} cities, including{' '}
                  {s.top.map((c, i) => <span key={c.href}>{i > 0 && ', '}<A href={c.href}>{c.name}</A></span>)}.
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="x-section">
          <h2>Understand a treatment before you book</h2>
          <p className="x-note">Plain-language guides: what happens, how long it takes and what to ask.</p>
          <div className="x-tiles">
            {FEATURED.map((slug) => (
              <A key={slug} className="x-tile" href={`/services/${slug}`}>
                <h3>{treatments.find((t) => t.slug === slug)?.name ?? slug}</h3>
                <p>{BLURB[slug]}</p>
              </A>
            ))}
          </div>
          <p style={{ marginTop: 14 }}><A className="x-btn ghost" href="/services">See all {treatments.length} treatments</A></p>
        </section>

        <section className="x-section">
          <h2>How a visit gets booked</h2>
          <div className="x-tiles">
            <div className="x-tile"><div className="x-num">1</div><h3>Pick a place and a need</h3><p>Search a city near home or work, with or without a treatment.</p></div>
            <div className="x-tile"><div className="x-num">2</div><h3>Compare real details</h3><p>Address, phone, opening hours and whether the practice manages its own listing.</p></div>
            <div className="x-tile"><div className="x-num">3</div><h3>Call or send a request</h3><p>A request is not a confirmed time until the practice replies.</p></div>
            <div className="x-tile"><div className="x-num">4</div><h3>Confirm cover first</h3><p>Ask the office and your insurer about your plan before the appointment.</p></div>
          </div>
        </section>

        <section className="x-section">
          <h2>Popular places to search</h2>
          <LinkCloud items={popular.map((c) => ({ href: c.href, label: `Dentists in ${c.name}`, note: `${c.count}` }))} />
        </section>

        <section className="x-section x-band">
          <div>
            <h2>Run a dental practice?</h2>
            <p>Claim your listing to correct your details, set your hours and receive appointment requests.</p>
          </div>
          <A className="x-btn" href="/claim-profile">Claim your listing</A>
        </section>

        <Faq heading="About this directory" items={[
          { q: 'Where do the listings come from?', a: 'They are compiled from public business information, including the US national provider registry and OpenStreetMap. Practices can claim a listing to correct and manage it. A listing that says "Not yet claimed" has not been confirmed by the practice.' },
          { q: 'Does it cost anything to search?', a: 'No. Searching and contacting a practice are free for patients.' },
          { q: 'How are practices ordered?', a: 'Claimed practices appear first, then everything is listed A to Z. Position on a city page is not sold.' },
          { q: 'How current are the opening hours?', a: `Hours come from the listing and can be out of date, especially around holidays. This page was last rebuilt on ${updated}. Call before you travel.` },
        ]} />
      </div>
    </Frame>
  );
}

export const getStaticProps: GetStaticProps<Props> = async () => {
  const [index, hours, treatments] = await Promise.all([getIndex(), getAllHours(), getTreatments()]);
  const popular = topCities(index, null, 24);
  const boston = index.cities.find((c) => c.stateSlug === 'ma' && c.slug === 'boston') ?? index.cities.find((c) => index.byCity.has(c.id))!;
  const laneClinics = (index.byCity.get(boston.id) ?? []).filter((c) => hours.get(c.id)?.[2]).slice(0, 6);
  return {
    props: {
      stats: statsFor(index.clinics, hours),
      cities: searchCities(index),
      treatments,
      popular,
      states: index.states.map((s) => ({
        slug: s.slug, name: s.name,
        practices: index.cities.filter((c) => c.stateSlug === s.slug).reduce((sum, c) => sum + (index.byCity.get(c.id)?.length ?? 0), 0),
        cityCount: index.cities.filter((c) => c.stateSlug === s.slug && index.byCity.has(c.id)).length,
        top: topCities(index, s.slug, 3),
      })),
      lanes: {
        city: boston.name,
        href: `/${boston.stateSlug}/${boston.slug}`,
        rows: laneClinics.map((c) => ({ name: c.name, href: `/clinic/${c.slug}`, day: hours.get(c.id)![2] })),
      },
      updated: new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
    },
    revalidate: DAY,
  };
};
