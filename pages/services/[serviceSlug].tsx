import type { GetStaticPaths, GetStaticProps } from 'next';
import { Frame } from '@/dir/chrome';
import { SEOHead } from '@/components/seo/SEOHead';
import { A, Card, Crumbs, Faq, JsonLd, LinkCloud, SearchBar, SITE } from '@/dir/parts';
import { cityLink, getIndex, getTreatments, topCities, type CityLink } from '@/dir/data';
import { DAY, searchCities } from '@/dir/server';
import { GUIDES, type Guide } from '@/dir/content/guides';
import { MIN_LOCAL_MATCHES, SPECIALTIES, specialtyOf, TREATMENT_ALIASES, TREATMENT_SPECIALTY } from '@/dir/specialty';

type Props = {
  slug: string; guide: Guide;
  related: { slug: string; name: string; tagline: string }[];
  places: { heading: string; note: string; cities: CityLink[] };
  cities: ReturnType<typeof searchCities>; treatments: { slug: string; name: string }[];
};

export default function TreatmentPage({ slug, guide, related, places, cities, treatments }: Props) {
  return (
    <Frame>
      <SEOHead title={guide.metaTitle} description={guide.metaDescription} canonical={`/services/${slug}`} />
      <JsonLd id="page" data={{
        '@context': 'https://schema.org', '@type': 'MedicalWebPage', name: guide.name, url: `${SITE}/services/${slug}`,
        about: { '@type': 'MedicalProcedure', name: guide.name }, description: guide.summary,
      }} />
      <div className="x-wrap">
        <div className="x-hero">
          <Crumbs items={[{ name: 'Home', href: '/' }, { name: 'Treatments', href: '/services' }, { name: guide.name, href: `/services/${slug}` }]} />
          <h1 className="x-h1">{guide.name}: <em>{guide.tagline}</em></h1>
          <p className="x-lead">{guide.summary}</p>
          <SearchBar cities={cities} treatments={treatments} treatment={slug} />
        </div>

        <div className="x-window">
          <div className="x-window-head">
            <h2>{guide.name}, <em>step by step</em></h2>
            <a className="x-suggest" href="#guide">Read the full guide <i aria-hidden="true">↓</i></a>
          </div>
          <div className="x-grid">
            {guide.facts.map((f) => (
              <Card key={f.label} span={4}>
                <div className="x-big" style={{ fontSize: 'clamp(30px, 3.4vw, 44px)' }}>{f.value}</div>
                <p className="x-sub" style={{ margin: '8px 0 0' }}>{f.label}</p>
              </Card>
            ))}
            <Card span={8} title="What happens" sub="The usual order; your dentist may do it differently">
              <ol className="x-steps">
                {guide.steps.map((s) => <li key={s.title}><span><strong>{s.title}.</strong> {s.text}</span></li>)}
              </ol>
            </Card>
            <section className="x-card x-c4 x-feature">
              <div>
                <h3>Who does it</h3>
                <p>{guide.provider}</p>
              </div>
              {places.cities[0] && <A className="x-btn" href={places.cities[0].href}>Start in {places.cities[0].name}</A>}
            </section>
          </div>
        </div>

        <section className="x-section" id="guide">
          <div className="x-two">
            <article className="x-prose">
              {guide.intro.map((p) => <p key={p}>{p}</p>)}
              {guide.sections.map((s) => (
                <div key={s.h2}>
                  <h2>{s.h2}</h2>
                  {s.body.map((p) => <p key={p}>{p}</p>)}
                  {s.list && s.list.length > 0 && <ul>{s.list.map((li) => <li key={li}>{li}</li>)}</ul>}
                </div>
              ))}
              <p style={{ fontSize: 13, color: '#667085', marginTop: 28 }}>This is general information, not a diagnosis. A dentist who examines you can say what applies to your teeth.</p>
            </article>
            <aside className="x-aside">
              <div className="x-card">
                <h3>Questions to take with you</h3>
                <ul style={{ listStyle: 'disc', paddingLeft: 18, marginTop: 10, display: 'grid', gap: 8, fontSize: 14 }}>
                  {guide.questions.map((q) => <li key={q}>{q}</li>)}
                </ul>
              </div>
              <div className="x-card">
                <h3>Related treatments</h3>
                <div style={{ display: 'grid', gap: 10, marginTop: 10 }}>
                  {related.map((r) => (
                    <A key={r.slug} href={`/services/${r.slug}`}>
                      <strong>{r.name}</strong>
                      <span style={{ display: 'block', fontSize: 13, color: '#667085' }}>{r.tagline}</span>
                    </A>
                  ))}
                </div>
              </div>
            </aside>
          </div>
        </section>

        <Faq heading={`${guide.name}: common questions`} items={guide.faqs} />

        {places.cities.length > 0 && (
          <section className="x-section">
            <h2>{places.heading}</h2>
            <p className="x-note">{places.note}</p>
            <LinkCloud items={places.cities.map((c) => ({ href: c.href, label: `${guide.name} in ${c.name}`, note: String(c.count) }))} />
          </section>
        )}
      </div>
    </Frame>
  );
}

export const getStaticPaths: GetStaticPaths = async () => ({
  paths: Object.keys(GUIDES).map((serviceSlug) => ({ params: { serviceSlug } })),
  fallback: 'blocking',
});

export const getStaticProps: GetStaticProps<Props> = async ({ params }) => {
  const slug = String(params?.serviceSlug);
  if (TREATMENT_ALIASES[slug]) return { redirect: { destination: `/services/${TREATMENT_ALIASES[slug]}`, permanent: true } };
  const guide = GUIDES[slug];
  if (!guide) return { notFound: true, revalidate: DAY };
  const [index, treatments] = await Promise.all([getIndex(), getTreatments()]);

  const key = TREATMENT_SPECIALTY[slug];
  let places: Props['places'];
  if (key) {
    const s = SPECIALTIES.find((x) => x.key === key)!;
    const list = index.cities
      .map((c) => ({ c, count: (index.byCity.get(c.id) ?? []).filter((k) => specialtyOf(k.name).includes(key)).length }))
      .filter((x) => x.count >= MIN_LOCAL_MATCHES)
      .sort((a, b) => b.count - a.count)
      .slice(0, 24)
      .map((x) => ({ ...cityLink(index, x.c), href: `/${x.c.stateSlug}/${x.c.slug}/${slug}`, count: x.count }));
    places = { heading: `Where to look for ${guide.name.toLowerCase()}`, note: `Cities with the most ${s.plural}, counted from practice names.`, cities: list };
  } else {
    places = {
      heading: `Find a practice for ${guide.name.toLowerCase()}`,
      note: 'The cities with the most listed practices. Call to confirm a practice offers this treatment.',
      cities: topCities(index, null, 16).map((c) => ({ ...c, href: `${c.href}/${slug}` })),
    };
  }

  return {
    props: {
      slug, guide, places, treatments,
      related: guide.related.filter((r) => GUIDES[r]).map((r) => ({ slug: r, name: GUIDES[r].name, tagline: GUIDES[r].tagline })),
      cities: searchCities(index),
    },
    revalidate: DAY,
  };
};
