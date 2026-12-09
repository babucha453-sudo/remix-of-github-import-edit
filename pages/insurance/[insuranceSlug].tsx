import type { GetStaticPaths, GetStaticProps } from 'next';
import { Frame } from '@/dir/chrome';
import { SEOHead } from '@/components/seo/SEOHead';
import { A, Crumbs, LinkCloud } from '@/dir/parts';
import { getIndex, getInsurers, topCities, type CityLink } from '@/dir/data';
import { DAY } from '@/dir/server';

type Props = { slug: string; name: string; cities: CityLink[] };

export default function InsurerPage({ slug, name, cities }: Props) {
  const local = `${slug.replace(/-dental$/, '')}-dentists`;
  return (
    <Frame>
      {/* Kept out of search until acceptance data is confirmed by practices. */}
      <SEOHead title={`Checking ${name} Dental Cover`} description={`What to ask your dental office and ${name} before a visit. Network status is not confirmed on this site.`} canonical={`/insurance/${slug}`} noindex />
      <div className="x-wrap">
        <div className="x-hero">
          <Crumbs items={[{ name: 'Home', href: '/' }, { name: 'Insurance', href: '/insurance' }, { name, href: `/insurance/${slug}` }]} />
          <h1 className="x-h1">{name}: <em>confirm before you book</em></h1>
          <p className="x-lead">We do not know which offices are in your {name} network. Ask {name} and the office these questions.</p>
        </div>
        <div className="x-window">
          <div className="x-tiles">
            <div className="x-tile"><h3>Is this dentist in my network?</h3><p>Give the exact plan name from your {name} card.</p></div>
            <div className="x-tile"><h3>What will I pay?</h3><p>Ask about the deductible, your share for this service and what is left of the annual maximum.</p></div>
            <div className="x-tile"><h3>Is approval needed?</h3><p>Some plans want a pre-treatment estimate for major work.</p></div>
          </div>
        </div>
        <section className="x-section">
          <h2>Offices to call, by city</h2>
          <LinkCloud items={cities.map((c) => ({ href: `${c.href}/${local}`, label: c.name, note: String(c.count) }))} />
        </section>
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
  return { props: { slug, name: plan.name, cities: topCities(index, null, 32) }, revalidate: DAY };
};
