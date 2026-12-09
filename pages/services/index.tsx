import type { GetStaticProps } from 'next';
import { Frame } from '@/dir/chrome';
import { SEOHead } from '@/components/seo/SEOHead';
import { A, Crumbs, Faq, JsonLd, SearchBar, SITE } from '@/dir/parts';
import { getIndex, getTreatments } from '@/dir/data';
import { DAY, searchCities } from '@/dir/server';
import { GUIDES } from '@/dir/content/guides';

const GROUPS: { title: string; note: string; slugs: string[] }[] = [
  { title: 'Check-ups and prevention', note: 'The visits that catch problems early.', slugs: ['general-dentistry', 'dental-checkup', 'teeth-cleaning', 'dental-x-rays', 'fluoride-treatment', 'dental-sealants', 'night-guards', 'sports-mouthguards'] },
  { title: 'Repairing teeth', note: 'For decay, cracks and infection.', slugs: ['dental-fillings', 'inlays-onlays', 'dental-crowns', 'root-canal-treatment', 'emergency-dental-care', 'laser-dentistry'] },
  { title: 'Replacing teeth', note: 'From one missing tooth to a full arch.', slugs: ['dental-implants', 'all-on-4-implants', 'bone-grafting', 'dental-bridges', 'dentures', 'full-mouth-reconstruction'] },
  { title: 'Appearance and alignment', note: 'Color, shape and position.', slugs: ['cosmetic-dentistry', 'teeth-whitening', 'dental-bonding', 'dental-veneers', 'smile-makeover', 'gum-contouring', 'braces', 'invisalign'] },
  { title: 'Gums, surgery and comfort', note: 'Specialist care, children and anxious patients.', slugs: ['gum-treatment', 'deep-cleaning', 'tooth-extraction', 'wisdom-teeth-removal', 'tmj-treatment', 'sedation-dentistry', 'pediatric-dentistry'] },
];

type Props = {
  groups: { title: string; note: string; items: { slug: string; name: string; tagline: string }[] }[];
  cities: ReturnType<typeof searchCities>; treatments: { slug: string; name: string }[];
};

export default function ServicesPage({ groups, cities, treatments }: Props) {
  const total = groups.reduce((n, g) => n + g.items.length, 0);
  return (
    <Frame>
      <SEOHead title="Dental Treatments Explained, A to Z" description={`Plain-language guides to ${total} dental treatments: what happens, how many visits, what to ask, and where to find a practice near you.`} canonical="/services" />
      <JsonLd id="list" data={{
        '@context': 'https://schema.org', '@type': 'ItemList', name: 'Dental treatments',
        itemListElement: groups.flatMap((g) => g.items).map((t, i) => ({ '@type': 'ListItem', position: i + 1, name: t.name, url: `${SITE}/services/${t.slug}` })),
      }} />
      <div className="x-wrap">
        <div className="x-hero">
          <Crumbs items={[{ name: 'Home', href: '/' }, { name: 'Treatments', href: '/services' }]} />
          <h1 className="x-h1">Dental treatments, <em>explained before you sit down</em></h1>
          <p className="x-lead">Pick a treatment to see what it involves and what to ask, then search for a practice in your city.</p>
          <SearchBar cities={cities} treatments={treatments} />
        </div>
        <div className="x-window">
          {groups.map((g) => (
            <section key={g.title} style={{ marginBottom: 24 }}>
              <div className="x-window-head">
                <h2>{g.title}</h2>
                <span className="x-chip solid">{g.note}</span>
              </div>
              <div className="x-tiles">
                {g.items.map((t) => (
                  <A key={t.slug} className="x-tile" href={`/services/${t.slug}`}>
                    <h3>{t.name}</h3>
                    <p>{t.tagline}</p>
                  </A>
                ))}
              </div>
            </section>
          ))}
        </div>

        <section className="x-section x-prose">
          <h2>Not sure which treatment you need?</h2>
          <p>Start with an examination rather than a procedure. A <A href="/services/dental-checkup">check-up</A> with any <A href="/services/general-dentistry">general dentist</A> shows what is actually wrong, what can wait and whether a specialist should be involved.</p>
          <h3>If something hurts</h3>
          <p>Pain, swelling, a broken tooth or a knocked-out tooth should not wait for a routine slot. Read the <A href="/services/emergency-dental-care">urgent care guide</A> and phone a practice the same day.</p>
          <h3>If a tooth is damaged or missing</h3>
          <p>Compare <A href="/services/dental-fillings">fillings</A>, <A href="/services/inlays-onlays">inlays and onlays</A> and <A href="/services/dental-crowns">crowns</A> for a damaged tooth. For a gap, the usual choices are an <A href="/services/dental-implants">implant</A>, a <A href="/services/dental-bridges">bridge</A> or a <A href="/services/dentures">denture</A>.</p>
          <h3>If you want to change how your smile looks</h3>
          <p>Ask about the least invasive option first. <A href="/services/teeth-whitening">Whitening</A> changes color, <A href="/services/dental-bonding">bonding</A> repairs small chips, <A href="/services/dental-veneers">veneers</A> cover the front surface, and <A href="/services/braces">braces</A> or <A href="/services/invisalign">clear aligners</A> move teeth.</p>
        </section>

        <Faq heading="Choosing treatment" items={[
          { q: 'Do I need a referral to see a dental specialist?', a: 'Often not, but some insurance plans, especially dental HMOs, require one. Check your plan before booking.' },
          { q: 'Can I get a second opinion?', a: 'Yes. Ask for your X-rays and the written treatment plan, and take them to another dentist before agreeing to major work.' },
          { q: 'Should I agree to everything in one plan?', a: 'Ask which items are urgent, which can wait, and what happens if you wait. Treatment can often be spread over more than one benefit year.' },
        ]} />
      </div>
    </Frame>
  );
}

export const getStaticProps: GetStaticProps<Props> = async () => {
  const [index, treatments] = await Promise.all([getIndex(), getTreatments()]);
  return {
    props: {
      groups: GROUPS.map((g) => ({
        title: g.title, note: g.note,
        items: g.slugs.filter((s) => GUIDES[s]).map((s) => ({ slug: s, name: GUIDES[s].name, tagline: GUIDES[s].tagline })),
      })),
      cities: searchCities(index), treatments,
    },
    revalidate: DAY,
  };
};
