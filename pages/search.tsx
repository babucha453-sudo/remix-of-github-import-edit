import type { GetStaticProps } from 'next';
import { useEffect, useState } from 'react';
import { Frame } from '@/dir/chrome';
import { SEOHead } from '@/components/seo/SEOHead';
import { ClinicRows, Crumbs, LinkCloud, SearchBar, type RowClinic } from '@/dir/parts';
import { getIndex, getTreatments, topCities, type CityLink } from '@/dir/data';
import { DAY, searchCities } from '@/dir/server';
import { supabase } from '@/integrations/supabase/client';

type Props = { cities: ReturnType<typeof searchCities>; treatments: { slug: string; name: string }[]; popular: CityLink[] };

export default function SearchPage({ cities, treatments, popular }: Props) {
  const [term, setTerm] = useState('');
  const [results, setResults] = useState<RowClinic[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const q = term.trim().replace(/[%_,()]/g, ' ').trim();
    if (q.length < 3) { setResults(null); setFailed(false); return; }
    let stale = false;
    const timer = setTimeout(async () => {
      const { data, error } = await supabase
        .from('clinics')
        .select('id, name, slug, address, phone, claim_status, verification_status')
        .eq('is_active', true)
        .eq('is_duplicate', false)
        .or(`name.ilike.%${q}%,address.ilike.%${q}%`)
        .order('name')
        .limit(30);
      if (stale) return;
      setFailed(Boolean(error));
      setResults((data ?? []).map((c: any) => ({
        id: c.id, name: c.name, slug: c.slug, address: c.address, phone: c.phone, image: null,
        claimed: c.claim_status === 'claimed', verified: c.claim_status === 'claimed' && c.verification_status === 'verified',
      })));
    }, 400);
    return () => { stale = true; clearTimeout(timer); };
  }, [term]);

  return (
    <Frame>
      <SEOHead title="Find a Dentist" description="Search dental practices by city, treatment, name, street or ZIP code." canonical="/search" noindex />
      <div className="x-wrap">
        <div className="x-hero">
          <Crumbs items={[{ name: 'Home', href: '/' }, { name: 'Find a dentist', href: '/search' }]} />
          <h1 className="x-h1">Find a dentist <em>by place or by name</em></h1>
          <p className="x-lead">Pick a city and treatment, or type a practice name, street or ZIP code below.</p>
          <SearchBar cities={cities} treatments={treatments} />
        </div>
        <div className="x-window">
          <label style={{ display: 'block', fontWeight: 700, fontSize: 14 }}>
            Practice name, street or ZIP
            <input
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder="e.g. 02132 or Centre St"
              style={{ display: 'block', width: '100%', marginTop: 8, borderRadius: 99, border: '1px solid #e4e8ef', background: '#fff', padding: '12px 20px', fontSize: 16, fontWeight: 500 }}
            />
          </label>
          <div style={{ marginTop: 16 }} aria-live="polite">
            {failed && <p className="x-card">Search is not available right now. Please try again.</p>}
            {!failed && results && (results.length ? <ClinicRows clinics={results} /> : <p className="x-card">No practice matches “{term}”.</p>)}
          </div>
        </div>
        <section className="x-section">
          <h2>Or open a city</h2>
          <LinkCloud items={popular.map((c) => ({ href: c.href, label: c.name, note: String(c.count) }))} />
        </section>
      </div>
    </Frame>
  );
}

export const getStaticProps: GetStaticProps<Props> = async () => {
  const [index, treatments] = await Promise.all([getIndex(), getTreatments()]);
  return { props: { cities: searchCities(index), treatments, popular: topCities(index, null, 32) }, revalidate: DAY };
};
