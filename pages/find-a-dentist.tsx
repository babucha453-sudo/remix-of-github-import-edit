import type { GetStaticProps } from 'next';
import { useEffect, useState } from 'react';
import { Frame } from '@/dir/chrome';
import { SEOHead } from '@/components/seo/SEOHead';
import { A, ClinicRows, Crumbs, Faq, JsonLd, LinkCloud, SearchBar, SITE, type RowClinic } from '@/dir/parts';
import { getIndex, getTreatments, topCities, type CityLink } from '@/dir/data';
import { DAY, searchCities } from '@/dir/server';
import { isDentalListing } from '@/dir/listing';
import { CITY_PLANS, PLANS } from '@/dir/insurance';
import { supabase } from '@/integrations/supabase/client';

type Props = {
  total: number;
  cities: ReturnType<typeof searchCities>;
  treatments: { slug: string; name: string }[];
  states: { slug: string; name: string; top: CityLink[] }[];
};

const SPECIALISTS = [
  { name: 'General dentist', does: 'Check-ups, cleanings, fillings, crowns and most everyday care. Start here if you are not sure.', href: '/services/teeth-cleaning', link: 'Cleanings and check-ups' },
  { name: 'Pediatric dentist', does: 'Care for babies, children and teenagers, including children who are anxious or have special health needs.', href: '/services/pediatric-dentistry', link: 'Children’s dentistry' },
  { name: 'Orthodontist', does: 'Straightening teeth and correcting the bite with braces or clear aligners.', href: '/services/braces', link: 'Braces' },
  { name: 'Endodontist', does: 'Root canal treatment, especially for difficult or repeat cases.', href: '/services/root-canal-treatment', link: 'Root canals' },
  { name: 'Periodontist', does: 'Gum disease, deep cleaning, gum grafts and implant placement.', href: '/services/gum-treatment', link: 'Gum treatment' },
  { name: 'Oral surgeon', does: 'Wisdom teeth, harder extractions, implants, bone grafts and jaw surgery.', href: '/services/wisdom-teeth-removal', link: 'Wisdom teeth' },
  { name: 'Prosthodontist', does: 'Complex replacement of teeth: dentures, bridges and full mouth reconstruction.', href: '/services/dentures', link: 'Dentures' },
];

// Practices in the database and practices added from public records.
async function findPractices(q: string): Promise<RowClinic[] | null> {
  const [listed, records] = await Promise.all([
    supabase
      .from('clinics')
      .select('id, name, slug, address, phone, claim_status, verification_status')
      .eq('is_active', true)
      .eq('is_duplicate', false)
      .or(`name.ilike.%${q}%,address.ilike.%${q}%`)
      .order('name')
      .limit(30),
    fetch(`/api/practices?q=${encodeURIComponent(q.toLowerCase())}`).then((r) => (r.ok ? r.json() : [])).catch(() => []),
  ]);
  if (listed.error) return null;
  const fromDb: RowClinic[] = (listed.data ?? []).filter((c: any) => isDentalListing(c.name)).map((c: any) => ({
    id: c.id, name: c.name, slug: c.slug, address: c.address, phone: c.phone, image: null,
    claimed: c.claim_status === 'claimed', verified: c.claim_status === 'claimed' && c.verification_status === 'verified',
  }));
  const known = new Set(fromDb.map((c) => c.slug));
  return [...fromDb, ...(records as RowClinic[]).filter((c) => !known.has(c.slug))].slice(0, 40);
}

