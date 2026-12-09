import type { GetStaticProps } from 'next';
import { Frame } from '@/dir/chrome';
import { SEOHead } from '@/components/seo/SEOHead';
import { A, Faq, JsonLd, LinkCloud, SearchBar, SITE } from '@/dir/parts';
import { db, getAllHours, getIndex, getTreatments, statsFor, topCities, type CityLink } from '@/dir/data';
import { DAY, searchCities } from '@/dir/server';
import { focusOf, isRankingList, MIN_LOCAL_MATCHES, MIN_WEEKEND_FOR_EMERGENCY, type SpecialtyKey } from '@/dir/specialty';
import { CITY_PLANS, PLANS, PLAN_SLUGS, STATE_PROGRAMS } from '@/dir/insurance';

type Props = {
  totals: { practices: number; cities: number; saturday: number; sunday: number; evening: number };
  cities: ReturnType<typeof searchCities>;
  treatments: { slug: string; name: string }[];
  states: { slug: string; name: string; practices: number; cityCount: number; top: CityLink[] }[];
  searches: { heading: string; links: { href: string; label: string; note: string }[] }[];
  posts: { slug: string; title: string; excerpt: string | null }[];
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

export default function Home({ totals, cities, treatments, states, searches, posts, updated }: Props) {
  const n = (v: number) => v.toLocaleString('en-US');
  const plans = PLAN_SLUGS.map((slug) => ({ slug, name: PLANS[slug].name }));
  return (
    <Frame>
      <SEOHead
        title="Find a Dentist Near You in CA, MA, CT & NJ | AppointPanda"
        description={`Search ${n(totals.practices)} dentists by city, treatment or dental insurance. See opening hours, weekend and evening times, then call or request an appointment.`}
        canonical="/"
      />
      <JsonLd id="org" data={{ '@context': 'https://schema.org', '@type': 'WebSite', name: 'AppointPanda USA', alternateName: 'AppointPanda', url: `${SITE}/` }} />

      <div className="x-wrap">
        <div className="x-hero x-home">
          <h1 className="x-h1">Find a dentist near you <em>in CA, MA, CT and NJ</em></h1>
          <p className="x-lead">Search California, Massachusetts, Connecticut and New Jersey by city, treatment or insurance. Compare addresses and opening hours, then call the office or ask for an appointment.</p>
          <SearchBar cities={cities} treatments={treatments} plans={plans.filter((p) => CITY_PLANS.includes(p.slug))} />
          <div className="x-chips" style={{ marginTop: 16 }}>
            <A className="x-chip solid" href="/find-a-dentist">Search by name or ZIP</A>
            <A className="x-chip solid" href="/emergency-dentist">Emergency dentist</A>
            <A className="x-chip solid" href="/services/pediatric-dentistry">Children’s dentist</A>
            <A className="x-chip solid" href="/services/braces">Orthodontist</A>
            <A className="x-chip solid" href="/insurance">Dental insurance help</A>
          </div>
          <dl className="x-facts">
            <div><dt>Dental practices</dt><dd>{n(totals.practices)}</dd></div>
            <div><dt>Cities and towns</dt><dd>{n(totals.cities)}</dd></div>
            <div><dt>Open Saturday</dt><dd>{n(totals.saturday)}</dd></div>
            <div><dt>Open to 6pm or later</dt><dd>{n(totals.evening)}</dd></div>
          </dl>
        </div>

        <section className="x-section">
          <h2>Find dentists by city</h2>
          <p className="x-note">Every city page has its own practice list, opening hours, ZIP codes and nearby towns.</p>
          <div className="x-tiles x-states">
            {states.map((s) => (
              <div className="x-tile" key={s.slug}>
                <h3><A href={`/${s.slug}`}>Dentists in {s.name}</A></h3>
                <p>{n(s.practices)} practices in {s.cityCount} cities</p>
                <ul>
                  {s.top.map((c) => <li key={c.href}><A href={c.href}>{c.name}</A><span>{c.count}</span></li>)}
                </ul>
                <A className="x-more" href={`/${s.slug}`}>All {s.name} cities →</A>
              </div>
            ))}
          </div>
        </section>

        <section className="x-section">
          <h2>Popular dentist searches</h2>
          <p className="x-note">Cities where several practices share a focus, going by name or registered specialty.</p>
          {searches.map((s) => (
            <div key={s.heading} style={{ marginBottom: 20 }}>
              <h3 className="x-sub-h">{s.heading}</h3>
              <LinkCloud items={s.links} />
            </div>
          ))}
        </section>

        <section className="x-section">
          <h2>Find a dentist by insurance</h2>
          <p className="x-note">Pick your plan to see how to check which dentists are in network. We do not guess which offices accept it.</p>
          <LinkCloud items={plans.map((p) => ({ href: `/insurance/${p.slug}`, label: `${p.name} dentists` }))} />
          <h3 className="x-sub-h" style={{ marginTop: 20 }}>State dental programs</h3>
          <LinkCloud items={states.map((s) => ({ href: `/insurance/medicaid/${s.slug}`, label: `${STATE_PROGRAMS[s.slug]} dentists`, note: s.name }))} />
        </section>

        <section className="x-section">
          <h2>Understand a treatment before you book</h2>
          <p className="x-note">Plain-language guides: what happens, how long it takes and what to ask.</p>
          <div className="x-tiles x-pair">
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
          <h2>How to book a dentist</h2>
          <div className="x-tiles">
            <div className="x-tile"><div className="x-num">1</div><h3>Pick a city and a need</h3><p>Search near home or work, with or without a treatment or plan.</p></div>
            <div className="x-tile"><div className="x-num">2</div><h3>Compare real details</h3><p>Address, phone, opening hours and whether the practice manages its own listing.</p></div>
            <div className="x-tile"><div className="x-num">3</div><h3>Call or send a request</h3><p>A request is not a confirmed time until the practice replies.</p></div>
            <div className="x-tile"><div className="x-num">4</div><h3>Confirm your cover</h3><p>Ask the office and your insurer about your plan before the appointment.</p></div>
          </div>
        </section>

        {posts.length > 0 && (
          <section className="x-section">
            <h2>Dental health guides</h2>
            <div className="x-tiles x-clamp">
              {posts.map((p) => (
                <A key={p.slug} className="x-tile" href={`/blog/${p.slug}`}><h3>{p.title}</h3>{p.excerpt && <p>{p.excerpt}</p>}</A>
              ))}
            </div>
            <p style={{ marginTop: 14 }}><A className="x-btn ghost" href="/blog">All guides</A></p>
          </section>
        )}

        <section className="x-section x-band">
          <div>
            <h2>Run a dental practice?</h2>
            <p>Claim your listing to correct your details, set your hours and receive appointment requests.</p>
          </div>
          <A className="x-btn" href="/claim-profile">Claim your listing</A>
        </section>

        <Faq heading="Questions about finding a dentist" items={[
          { q: 'How do I find a dentist near me?', a: 'Choose your city in the search box, or type your ZIP code or street on the Find a Dentist page. Each city page shows nearby towns with their distance.' },
          { q: 'How do I find a dentist that takes my insurance?', a: 'Start with your insurer’s own directory, then call the office to confirm your exact plan. Our insurance pages link to the official directories for the main plans and state programs.' },
          { q: 'How do I find a dentist open on Saturday?', a: `Open a city page and choose “Open Saturday”. ${n(totals.saturday)} listed practices show Saturday hours and ${n(totals.sunday)} show Sunday hours.` },
          { q: 'Where do the listings come from?', a: 'They are compiled from public business information, including the US national provider registry and OpenStreetMap. Practices can claim a listing to correct and manage it. A listing that says "Not yet claimed" has not been confirmed by the practice.' },
          { q: 'Does it cost anything to search?', a: 'No. Searching and contacting a practice are free for patients.' },
          { q: 'How current are the opening hours?', a: `Hours come from the listing and can be out of date, especially around holidays. This page was last rebuilt on ${updated}. Call before you travel.` },
        ]} />
      </div>
    </Frame>
  );
}

export const getStaticProps: GetStaticProps<Props> = async () => {
  const [index, hours, treatments, blog] = await Promise.all([
    getIndex(), getAllHours(), getTreatments(),
    db('blog_posts?select=slug,title,excerpt&status=eq.published&order=published_at.desc&limit=30'),
  ]);
  const stats = statsFor(index.clinics, hours);

  const top = (count: (id: string) => number, min: number, path: string) => index.cities
    .map((c) => ({ c, count: count(c.id) }))
    .filter((x) => x.count >= min)
    .sort((a, b) => b.count - a.count)
    .slice(0, 6)
    .map((x) => ({ href: `/${x.c.stateSlug}/${x.c.slug}/${path}`, label: x.c.name, note: String(x.count) }));
  const focused = (key: SpecialtyKey) => (id: string) => (index.byCity.get(id) ?? []).filter((c) => focusOf(c).includes(key)).length;
  const weekend = (id: string) => (index.byCity.get(id) ?? []).filter((c) => hours.get(c.id)?.[6] || hours.get(c.id)?.[0]).length;

  return {
    props: {
      totals: { practices: stats.total, cities: index.byCity.size, saturday: stats.saturday, sunday: stats.sunday, evening: stats.evening },
      cities: searchCities(index),
      treatments,
      states: index.states.map((s) => ({
        slug: s.slug, name: s.name,
        practices: index.cities.filter((c) => c.stateSlug === s.slug).reduce((sum, c) => sum + (index.byCity.get(c.id)?.length ?? 0), 0),
        cityCount: index.cities.filter((c) => c.stateSlug === s.slug && index.byCity.has(c.id)).length,
        top: topCities(index, s.slug, 6),
      })),
      searches: [
        { heading: 'Orthodontists and braces', links: top(focused('orthodontics'), MIN_LOCAL_MATCHES, 'braces') },
        { heading: 'Pediatric dentists', links: top(focused('pediatric'), MIN_LOCAL_MATCHES, 'pediatric-dentistry') },
        { heading: 'Oral surgeons and dental implants', links: top(focused('surgery'), MIN_LOCAL_MATCHES, 'dental-implants') },
        { heading: 'Weekend and emergency dentists', links: top(weekend, MIN_WEEKEND_FOR_EMERGENCY, 'emergency-dental-care') },
      ].filter((s) => s.links.length),
      posts: (blog as any[]).filter((p) => !isRankingList(p.title)).slice(0, 4),
      updated: new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
    },
    revalidate: DAY,
  };
};
