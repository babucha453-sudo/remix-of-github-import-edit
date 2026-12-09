import type { GetStaticProps } from 'next';
import { Frame } from '@/dir/chrome';
import { SEOHead } from '@/components/seo/SEOHead';
import { A, Crumbs, Faq } from '@/dir/parts';
import { getInsurers } from '@/dir/data';
import { DAY } from '@/dir/server';
import { PLANS, STATE_PROGRAMS } from '@/dir/insurance';

type Props = { insurers: { slug: string; name: string }[] };

export default function InsuranceHub({ insurers }: Props) {
  return (
    <Frame>
      <SEOHead title="Dental Insurance: How to Check Your Cover" description="How PPO, HMO and public dental plans work, what to ask before a visit, and how to confirm that a dental office is in your plan’s network." canonical="/insurance" />
      <div className="x-wrap">
        <div className="x-hero">
          <Crumbs items={[{ name: 'Home', href: '/' }, { name: 'Insurance', href: '/insurance' }]} />
          <h1 className="x-h1">Dental insurance, <em>checked before the chair</em></h1>
          <p className="x-lead">AppointPanda has not confirmed which practices take which plan. These steps get you a reliable answer in a few minutes.</p>
        </div>
        <div className="x-window">
          <div className="x-window-head"><h2>Three calls’ worth <em>of questions, in one</em></h2></div>
          <div className="x-tiles">
            <div className="x-tile"><div className="x-num">1</div><h3>Find your network name</h3><p>It is printed on your card or shown in your member account. One insurer can run several networks.</p></div>
            <div className="x-tile"><div className="x-num">2</div><h3>Search the insurer’s directory</h3><p>Then call the office anyway, because directories lag behind changes.</p></div>
            <div className="x-tile"><div className="x-num">3</div><h3>Ask for an estimate</h3><p>For crowns, root canals, implants or orthodontics, request a written pre-treatment estimate.</p></div>
          </div>
        </div>
        <section className="x-section">
          <h2>Plans people ask about</h2>
          <div className="x-tiles">
            {insurers.map((i) => (
              <A key={i.slug} className="x-tile" href={`/insurance/${i.slug}`}><h3>{PLANS[i.slug] ? `${PLANS[i.slug].name} dentists` : i.name}</h3><p>{PLANS[i.slug] ? 'Networks, directory and state guides' : 'What to confirm'}</p></A>
            ))}
          </div>
        </section>
        <section className="x-section">
          <h2>State dental programs</h2>
          <div className="x-tiles">
            {Object.entries(STATE_PROGRAMS).map(([state, program]) => (
              <A key={state} className="x-tile" href={`/insurance/medicaid/${state}`}><h3>{program} dentists</h3><p>{PLANS.medicaid?.states[state]?.title}</p></A>
            ))}
          </div>
        </section>
        <Faq heading="Plan types in plain words" items={[
          { q: 'What is the difference between a PPO and an HMO dental plan?', a: 'A PPO lets you see dentists outside the network, usually at a higher cost to you. A dental HMO generally covers care only from the dentist or network you are assigned to.' },
          { q: 'What is an annual maximum?', a: 'The most the plan will pay toward your care in a benefit year. Once you reach it, you pay the rest until the next year starts.' },
          { q: 'What is a waiting period?', a: 'A stretch after joining during which the plan will not pay for some services, often major work such as crowns.' },
          { q: 'Are cleanings usually covered?', a: 'Many plans cover preventive visits at a high level, often with a limit on how many per year. Check yours.' },
        ]} />
      </div>
    </Frame>
  );
}

export const getStaticProps: GetStaticProps<Props> = async () => ({ props: { insurers: await getInsurers() }, revalidate: DAY });