export default function FindADentist({ total, cities, treatments, states }: Props) {
  const [term, setTerm] = useState('');
  const [results, setResults] = useState<RowClinic[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const q = term.trim().replace(/[%_,()]/g, ' ').trim();
    if (q.length < 3) { setResults(null); setFailed(false); return; }
    let stale = false;
    const timer = setTimeout(async () => {
      const found = await findPractices(q);
      if (stale) return;
      setFailed(found === null);
      setResults(found);
    }, 400);
    return () => { stale = true; clearTimeout(timer); };
  }, [term]);

  const plans = CITY_PLANS.map((slug) => ({ slug, name: PLANS[slug].name }));

  return (
    <Frame>
      <SEOHead
        title="Find a Dentist: Search by City, ZIP, Name or Insurance"
        description={`Find a dentist among ${total.toLocaleString('en-US')} practices in California, Massachusetts, Connecticut and New Jersey. Search by city, treatment, insurance, practice name or ZIP code.`}
        canonical="/find-a-dentist"
      />
      <JsonLd id="find" data={{ '@context': 'https://schema.org', '@type': 'WebPage', name: 'Find a dentist', url: `${SITE}/find-a-dentist` }} />
      <div className="x-wrap">
        <div className="x-hero">
          <Crumbs items={[{ name: 'Home', href: '/' }, { name: 'Find a dentist', href: '/find-a-dentist' }]} />
          <h1 className="x-h1">Find a dentist <em>by city, ZIP or name</em></h1>
          <p className="x-lead">Choose a city with a treatment or insurance plan, or type a practice name, street or ZIP code.</p>
          <SearchBar cities={cities} treatments={treatments} plans={plans} />
        </div>

        <section className="x-section">
          <label className="x-find">
            Search by practice name, street or ZIP code
            <input value={term} onChange={(e) => setTerm(e.target.value)} placeholder="For example 02132, Centre Street or Smile Dental" />
          </label>
          <div style={{ marginTop: 16 }} aria-live="polite">
            {failed && <p className="x-card">Search is not available right now. Please try again.</p>}
            {!failed && results && (results.length ? <ClinicRows clinics={results} /> : <p className="x-card">No practice matches “{term}”.</p>)}
          </div>
        </section>

        <section className="x-section">
          <h2>Which kind of dentist do you need?</h2>
          <div className="x-tiles">
            {SPECIALISTS.map((s) => (
              <div className="x-tile" key={s.name}>
                <h3>{s.name}</h3>
                <p>{s.does}</p>
                <A className="x-more" href={s.href}>{s.link} →</A>
              </div>
            ))}
            <div className="x-tile">
              <h3>Urgent problem?</h3>
              <p>Severe pain, swelling or a knocked-out tooth should not wait. Trouble breathing or swallowing needs 911.</p>
              <A className="x-more" href="/emergency-dentist">Emergency dentist →</A>
            </div>
          </div>
        </section>

        {states.map((s) => (
          <section className="x-section" key={s.slug}>
            <h2>Find a dentist in {s.name}</h2>
            <LinkCloud items={s.top.map((c) => ({ href: c.href, label: `Dentists in ${c.name}`, note: String(c.count) }))} />
            <p style={{ marginTop: 10 }}><A className="x-btn ghost" href={`/${s.slug}`}>All cities in {s.name}</A></p>
          </section>
        ))}

        <section className="x-section x-prose">
          <h2>How to choose a dentist</h2>
          <p>Begin with where and when you can realistically go. A practice near work with early or Saturday hours is often easier to keep seeing than one across town. Each practice page shows its week day by day.</p>
          <p>Next, check cost before treatment. Ask whether the office is in your plan’s network, what a first visit includes, and request a written estimate for crowns, implants, root canals or orthodontics.</p>
          <p>Last, ask about the things that matter to you: new patients, children, sedation for dental anxiety, languages spoken and how urgent problems are handled after hours.</p>
          <p><A href="/insurance">Check how your dental insurance works</A> or <A href="/blog">read our dental guides</A>.</p>
        </section>

        <Faq heading="Finding a dentist: common questions" items={[
          { q: 'How can I find a dentist accepting new patients?', a: 'We have not confirmed which practices are taking new patients. Phone the office and ask when the first new patient appointment is available.' },
          { q: 'Do I need a referral to see a dental specialist?', a: 'It depends on your plan. Many dental HMO plans require one, while PPO plans often do not. Check before you book.' },
          { q: 'What should I bring to a first visit?', a: 'Photo identification, your insurance card, a list of medicines and health conditions, and recent X-rays if you have them.' },
          { q: 'Can I search by ZIP code?', a: 'Yes. Type five digits in the name, street or ZIP box above.' },
        ]} />
      </div>
    </Frame>
  );
}

export const getStaticProps: GetStaticProps<Props> = async () => {
  const [index, treatments] = await Promise.all([getIndex(), getTreatments()]);
  return {
    props: {
      total: index.clinics.length,
      cities: searchCities(index),
      treatments,
      states: index.states.map((s) => ({ slug: s.slug, name: s.name, top: topCities(index, s.slug, 20) })),
    },
    revalidate: DAY,
  };
};
