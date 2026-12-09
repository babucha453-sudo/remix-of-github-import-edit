import type { GetStaticProps } from 'next';
import { Frame } from '@/dir/chrome';
import { SEOHead } from '@/components/seo/SEOHead';
import { A, Crumbs } from '@/dir/parts';
import { getIndex } from '@/dir/data';
import { DAY } from '@/dir/server';

type Props = { practices: number; towns: number; claimed: number };

export default function About({ practices, towns, claimed }: Props) {
  const n = (v: number) => v.toLocaleString('en-US');
  return (
    <Frame>
      <SEOHead title="About the Directory: Sources, Ordering and Corrections" description="What AppointPanda lists, where the details come from, how practices are ordered and how to correct or remove a listing." canonical="/about" />
      <div className="x-wrap">
        <div className="x-hero">
          <Crumbs items={[{ name: 'Home', href: '/' }, { name: 'About', href: '/about' }]} />
          <h1 className="x-h1">About AppointPanda, <em>and what we do not know</em></h1>
          <p className="x-lead">AppointPanda is a dental directory run by Quick Commerce LLC. It covers California, Massachusetts, Connecticut and New Jersey.</p>
        </div>
        <div className="x-window">
          <div className="x-tiles">
            <div className="x-tile"><div className="x-num">{n(practices)}</div><h3>Practices listed</h3><p>Dental offices, not individual appointment slots.</p></div>
            <div className="x-tile"><div className="x-num">{n(towns)}</div><h3>Cities and towns</h3><p>Each with its own page.</p></div>
            <div className="x-tile"><div className="x-num">{n(claimed)}</div><h3>Claimed by the practice</h3><p>The rest have not been confirmed by their staff.</p></div>
          </div>
        </div>
        <section className="x-section x-prose">
          <h2>Where the details come from</h2>
          <p>Most listings were compiled from public business information: the practice’s name, address, phone number, website and opening hours. Offices move, change hours and close, so any of these can be out of date. Call before you travel.</p>
          <p>Listings marked “From public records” come from the US National Plan and Provider Enumeration System (the NPI registry) or from OpenStreetMap, © OpenStreetMap contributors. We have not checked them with the practice, and they take no online requests: use the phone number.</p>
          <p>When a practice claims its listing it can correct the details itself and receive appointment requests. Until then the page says “Not yet claimed”.</p>
          <h2>How practices are ordered</h2>
          <p>On a city page, claimed practices come first and everything else follows in alphabetical order. We do not rank practices by quality and we do not sell positions in those lists.</p>
          <h2>What we leave out, and why</h2>
          <ul>
            <li><strong>Star ratings.</strong> We have no reviews of our own that we can stand behind, so we show none.</li>
            <li><strong>Insurance acceptance.</strong> We have not confirmed which plans each office takes. Our <A href="/insurance">insurance pages</A> explain how to check.</li>
            <li><strong>Specialties we cannot show.</strong> Where a city page groups practices by focus, it is going by the words in the practice’s name or the specialty it registered. A general dentist may offer the same treatment.</li>
          </ul>
          <h2>Medical information</h2>
          <p>Our <A href="/services">treatment guides</A> are general information. They are not a diagnosis and do not replace an examination by a licensed dentist.</p>
          <h2>Corrections and removal</h2>
          <p>If a listing is wrong, or it is your practice and you want it removed, <A href="/contact">send us a message</A> with the page address. To manage the listing yourself, <A href="/claim-profile">claim it</A>.</p>
        </section>
      </div>
    </Frame>
  );
}

export const getStaticProps: GetStaticProps<Props> = async () => {
  const index = await getIndex();
  return {
    props: { practices: index.clinics.length, towns: index.byCity.size, claimed: index.clinics.filter((c) => c.claimed).length },
    revalidate: DAY,
  };
};
