import { PLANS, PLAN_SLUGS, planLabel } from '@/dir/insurance';
import type { GetStaticPaths, GetStaticProps } from 'next';
import { Frame } from '@/dir/chrome';
import { SEOHead } from '@/components/seo/SEOHead';
import { A, Card, Columns, Crumbs, Faq, LinkCloud, Meters, Radar, SearchBar, WeekChart } from '@/dir/parts';
import { getAllHours, getIndex, getTreatments, statsFor, topCities, cityLink, type CityLink, type Stats } from '@/dir/data';
import { DAY, searchCities } from '@/dir/server';
import { STATE_GUIDES, type StateGuide } from '@/dir/content/states';
import { SPECIALTIES, MIN_LOCAL_MATCHES, focusOf, type SpecialtyKey } from '@/dir/specialty';

type Props = {
  slug: string; name: string; abbr: string; guide: StateGuide; stats: Stats;
  top: CityLink[]; all: CityLink[];
  cities: ReturnType<typeof searchCities>; treatments: { slug: string; name: string }[];
  focus: { key: SpecialtyKey; label: string; plural: string; cities: CityLink[] }[];
};

export default function StatePage({ slug, name, abbr, guide, stats, top, all, cities, treatments, focus }: Props) {
  const n = (v: number) => v.toLocaleString('en-US');
  return (
    <Frame>
      <SEOHead title={guide.title} description={guide.description} canonical={`/${slug}`} />
      <div className="x-wrap">
        <div className="x-hero">
          <Crumbs items={[{ name: 'Home', href: '/' }, { name, href: `/${slug}` }]} />
          <h1 className="x-h1">Dentists in {name}, <em>city by city</em></h1>
          <p className="x-lead">{guide.lead}</p>
          <SearchBar cities={cities} treatments={treatments} />
        </div>

        <div className="x-window">
          <div className="x-window-head">
            <h2>{name} <em>in numbers</em></h2>
            <div className="x-chips">
              <span className="x-chip solid">{n(stats.total)} practices</span>
              <span className="x-chip solid">{all.length} cities</span>
              <span className="x-chip solid">{n(stats.claimed)} claimed</span>
            </div>
          </div>
          <div className="x-grid">
            <Card span={4} title={`Open each day in ${abbr}`} sub={`Of ${n(stats.withHours)} practices with listed hours`}>
              <WeekChart perDay={stats.perDay} />
            </Card>
            <Card span={4} title="Largest city listings" sub="Practices per city">
              <Columns items={top.slice(0, 5).map((c) => ({ label: c.name, value: c.count }))} />
            </Card>
            <Card span={4} title="Practices by focus" sub="Where the practice name states a specialty">
              <Radar items={stats.specialties.slice(0, 6)} />
            </Card>
            <Card span={7} title="Early, late and weekend care" sub={`Across ${name}`}>
              <Meters total={stats.withHours} items={[
                { label: 'Open by 8am on a weekday', value: stats.early },
                { label: 'Open until 6pm or later', value: stats.evening },
                { label: 'Open Saturday', value: stats.saturday },
                { label: 'Open Sunday', value: stats.sunday },
              ]} />
            </Card>
            <section className="x-card x-c5 x-feature">
              <div>
                <h3>Start with {top[0]?.name}</h3>
                <p>The biggest set of {name} listings: {top[0]?.count} practices, followed by {top[1]?.name} ({top[1]?.count}) and {top[2]?.name} ({top[2]?.count}).</p>
              </div>
              {top[0] && <A className="x-btn" href={top[0].href}>Dentists in {top[0].name}</A>}
            </section>
          </div>
        </div>

        <section className="x-section">
          <h2>Seeing a dentist in {name}</h2>
          <div className="x-two">
            <div className="x-prose">
              {guide.sections.map((s) => (
                <div key={s.h2}>
                  <h2>{s.h2}</h2>
                  {s.body.map((p) => <p key={p}>{p}</p>)}
                </div>
              ))}
            </div>
            <aside className="x-aside">
              {focus.map((f) => (
                <div className="x-card" key={f.key}>
                  <h3>{f.label} in {abbr}</h3>
                  <p className="x-sub">Cities with the most {f.plural}</p>
                  <div className="x-chips">
                    {f.cities.map((c) => <A key={c.href} className="x-chip solid" href={c.href}>{c.name} {c.count}</A>)}
                  </div>
                </div>
              ))}
            </aside>
          </div>
        </section>

        <section className="x-section">
          <h2>Dental insurance in {name}</h2>
          <LinkCloud items={PLAN_SLUGS.map((s) => ({ href: `/insurance/${s}/${slug}`, label: `${planLabel(s, slug, PLANS[s].name)} dentists` }))} />
        </section>

        <section className="x-section">
          <h2>All {name} cities</h2>
          <p className="x-note">The number is how many practices are listed.</p>
          <LinkCloud items={all.map((c) => ({ href: c.href, label: c.name, note: String(c.count) }))} />
        </section>

        <Faq heading={`${name} dental questions`} items={guide.faqs} />
      </div>
    </Frame>
  );
}

export const getStaticPaths: GetStaticPaths = async () => ({
  paths: Object.keys(STATE_GUIDES).map((stateSlug) => ({ params: { stateSlug } })),
  fallback: 'blocking',
});

export const getStaticProps: GetStaticProps<Props> = async ({ params }) => {
  const slug = String(params?.stateSlug);
  if (!STATE_GUIDES[slug]) return { notFound: true };
  const [index, hours, treatments] = await Promise.all([getIndex(), getAllHours(), getTreatments()]);
  const state = index.states.find((s) => s.slug === slug);
  if (!state) return { notFound: true };
  const inState = index.cities.filter((c) => c.stateSlug === slug);
  const clinics = inState.flatMap((c) => index.byCity.get(c.id) ?? []);

  const focus = (['orthodontics', 'pediatric', 'surgery'] as SpecialtyKey[]).map((key) => {
    const s = SPECIALTIES.find((x) => x.key === key)!;
    const list = inState
      .map((c) => ({ c, count: (index.byCity.get(c.id) ?? []).filter((k) => focusOf(k).includes(key)).length }))
      .filter((x) => x.count >= MIN_LOCAL_MATCHES)
      .sort((a, b) => b.count - a.count)
      .slice(0, 6)
      .map((x) => ({ ...cityLink(index, x.c), count: x.count }));
    const treatment = key === 'orthodontics' ? 'braces' : key === 'pediatric' ? 'pediatric-dentistry' : 'dental-implants';
    return { key, label: s.label, plural: s.plural, cities: list.map((l) => ({ ...l, href: `${l.href}/${treatment}` })) };
  }).filter((f) => f.cities.length);

  return {
    props: {
      slug, name: state.name, abbr: state.abbr, guide: STATE_GUIDES[slug],
      stats: statsFor(clinics, hours),
      top: topCities(index, slug, 6),
      all: inState.map((c) => cityLink(index, c)).filter((c) => c.count > 0).sort((a, b) => a.name.localeCompare(b.name)),
      cities: searchCities(index).filter((c) => c.value.startsWith(`${slug}/`)),
      treatments, focus,
    },
    revalidate: DAY,
  };
};
