import { Frame } from '@/dir/chrome';
import { SEOHead } from '@/components/seo/SEOHead';
import { A, Crumbs, Faq } from '@/dir/parts';

export default function HowItWorks() {
  return (
    <Frame>
      <SEOHead title="How to Find and Book a Dentist" description="Search by city, compare opening days, then call the office. What to ask before the visit, and how practices manage their listing." canonical="/how-it-works" />
      <div className="x-wrap">
        <div className="x-hero">
          <Crumbs items={[{ name: 'Home', href: '/' }, { name: 'How it works', href: '/how-it-works' }]} />
          <h1 className="x-h1">From search <em>to a booked chair</em></h1>
          <p className="x-lead">No account is needed to search.</p>
          <div className="x-chips"><A className="x-btn" href="/find-a-dentist">Find a dentist</A><A className="x-btn ghost" href="/claim-profile">I run a practice</A></div>
        </div>
        <div className="x-window">
          <div className="x-window-head"><h2>For patients</h2></div>
          <div className="x-tiles">
            <div className="x-tile"><div className="x-num">1</div><h3>Open your city</h3><p>Filter for Saturday, Sunday, evening or early-morning opening, or search by street or ZIP.</p></div>
            <div className="x-tile"><div className="x-num">2</div><h3>Check the practice page</h3><p>Opening hours day by day, address, phone, website and directions.</p></div>
            <div className="x-tile"><div className="x-num">3</div><h3>Call the office</h3><p>The number is on every practice page. Say what you need and when you can come.</p></div>
            <div className="x-tile"><div className="x-num">4</div><h3>Confirm the details</h3><p>Check the time, the address and your insurance before you go.</p></div>
          </div>
        </div>
        <section className="x-section x-prose">
          <h2>Before the visit</h2>
          <ul>
            <li>Ask whether the office is in your insurance plan’s network.</li>
            <li>Ask what the first visit includes and what it is likely to cost.</li>
            <li>Mention pain, swelling, pregnancy, blood thinners or dental anxiety when you book.</li>
          </ul>
          <h2>For dental practices</h2>
          <p>Claim your listing to correct your details, and keep your hours current. <A href="/list-your-practice">Add a practice that is not listed</A>, or see <A href="/pricing">plans</A>.</p>
        </section>
        <Faq heading="Quick answers" items={[
          { q: 'Does it cost patients anything?', a: 'No. Searching and contacting a practice are free. The practice charges for treatment as usual.' },
          { q: 'Can I book online?', a: 'Not at the moment. Online requests are paused, so please phone the office.' },
          { q: 'What if I need care today?', a: 'Phone offices and say it is urgent. For swelling that affects breathing or swallowing, go to an emergency room.' },
        ]} />
      </div>
    </Frame>
  );
}
