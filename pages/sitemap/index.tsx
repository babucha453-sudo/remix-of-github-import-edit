import type { GetStaticProps } from 'next';
import { Frame } from '@/dir/chrome';
import { SEOHead } from '@/components/seo/SEOHead';
import { A, Crumbs, LinkCloud } from '@/dir/parts';
import { cityLink, getIndex, getTreatments, type CityLink } from '@/dir/data';
import { DAY } from '@/dir/server';
import { PLANS, PLAN_SLUGS, STATE_PROGRAMS } from '@/dir/insurance';

type Props = { total: number; treatments: { slug: string; name: string }[]; states: { slug: string; name: string; cities: CityLink[] }[] };

const MAIN = [
  ['/find-a-dentist', 'Find a dentist'], ['/emergency-dentist', 'Emergency dentist'], ['/services', 'Dental treatments'], ['/insurance', 'Dental insurance'],
  ['/blog', 'Dental guides'], ['/tools/dental-cost-calculator', 'Cost calculator'], ['/tools/insurance-checker', 'Insurance checker'], ['/how-it-works', 'How it works'],
  ['/about', 'About'], ['/faq', 'FAQ'], ['/contact', 'Contact'], ['/pricing', 'Pricing'], ['/list-your-practice', 'List your practice'], ['/privacy', 'Privacy'], ['/terms', 'Terms'],
];

export default function SiteDirectory({ total, treatments, states }: Props) {
  return (
    <Frame>
      <SEOHead title="Site Directory: Every City, Treatment and Insurance Page" description="Browse every city, dental treatment and insurance page on AppointPanda USA for California, Massachusetts, Connecticut and New Jersey." canonical="/sitemap" />
      <div className="x-wrap">
        <div className="x-hero">
          <Crumbs items={[{ name: 'Home', href: '/' }, { name: 'Site directory', href: '/sitemap' }]} />
          <h1 className="x-h1">Site directory</h1>
          <p className="x-lead">Every city, treatment and insurance page in one place, covering {total.toLocaleString('en-US')} dental practices.</p>
        </div>
        <section className="x-section">
          <h2>Main pages</h2>
          <LinkCloud items={MAIN.map(([href, label]) => ({ href, label }))} />
        </section>
        <section className="x-section">
          <h2>Dental treatments</h2>
          <LinkCloud items={treatments.map((t) => ({ href: `/services/${t.slug}`, label: t.name }))} />
        </section>
        <section className="x-section">
          <h2>Dental insurance</h2>
          <LinkCloud items={[
            ...PLAN_SLUGS.map((s) => ({ href: `/insurance/${s}`, label: PLANS[s].name })),
            ...Object.entries(STATE_PROGRAMS).map(([s, name]) => ({ href: `/insurance/medicaid/${s}`, label: name })),
          ]} />
        </section>
        {states.map((s) => (
          <section className="x-section" key={s.slug}>
            <h2><A href={`/${s.slug}`}>Dentists in {s.name}</A></h2>
            <LinkCloud items={s.cities.map((c) => ({ href: c.href, label: c.name, note: String(c.count) }))} />
          </section>
        ))}
      </div>
    </Frame>
  );
}

export const getStaticProps: GetStaticProps<Props> = async () => {
  const [index, treatments] = await Promise.all([getIndex(), getTreatments()]);
  return {
    props: {
      total: index.clinics.length,
      treatments,
      states: index.states.map((s) => ({
        slug: s.slug, name: s.name,
        cities: index.cities.filter((c) => c.stateSlug === s.slug).map((c) => cityLink(index, c)).filter((c) => c.count > 0).sort((a, b) => a.name.localeCompare(b.name)),
      })),
    },
    revalidate: DAY,
  };
};
