import type { GetStaticPaths, GetStaticProps } from 'next';
import { Frame } from '@/dir/chrome';
import { SEOHead } from '@/components/seo/SEOHead';
import { A, Crumbs, Faq, LinkCloud } from '@/dir/parts';
import { getIndex, getInsurers, topCities } from '@/dir/data';
import { DAY } from '@/dir/server';
import { CITY_PLANS, PLANS, cityPlanSlug, planLabel } from '@/dir/insurance';

type Props = { slug: string; name: string; states: { slug: string; name: string; cities: { href: string; name: string; count: number }[] }[] };

export default function InsurerPage({ slug, name, states }: Props) {
  const plan = PLANS[slug];
  const medicare = slug === 'medicare';
  const title = !plan ? `Checking ${name} Dental Cover` : medicare ? 'Does Medicare Cover Dentists? Dental Coverage Explained' : `${plan.name} Dentists: How to Find One in Network`;
  return (
    <Frame>
      {/* Plans without checked content stay out of search. */}
      <SEOHead
        title={title}
        description={plan ? `${plan.name} dental coverage: how the networks work, the official dentist directory and what to ask, with guidance for CA, MA, CT and NJ.` : `What to ask your dental office and ${name} before a visit. Network status is not confirmed on this site.`}
        canonical={`/insurance/${slug}`}
        noindex={!plan}
      />
      <div className="x-wrap">
        <div className="x-hero">
          <Crumbs items={[{ name: 'Home', href: '/' }, { name: 'Insurance', href: '/insurance' }, { name, href: `/insurance/${slug}` }]} />
          <h1 className="x-h1">{medicare ? 'Medicare and dentists' : `${name} dentists`}: <em>{medicare ? 'what is covered' : 'how to find one in network'}</em></h1>
          <p className="x-lead">{plan?.about ?? `We do not know which offices are in your ${name} network. Ask ${name} and the office these questions.`}</p>
          {plan && (
            <div className="x-chips">
              <a className="x-btn" href={plan.directory} rel="nofollow noopener" target="_blank">Official {name} directory</a>
              {plan.networks.map((n) => <span key={n} className="x-chip">{n}</span>)}
            </div>
          )}
        </div>

        {plan && (
          <section className="x-section">
            <h2>{medicare ? 'Medicare dental help' : `${name} dentists`} by state</h2>
            <div className="x-tiles">
              {states.map((s) => (
                <A key={s.slug} className="x-tile" href={`/insurance/${slug}/${s.slug}`}>
                  <h3>{planLabel(slug, s.slug, name)} in {s.name}</h3>
                  <p>{plan.states[s.slug]?.title}</p>
                </A>
              ))}
            </div>
          </section>
        )}

        <div className="x-window">
          <div className="x-window-head"><h2>Before you book <em>with {name}</em></h2></div>
          <div className="x-tiles">
            <div className="x-tile"><h3>Is this dentist in my network?</h3><p>Give the office the exact plan name from your {name} card, not just the company name.</p></div>
            <div className="x-tile"><h3>What will I pay?</h3><p>Ask about the deductible, your share for this service and what is left of any annual maximum.</p></div>
            <div className="x-tile"><h3>Is approval needed?</h3><p>Some plans want a pre-treatment estimate or prior authorisation for major work.</p></div>
          </div>
        </div>

        <section className="x-section">
          <h2>Dental offices to call, by city</h2>
          {states.map((s) => (
            <div key={s.slug} style={{ marginBottom: 18 }}>
              <h3 className="x-sub-h">{s.name}</h3>
              <LinkCloud items={s.cities.map((c) => ({ href: CITY_PLANS.includes(slug) ? `${c.href}/${cityPlanSlug(slug)}` : c.href, label: c.name, note: String(c.count) }))} />
            </div>
          ))}
        </section>

        {plan && <Faq heading={`${name} dental questions`} items={plan.questions} />}
        <p style={{ marginTop: 24 }}><A className="x-btn ghost" href="/insurance">All plans</A></p>
      </div>
    </Frame>
  );
}

export const getStaticPaths: GetStaticPaths = async () => ({ paths: [], fallback: 'blocking' });

export const getStaticProps: GetStaticProps<Props> = async ({ params }) => {
  const slug = String(params?.insuranceSlug);
  const [insurers, index] = await Promise.all([getInsurers(), getIndex()]);
  const plan = insurers.find((i) => i.slug === slug);
  if (!plan) return { notFound: true, revalidate: DAY };
  return {
    props: {
      slug, name: PLANS[slug]?.name ?? plan.name,
      states: index.states.map((s) => ({ slug: s.slug, name: s.name, cities: topCities(index, s.slug, 10) })),
    },
    revalidate: DAY,
  };
};
