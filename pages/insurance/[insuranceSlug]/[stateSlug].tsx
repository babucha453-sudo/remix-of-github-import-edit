import type { GetStaticPaths, GetStaticProps } from 'next';
import { Frame } from '@/dir/chrome';
import { SEOHead } from '@/components/seo/SEOHead';
import { A, Crumbs, Faq, LinkCloud } from '@/dir/parts';
import { getAllHours, getIndex, statsFor, topCities, type CityLink, type Stats } from '@/dir/data';
import { DAY } from '@/dir/server';
import { CITY_PLANS, PLANS, PLAN_CITIES_PER_STATE, PLAN_SLUGS, cityPlanSlug, planLabel } from '@/dir/insurance';

type Props = { slug: string; stateSlug: string; stateName: string; abbr: string; stats: Stats; cities: CityLink[] };

export default function InsurerStatePage({ slug, stateSlug, stateName, abbr, stats, cities }: Props) {
  const n = (v: number) => v.toLocaleString('en-US');
  const plan = PLANS[slug];
  const local = plan.states[stateSlug];
  const medicare = slug === 'medicare';
  const label = planLabel(slug, stateSlug, plan.name);
  const path = `/insurance/${slug}/${stateSlug}`;
  const title = medicare ? `Medicare Dental Coverage in ${stateName}` : `${label} Dentists in ${stateName}: How to Find One`;
  return (
    <Frame>
      <SEOHead
        title={title}
        description={medicare ? `What Medicare covers for dental care in ${stateName}, where to get free counselling, and dental offices to call.` : `Find a ${label} dentist in ${stateName}: ${local.title}, the official directory, and dental offices in ${cities.slice(0, 3).map((c) => c.name).join(', ')}.`}
        canonical={path}
      />
      <div className="x-wrap">
        <div className="x-hero">
          <Crumbs items={[{ name: 'Home', href: '/' }, { name: 'Insurance', href: '/insurance' }, { name: plan.name, href: `/insurance/${slug}` }, { name: stateName, href: path }]} />
          <h1 className="x-h1">{medicare ? 'Medicare and dental care in' : `${label} dentists in`} <em>{stateName}</em></h1>
          <p className="x-lead">{local.body}</p>
          <div className="x-chips">
            <a className="x-btn" href={local.directory} rel="nofollow noopener" target="_blank">{medicare ? 'Official help' : 'Official dentist directory'}</a>
            {local.phone && <a className="x-btn ghost" href={`tel:${local.phone.replace(/[^\d+]/g, '')}`}>Call {local.phone}</a>}
          </div>
        </div>

        <div className="x-window">
          <div className="x-window-head"><h2>Three steps <em>to a confirmed answer</em></h2></div>
          <div className="x-tiles">
            <div className="x-tile"><div className="x-num">1</div><h3>Search the official list</h3><p>Use the {local.title} link above and pick your plan name exactly as it appears on your card.</p></div>
            <div className="x-tile"><div className="x-num">2</div><h3>Call the office</h3><p>Directories lag behind. Ask whether the dentist you will see is in network today and taking new patients.</p></div>
            <div className="x-tile"><div className="x-num">3</div><h3>Get the cost first</h3><p>Ask for a written estimate before crowns, root canals, dentures, implants or braces.</p></div>
          </div>
        </div>

        <section className="x-section">
          <h2>{medicare ? 'Dental offices' : `${label} dentists`}: where to look in {stateName}</h2>
          <p className="x-note">{n(stats.total)} dental practices are listed in {stateName}. We have not confirmed which of them take {label}.</p>
          <div className="x-prose">
            <p>Opening hours are on record for {n(stats.withHours)} of them: {n(stats.saturday)} open on Saturday, {n(stats.sunday)} on Sunday, {n(stats.evening)} stay open to 6pm or later on a weekday and {n(stats.early)} start by 8am. If time off work is the problem, filter your city page by those hours first, then check which of those offices are in your network.</p>
            <p>The largest groups of listings are in {cities.slice(0, 5).map((c) => `${c.name} (${c.count})`).join(', ')}.</p>
          </div>
          <LinkCloud items={cities.map((c) => ({ href: CITY_PLANS.includes(slug) ? `${c.href}/${cityPlanSlug(slug)}` : c.href, label: c.name, note: String(c.count) }))} />
        </section>

        <section className="x-section">
          <h2>Other dental plans in {abbr}</h2>
          <LinkCloud items={PLAN_SLUGS.filter((s) => s !== slug).map((s) => ({ href: `/insurance/${s}/${stateSlug}`, label: planLabel(s, stateSlug, PLANS[s].name) }))} />
        </section>

        <Faq heading={`${label} in ${stateName}: questions`} items={[
          { q: medicare ? `Where can I get Medicare advice in ${stateName}?` : `Where is the official list of ${label} dentists?`, a: `${local.title}: use the official link on this page${local.phone ? ` or call ${local.phone}` : ''}.` },
          plan.questions[['ca', 'ma', 'ct', 'nj'].indexOf(stateSlug) % plan.questions.length],
        ]} />
        <p style={{ marginTop: 24 }}><A className="x-btn ghost" href={`/${stateSlug}`}>All dentists in {stateName}</A></p>
      </div>
    </Frame>
  );
}

export const getStaticPaths: GetStaticPaths = async () => ({ paths: [], fallback: 'blocking' });

export const getStaticProps: GetStaticProps<Props> = async ({ params }) => {
  const slug = String(params?.insuranceSlug);
  const stateSlug = String(params?.stateSlug);
  const [index, hours] = await Promise.all([getIndex(), getAllHours()]);
  const state = index.states.find((s) => s.slug === stateSlug);
  if (!state || !PLANS[slug]?.states[stateSlug]) return { notFound: true, revalidate: DAY };
  return {
    props: {
      slug, stateSlug, stateName: state.name, abbr: state.abbr,
      stats: statsFor(index.cities.filter((c) => c.stateSlug === stateSlug).flatMap((c) => index.byCity.get(c.id) ?? []), hours),
      cities: topCities(index, stateSlug, PLAN_CITIES_PER_STATE),
    },
    revalidate: DAY,
  };
};
