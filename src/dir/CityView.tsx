import { Frame } from './chrome';
import { CityList } from './CityList';
import { SEOHead } from '@/components/seo/SEOHead';
import { A, Card, ClinicRows, Columns, Crumbs, Faq, JsonLd, Lanes, LinkCloud, Meters, Radar, SearchBar, SITE, WeekChart, DAYS, type RowClinic } from './parts';
import type { CityLink, Stats } from './data';
import { CITY_PLANS, PLANS, cityPlanSlug, planLabel } from './insurance';

export type Named = { name: string; href: string };
export type CityNote = { county: string; intro: string; areas: string[]; around: string };

export type CityProps = {
  stateSlug: string; stateName: string; abbr: string; citySlug: string; cityName: string;
  note: CityNote | null; stats: Stats; page: number; pages: number; clinics: RowClinic[]; all: RowClinic[];
  lanes: { day: number; rows: { name: string; href: string; day: [string, string] | null }[] };
  zips: { name: string; count: number }[]; streets: { name: string; count: number }[];
  open: { saturday: Named[]; sunday: Named[]; evening: Named[] };
  focus: { label: string; plural: string; names: Named[]; total: number }[];
  nearby: CityLink[];
  planPages: boolean;
  cities: { value: string; label: string; state: string }[]; treatments: { slug: string; name: string }[];
};

const Names = ({ items }: { items: Named[] }) => (
  <>{items.map((c, i) => <span key={c.href}>{i > 0 && (i === items.length - 1 ? ' and ' : ', ')}<A href={c.href}>{c.name}</A></span>)}</>
);

