import { Frame } from '@/dir/chrome';
import { SEOHead } from '@/components/seo/SEOHead';
import { A, Crumbs, Faq } from '@/dir/parts';

export default function HowItWorks() {
  return (
    <Frame>
      <SEOHead title="How Finding and Requesting a Dentist Works" description="Search by city, compare opening days, then call or send a request. What happens after you send it, and how practices manage their listing." canonical="/how-it-works" />
      <div className="x-wrap">
        <div className="x-hero">
          <Crumbs items={[{ name: 'Home', href: '/' }, { name: 'How it works', href: '/how-it-works' }]} />
          <h1 className="x-h1">From search <em>to a booked chair</em></h1>
          <p className="x-lead">No account is needed to search or to send a request.</p>
          <div className="x-chips"><A className="x-btn" href="/find-a-dentist">Find a dentist</A><A className="x-btn ghost" href="/claim-profile">I run a practice</A></div>
        </div>
        <div className="x-window">
          <div className="x-window-head"><h2>For patients</h2></div>
          <div className="x-tiles">
            <div className="x-tile"><div className="x-num">1</div><h3>Open your city</h3><p>Filter for Saturday, Sunday, evening or early-morning opening, or search by street or ZIP.</p></div>
            <div className="x-tile"><div className="x-num">2</div><h3>Check the practice page</h3><p>Opening hours day by day, address, phone, website and directions.</p></div>
            <div className="x-tile"><div className="x-num">3</div><h3>Call, or send a request</h3><p>Tap what you need, a day and a time, then add your contact details. Listings from public records are phone only.</p></div>
            <div className="x-tile"><div className="x-num">4</div><h3>Wait for confirmation</h3><p>A request is not an appointment until the practice agrees the time.</p></div>
          </div>
        </div>
        <section className="x-section x-prose">
          <h2>What happens to your request</h2>
          <p>If the practice has joined AppointPanda, it can see your request and contacts you to confirm. If it has not, the request is not delivered to it automatically. The request page says so before you type anything, and shows the phone number so you can call.</p>
          <h2>Before the visit</h2>
          <ul>
            <li>Ask whether the office is in your insurance plan’s network.</li>
            <li>Ask what the first visit includes and what it is likely to cost.</li>
            <li>Mention pain, swelling, pregnancy, blood thinners or dental anxiety when you book.</li>
          </ul>
          <h2>For dental practices</h2>
          <p>Claim your listing to correct your details, keep your hours current and handle requests from a dashboard. <A href="/list-your-practice">Add a practice that is not listed</A>, or see <A href="/pricing">plans</A>.</p>
        </section>
        <Faq heading="Quick answers" items={[
          { q: 'Does it cost patients anything?', a: 'No. Searching and sending a request are free. The practice charges for treatment as usual.' },
          { q: 'Can I cancel a request?', a: 'Call the practice, or use the link in the email you receive.' },
          { q: 'What if I need care today?', a: 'Phone offices rather than sending a request. For swelling that affects breathing or swallowing, go to an emergency room.' },
        ]} />
      </div>
    </Frame>
  );
}
