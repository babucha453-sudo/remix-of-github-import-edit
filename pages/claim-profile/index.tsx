import { Frame } from '@/dir/chrome';
import { PageNotes } from '@/dir/PageNotes';
import { SEOHead } from '@/components/seo/SEOHead';
import { Claim } from '@/dir/Claim';
import { A, Crumbs, Faq } from '@/dir/parts';

export default function ClaimProfileRoute() {
  return (
    <Frame>
      <SEOHead
        title="Claim Your Dental Practice Listing"
        description="Find your practice and ask to manage it. We confirm every claim by phoning the practice before anything changes."
        canonical="/claim-profile"
        noindex
      />
      <div className="x-wrap">
        <div className="x-hero">
          <Crumbs items={[{ name: 'Home', href: '/' }, { name: 'Claim your listing', href: '/claim-profile' }]} />
          <h1 className="x-h1">Claim your <em>practice listing</em></h1>
          <p className="x-lead">Free to request. We phone the practice on its public number before giving anyone access.</p>
        </div>
        <Claim />
        <section className="x-section x-prose">
          <h2>What happens next</h2>
          <ul>
            <li>You send a request from your own account.</li>
            <li>We call the practice and ask for you or the person in charge.</li>
            <li>Once the practice confirms, your account can edit the listing.</li>
          </ul>
          <p>Not listed yet? <A href="/list-your-practice">Add your practice</A>.</p>
        </section>
        <Faq heading="Questions about claiming" items={[
          { q: 'Can someone else claim my practice?', a: 'A request alone gives no access. We approve it only after the practice confirms by phone on its own number.' },
          { q: 'Why do I need an account?', a: 'The account is what gets access to the listing once the claim is approved.' },
          { q: 'My practice is already claimed by someone else.', a: 'Contact us with the practice name. We check again with the practice and remove access that should not be there.' },
        ]} />
      </div>
      <PageNotes path="/claim-profile" />
    </Frame>
  );
}
