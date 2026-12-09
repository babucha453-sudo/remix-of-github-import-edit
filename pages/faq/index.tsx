import { Frame } from '@/dir/chrome';
import { SEOHead } from '@/components/seo/SEOHead';
import { A, Crumbs, Faq } from '@/dir/parts';

const GROUPS: { heading: string; items: { q: string; a: string }[] }[] = [
  {
    heading: 'Searching',
    items: [
      { q: 'Which areas are covered?', a: 'California, Massachusetts, Connecticut and New Jersey. Coverage differs between towns. Many listings come from public records and show only a name, address and phone number.' },
      { q: 'Can I search by ZIP code or street?', a: 'Yes. Use the search page, or the box above the practice list on any city page.' },
      { q: 'How do I find a dentist open on Saturday?', a: 'Open your city and tap “Open Saturday”. Hours come from the listing, so confirm by phone.' },
      { q: 'Why is there no rating beside each practice?', a: 'We have no verified reviews of our own, so we show none.' },
    ],
  },
  {
    heading: 'Appointments',
    items: [
      { q: 'Is my time confirmed as soon as I send a request?', a: 'No. It is a request. The practice has to agree the time.' },
      { q: 'Will the practice definitely receive it?', a: 'Only practices that have joined AppointPanda can see requests. For others, the request page tells you to call.' },
      { q: 'Do I need an account?', a: 'No. We ask for a name, phone number and email so you can be contacted.' },
      { q: 'How do I cancel or change a time?', a: 'Contact the practice, or use the link in the confirmation email if you received one.' },
      { q: 'What should I write in the note?', a: 'A short reason for the visit is enough. Leave out detailed medical history; tell the dental team in person.' },
    ],
  },
  {
    heading: 'Insurance and cost',
    items: [
      { q: 'Which plans does a practice accept?', a: 'We have not confirmed this. Ask the office and check your insurer’s directory.' },
      { q: 'How much will treatment cost?', a: 'Fees differ between offices and depend on your teeth. Ask for a written estimate after an examination.' },
    ],
  },
  {
    heading: 'For practices',
    items: [
      { q: 'My practice is listed. How do I manage it?', a: 'Open your listing and choose “Claim this listing”. You will be asked to show that you represent the practice.' },
      { q: 'My practice is missing.', a: 'Use “List your practice” to add it.' },
      { q: 'How do I have a listing removed?', a: 'Send a message from the contact page with the address of the listing.' },
      { q: 'Does paying change my position on city pages?', a: 'City lists show claimed practices first, then the rest alphabetically. Paying for a plan does not move you within them.' },
    ],
  },
];

export default function FaqPage() {
  return (
    <Frame>
      <SEOHead title="Questions About Searching, Requests and Listings" description="Answers on how the dental directory works: coverage, appointment requests, insurance, and claiming or removing a practice listing." canonical="/faq" />
      <div className="x-wrap">
        <div className="x-hero">
          <Crumbs items={[{ name: 'Home', href: '/' }, { name: 'FAQ', href: '/faq' }]} />
          <h1 className="x-h1">Questions, <em>answered plainly</em></h1>
          <p className="x-lead">Not here? <A href="/contact">Send us a message</A>.</p>
        </div>
        {GROUPS.map((g) => <Faq key={g.heading} heading={g.heading} items={g.items} />)}
      </div>
    </Frame>
  );
}