export function CityView(p: CityProps) {
  const base = `/${p.stateSlug}/${p.citySlug}`;
  const place = `${p.cityName}, ${p.abbr}`;
  const { stats } = p;
  const href = p.page === 1 ? base : `${base}/page/${p.page}`;
  const pageHref = (n: number) => (n === 1 ? base : `${base}/page/${n}`);
  const count = stats.total === 1 ? '1 dental practice' : `${stats.total} dental practices`;

  // Title and description are built from this city's own numbers.
  const title = p.page > 1 ? `Dentists in ${place}: page ${p.page}` : `Dentists in ${place}: ${stats.total} Practices & Hours`;
  const description = [
    p.page > 1 ? `Page ${p.page} of ${p.pages}.` : '',
    `${count} in ${p.cityName}${p.note?.county ? `, ${p.note.county}` : ''}.`,
    stats.saturday ? `${stats.saturday} open Saturdays.` : '',
    stats.evening ? `${stats.evening} open to 6pm or later.` : '',
    p.zips.length ? `ZIPs ${p.zips.slice(0, 3).map((z) => z.name).join(', ')}.` : '',
    'Compare addresses, phone numbers and opening hours.',
  ].filter(Boolean).join(' ');

  const faqs = [
    p.open.saturday.length > 0 && { q: `Which ${p.cityName} dentists open on Saturday?`, a: `${stats.saturday} listed ${stats.saturday === 1 ? 'practice lists' : 'practices list'} Saturday hours, including ${p.open.saturday.slice(0, 4).map((c) => c.name).join(', ')}. Call to confirm before you go.` },
    p.open.sunday.length > 0 && { q: `Is any dentist in ${p.cityName} open on Sunday?`, a: `Yes. Sunday hours are listed for ${p.open.sunday.slice(0, 3).map((c) => c.name).join(', ')}. Weekend hours change often, so phone first.` },
    p.open.sunday.length === 0 && stats.withHours > 0 && { q: `Is any dentist in ${p.cityName} open on Sunday?`, a: `No ${p.cityName} listing shows Sunday hours.${p.nearby[0] ? ` Try ${p.nearby.slice(0, 2).map((c) => `${c.name} (about ${c.miles} miles)`).join(' or ')},` : ''} or call your dentist’s after-hours line.` },
    stats.total > 0 && { q: `Where can I find an emergency dentist in ${p.cityName}?`, a: `Call your own dentist first. Otherwise ring a practice below that is open today${stats.saturday ? `; ${stats.saturday} in ${p.cityName} list Saturday hours` : ''}. Go to an emergency room for swelling that affects breathing or swallowing, or heavy bleeding.` },
    p.zips.length > 1 && { q: `Which part of ${p.cityName} has the most dentists?`, a: `By address, ZIP ${p.zips[0].name} has ${p.zips[0].count} listings and ${p.zips[1].name} has ${p.zips[1].count}.${p.streets[0] ? ` ${p.streets[0].name} alone has ${p.streets[0].count}.` : ''}` },
  ].filter(Boolean) as { q: string; a: string }[];

  return (
    <Frame>
      <SEOHead title={title} description={description} canonical={href} noindex={stats.total < 2} />
      <JsonLd id="list" data={{
        '@context': 'https://schema.org', '@type': 'ItemList', name: `Dentists in ${place}`,
        itemListElement: p.clinics.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, url: `${SITE}/clinic/${c.slug}` })),
      }} />
      <div className="x-wrap">
        <div className="x-hero">
          <Crumbs items={[{ name: 'Home', href: '/' }, { name: p.stateName, href: `/${p.stateSlug}` }, { name: p.cityName, href: base }]} />
          <h1 className="x-h1">Dentists in {p.cityName}, <em>{p.stateName}</em></h1>
          {p.page === 1 && p.note && <p className="x-lead">{p.note.intro}</p>}
          <div className="x-chips" style={{ marginBottom: 16 }}>
            <span className="x-chip dark">{count}</span>
            {p.note?.county && <span className="x-chip">{p.note.county}</span>}
            {stats.claimed > 0 && <span className="x-chip">{stats.claimed} claimed</span>}
          </div>
          <SearchBar cities={p.cities} treatments={p.treatments} city={`${p.stateSlug}/${p.citySlug}`} />
        </div>

        {p.page === 1 && stats.withHours > 0 && (
          <div className="x-window">
            <div className="x-window-head">
              <h2>{p.cityName} dentist hours <em>and locations</em></h2>
              <a className="x-suggest" href="#practices">See all practices <i aria-hidden="true">↓</i></a>
            </div>
            <div className="x-grid">
              <Card span={8} title={`${DAYS[p.lanes.day]} in ${p.cityName}`} sub="Listed opening hours">
                <Lanes rows={p.lanes.rows} />
              </Card>
              <section className="x-card x-c4 x-feature">
                <div>
                  <h3>Getting there</h3>
                  <p>{p.note?.around ?? `Check the address and parking before your visit to a ${p.cityName} practice.`}</p>
                </div>
                {p.nearby[0] && <A className="x-btn" href={p.nearby[0].href}>Also look in {p.nearby[0].name}</A>}
              </section>
              <Card span={4} title="Open each day" sub={`${stats.withHours} practices list hours`}>
                <WeekChart perDay={stats.perDay} />
              </Card>
              <Card span={4} title={p.zips.length > 1 ? 'Where practices are' : 'Early, late, weekend'} sub={p.zips.length > 1 ? 'Listings by ZIP code' : `Of ${stats.withHours} with hours`}>
                {p.zips.length > 1
                  ? <Columns items={p.zips.slice(0, 5).map((z) => ({ label: z.name, value: z.count }))} />
                  : <Meters total={stats.withHours} items={[{ label: 'Open to 6pm+', value: stats.evening }, { label: 'Open Saturday', value: stats.saturday }]} />}
              </Card>
              <Card span={4} title="Early, late, weekend" sub={`Of ${stats.withHours} practices with hours`}>
                <Meters total={stats.withHours} items={[
                  { label: 'By 8am', value: stats.early },
                  { label: 'To 6pm or later', value: stats.evening },
                  { label: 'Saturday', value: stats.saturday },
                  { label: 'Sunday', value: stats.sunday },
                ]} />
              </Card>
              {stats.specialties.some((s) => s.count > 0) && (
                <Card span={5} title="Practices by focus" sub="From practice names; general dentists may also offer these">
                  <Radar items={stats.specialties.slice(0, 6)} />
                </Card>
              )}
              {(p.streets.length > 0 || (p.note?.areas.length ?? 0) > 0) && (
                <Card span={stats.specialties.some((s) => s.count > 0) ? 7 : 12} title={`Around ${p.cityName}`} sub="Neighborhoods, and streets with more than one practice">
                  <div className="x-chips">
                    {p.note?.areas.map((a) => <span key={a} className="x-chip solid">{a}</span>)}
                  </div>
                  {p.streets.length > 0 && (
                    <table className="x-table" style={{ marginTop: 12 }}>
                      <tbody>{p.streets.slice(0, 5).map((s) => <tr key={s.name}><td>{s.name}</td><td>{s.count} practices</td></tr>)}</tbody>
                    </table>
                  )}
                </Card>
              )}
            </div>
          </div>
        )}

        <section className="x-section" id="practices">
          <h2>{p.pages > 1 ? `${p.cityName} dental practices, page ${p.page} of ${p.pages}` : `Dental practices in ${p.cityName}`}</h2>
          <p className="x-note">Claimed practices first, then A to Z.</p>
          {p.clinics.length ? (
            <CityList key={href} all={p.all} city={p.cityName}>
              <ClinicRows clinics={p.clinics} />
              {p.pages > 1 && (
                <nav className="x-pager" aria-label="Pages">
                  {Array.from({ length: p.pages }, (_, i) => i + 1).map((n) => (n === p.page ? <span key={n} aria-current="page">{n}</span> : <A key={n} href={pageHref(n)}>{n}</A>))}
                </nav>
              )}
            </CityList>
          ) : <p className="x-card">No practice is listed in {p.cityName} yet. See the nearby cities below.</p>}
        </section>

        {p.page === 1 && (p.focus.length > 0 || p.open.saturday.length > 0 || p.open.evening.length > 0) && (
          <section className="x-section">
            <h2>Weekend, evening and specialist dentists in {p.cityName}</h2>
            <div className="x-prose">
              {p.open.saturday.length > 0 && (<><h3>Dentists open on Saturday in {p.cityName}</h3><p><Names items={p.open.saturday.slice(0, 8)} />{stats.saturday > 8 ? `, plus ${stats.saturday - 8} more,` : ''} list Saturday hours.</p></>)}
              {p.open.sunday.length > 0 && (<><h3>Dentists open on Sunday in {p.cityName}</h3><p><Names items={p.open.sunday.slice(0, 6)} />.</p></>)}
              {p.open.evening.length > 0 && (<><h3>Evening dentists in {p.cityName}</h3><p>Open to 6pm or later on at least one weekday: <Names items={p.open.evening.slice(0, 8)} />.</p></>)}
              {p.focus.map((f) => (
                <div key={f.label}>
                  <h3>{f.label} in {p.cityName}</h3>
                  <p>{f.total} {f.total === 1 ? 'listing names' : 'listings name'} this focus: <Names items={f.names} />.</p>
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="x-section">
          <h2>Treatments in {p.cityName}</h2>
          <LinkCloud items={p.treatments.map((t) => ({ href: `${base}/${t.slug}`, label: t.name }))} />
        </section>

        <section className="x-section">
          <h2>Dental insurance in {p.cityName}</h2>
          <p className="x-note">Check your plan’s directory, then confirm with the office. We have not verified which practices take which plan.</p>
          <LinkCloud items={CITY_PLANS.map((s) => ({ href: p.planPages ? `${base}/${cityPlanSlug(s)}` : `/insurance/${s}/${p.stateSlug}`, label: `${planLabel(s, p.stateSlug, PLANS[s].name)} dentists` }))} />
        </section>

        {p.nearby.length > 0 && (
          <section className="x-section">
            <h2>Dentists near {p.cityName}</h2>
            <LinkCloud items={p.nearby.map((c) => ({ href: c.href, label: c.name, note: `${c.miles} mi · ${c.count}` }))} />
          </section>
        )}

        {p.page === 1 && <Faq heading={`${p.cityName} dentist questions`} items={faqs} />}
      </div>
    </Frame>
  );
}
