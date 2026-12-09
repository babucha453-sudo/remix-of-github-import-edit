// Header, footer and page frame. Static: no data requests and no client state.
import Link from 'next/link';
import { useRouter } from 'next/router';

export const STATE_NAV = [
  { slug: 'ca', name: 'California', cities: [['Bakersfield', 'bakersfield'], ['Anaheim', 'anaheim'], ['Berkeley', 'berkeley'], ['Alhambra', 'alhambra'], ['Alameda', 'alameda'], ['Antioch', 'antioch']] },
  { slug: 'ma', name: 'Massachusetts', cities: [['Boston', 'boston'], ['Worcester', 'worcester'], ['Springfield', 'springfield'], ['Cambridge', 'cambridge'], ['Quincy', 'quincy'], ['Newton', 'newton']] },
  { slug: 'ct', name: 'Connecticut', cities: [['Hartford', 'hartford'], ['New Haven', 'new-haven'], ['Stamford', 'stamford'], ['Bridgeport', 'bridgeport'], ['Norwalk', 'norwalk-ct'], ['Danbury', 'danbury']] },
  { slug: 'nj', name: 'New Jersey', cities: [['Newark', 'newark'], ['Jersey City', 'jersey-city'], ['Paterson', 'paterson'], ['Edison', 'edison'], ['Hoboken', 'hoboken'], ['Cherry Hill', 'cherry-hill']] },
] as const;

const TREATMENT_NAV = [
  ['Teeth cleaning', 'teeth-cleaning'], ['Dental implants', 'dental-implants'], ['Invisalign', 'invisalign'],
  ['Braces', 'braces'], ['Root canal', 'root-canal-treatment'], ['Crowns', 'dental-crowns'],
  ['Veneers', 'dental-veneers'], ['Whitening', 'teeth-whitening'], ['Emergency care', 'emergency-dental-care'],
  ['Children’s dentistry', 'pediatric-dentistry'], ['Wisdom teeth', 'wisdom-teeth-removal'],
] as const;

const A = ({ href, className, children }: { href: string; className?: string; children: React.ReactNode }) => (
  <Link href={href} prefetch={false} className={className}>{children}</Link>
);

const Mark = () => (
  <span className="x-mark" aria-hidden="true">
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
      <path d="M12 5.5c-1.8-1.6-5-2.4-6.7-.4-1.6 1.9-1 4.6-.2 6.5.7 1.8.7 3.3 1 5.3.3 1.8.8 3.1 1.9 3.1 1.6 0 1.2-4.8 4-4.8s2.4 4.8 4 4.8c1.1 0 1.6-1.3 1.9-3.1.3-2 .3-3.5 1-5.3.8-1.9 1.4-4.6-.2-6.5-1.7-2-4.9-1.2-6.7.4Z" />
    </svg>
  </span>
);

export function SiteHeader() {
  const path = (useRouter()?.asPath || '/').split(/[?#]/)[0];
  const on = (test: boolean) => (test ? 'on' : undefined);
  return (
    <header className="x-wrap x-top">
      <A href="/" className="x-logo"><Mark />AppointPanda</A>
      <nav className="x-nav" aria-label="Main">
        <A href="/find-a-dentist" className={on(path === '/find-a-dentist')}>Find a dentist</A>
        <details className="x-drop">
          <summary className={on(STATE_NAV.some((s) => path === `/${s.slug}` || path.startsWith(`/${s.slug}/`)))}>Locations ▾</summary>
          <div className="x-menu">
            {STATE_NAV.map((s) => (
              <div key={s.slug}>
                <A href={`/${s.slug}`}><strong>{s.name}</strong></A>
                {s.cities.slice(0, 5).map(([name, slug]) => <div key={slug}><A href={`/${s.slug}/${slug}`}>{name}</A></div>)}
              </div>
            ))}
          </div>
        </details>
        <details className="x-drop">
          <summary className={on(path.startsWith('/services'))}>Treatments ▾</summary>
          <div className="x-menu">
            {TREATMENT_NAV.map(([name, slug]) => <A key={slug} href={`/services/${slug}`}>{name}</A>)}
            <A href="/services"><strong>All treatments →</strong></A>
          </div>
        </details>
        <A href="/insurance" className={on(path.startsWith('/insurance'))}>Insurance</A>
        <A href="/blog" className={on(path.startsWith('/blog'))}>Guides</A>
      </nav>
      <div className="x-side">
        <A href="/auth">Sign in</A>
        <A href="/list-your-practice" className="dark">List your practice</A>
      </div>
      <details className="x-burger x-drop">
        <summary>Menu</summary>
        <div className="x-menu">
          <A href="/find-a-dentist">Find a dentist</A>
          <A href="/services">Treatments</A>
          {STATE_NAV.map((s) => <A key={s.slug} href={`/${s.slug}`}>{s.name}</A>)}
          <A href="/insurance">Insurance</A>
          <A href="/blog">Guides</A>
          <A href="/auth">Sign in</A>
          <A href="/list-your-practice">List practice</A>
        </div>
      </details>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="x-foot">
      <div className="x-wrap">
        <div className="x-cols4">
          {STATE_NAV.map((s) => (
            <div key={s.slug}>
              <h3><A href={`/${s.slug}`}>{s.name}</A></h3>
              {s.cities.map(([name, slug]) => <A key={slug} href={`/${s.slug}/${slug}`}>Dentists in {name}</A>)}
            </div>
          ))}
          <div>
            <h3>Treatments</h3>
            {TREATMENT_NAV.slice(0, 6).map(([name, slug]) => <A key={slug} href={`/services/${slug}`}>{name}</A>)}
            <A href="/services">All treatments</A>
          </div>
          <div>
            <h3>AppointPanda USA</h3>
            <A href="/find-a-dentist">Find a dentist</A><A href="/about">About</A><A href="/how-it-works">How it works</A><A href="/contact">Contact</A><A href="/faq">FAQ</A>
            <A href="/claim-profile">Claim a listing</A><A href="/pricing">Pricing</A><A href="/sitemap">Sitemap</A>
            <A href="/emergency-dentist">Emergency dentist</A><A href="/tools/dental-cost-calculator">Cost calculator</A><A href="/tools/insurance-checker">Insurance checker</A>
          </div>
        </div>
        <div className="x-giantfoot" aria-hidden="true">AppointPanda USA</div>
        <div className="x-legal">
          <span>© {new Date().getFullYear()} AppointPanda USA, Quick Commerce LLC. A US dental directory; not medical advice. Some practice details © OpenStreetMap contributors.</span>
          <span style={{ display: 'flex', gap: 16 }}><A href="/privacy">Privacy</A><A href="/terms">Terms</A></span>
        </div>
      </div>
    </footer>
  );
}

export function Frame({ children }: { children: React.ReactNode }) {
  return (
    <div className="x-page">
      <a className="x-skip" href="#main">Skip to content</a>
      <SiteHeader />
      <main id="main">{children}</main>
      <SiteFooter />
    </div>
  );
}
