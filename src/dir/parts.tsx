// Building blocks shared by the directory pages. Charts are plain CSS and SVG (no client libraries).
import { ONLINE_REQUESTS } from './flags';
import Link from 'next/link';
import Head from 'next/head';
import type { Week } from './data';

export const SITE = 'https://www.appointpanda.com';
export const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export const A = ({ href, className, children, ...rest }: { href: string; className?: string; children: React.ReactNode } & Record<string, unknown>) => (
  <Link href={href} prefetch={false} className={className} {...rest}>{children}</Link>
);

export function JsonLd({ id, data }: { id: string; data: object }) {
  return (
    <Head>
      <script key={id} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />
    </Head>
  );
}

export function Crumbs({ items }: { items: { name: string; href: string }[] }) {
  return (
    <>
      <nav className="x-crumbs" aria-label="Breadcrumb">
        {items.map((item, i) => (
          <span key={item.href}>
            {i > 0 && <span aria-hidden="true">/ </span>}
            {i < items.length - 1 ? <A href={item.href}>{item.name}</A> : <span aria-current="page">{item.name}</span>}
          </span>
        ))}
      </nav>
      <JsonLd id="breadcrumbs" data={{
        '@context': 'https://schema.org', '@type': 'BreadcrumbList',
        itemListElement: items.map((item, i) => ({ '@type': 'ListItem', position: i + 1, name: item.name, item: `${SITE}${item.href === '/' ? '/' : item.href}` })),
      }} />
    </>
  );
}

export function Card({ span = 4, title, sub, href, label, className = '', children }: {
  span?: 3 | 4 | 5 | 6 | 7 | 8 | 12; title?: string; sub?: string; href?: string; label?: string; className?: string; children: React.ReactNode;
}) {
  return (
    <section className={`x-card x-c${span} ${className}`}>
      {title && <h3 style={href ? { paddingRight: 36 } : undefined}>{title}</h3>}
      {sub && <p className="x-sub">{sub}</p>}
      {href && <A href={href} className="x-go" aria-label={label ?? title}>↗</A>}
      {children}
    </section>
  );
}

const toNum = (t: string) => Number(t.slice(0, 2)) + Number(t.slice(3, 5)) / 60;
export const clock = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  return `${h % 12 || 12}${m ? `:${String(m).padStart(2, '0')}` : ''}${h < 12 || h === 24 ? 'am' : 'pm'}`;
};

/** Opening hours drawn as a day schedule, 7am to 9pm. */
export function Lanes({ rows }: { rows: { name: string; href: string; day: [string, string] | null }[] }) {
  const from = 7, span = 14;
  const pct = (n: number) => Math.max(0, Math.min(100, ((n - from) / span) * 100));
  return (
    <div className="x-lanes">
      <div>
        <div className="x-scale"><span /><span>{['7am', '9am', '11am', '1pm', '3pm', '5pm', '7pm', '9pm'].map((t) => <span key={t}>{t}</span>)}</span></div>
        {rows.map((row, i) => (
          <div className="x-lane" key={row.href}>
            <span><A href={row.href}>{row.name}</A></span>
            <span className="x-track">
              {row.day ? (
                <span className={`x-bar ${i % 3 === 1 ? 'peri' : i % 3 === 2 ? 'ember' : ''}`} style={{ left: `${pct(toNum(row.day[0]))}%`, width: `${Math.max(12, pct(toNum(row.day[1])) - pct(toNum(row.day[0])))}%` }}>
                  {clock(row.day[0])} – {clock(row.day[1])}
                </span>
              ) : <span className="x-bar shut">Closed</span>}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Practices open per weekday, Monday first. */
export function WeekChart({ perDay }: { perDay: number[] }) {
  const order = [1, 2, 3, 4, 5, 6, 0];
  const max = Math.max(1, ...perDay);
  return (
    <div className="x-lolly" role="img" aria-label={order.map((d) => `${DAYS[d]}: ${perDay[d]}`).join(', ')}>
      {order.map((d) => (
        <div key={d} className={d === 6 || d === 0 ? 'hi' : undefined}>
          <b>{perDay[d]}</b>
          <i style={{ height: `${(perDay[d] / max) * 70}%` }} />
          {DAYS[d].slice(0, 3)}
        </div>
      ))}
    </div>
  );
}

export function Columns({ items }: { items: { label: string; value: number }[] }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <div className="x-cols">
      {items.map((item, i) => (
        <div key={item.label} className={i === 0 ? 'hi' : undefined}>
          <b>{item.value}</b>
          <span>{item.label}</span>
          <i style={{ height: `${(item.value / max) * 62}%` }} />
        </div>
      ))}
    </div>
  );
}

export function Radar({ items }: { items: { label: string; count: number }[] }) {
  const cx = 160, cy = 112, r = 76;
  const max = Math.max(1, ...items.map((i) => i.count));
  const point = (i: number, scale: number) => {
    const a = (Math.PI * 2 * i) / items.length - Math.PI / 2;
    return [cx + Math.cos(a) * r * scale, cy + Math.sin(a) * r * scale] as const;
  };
  const ring = (scale: number) => items.map((_, i) => point(i, scale).join(',')).join(' ');
  return (
    <svg className="x-radar" viewBox="0 0 320 224" role="img" aria-label={items.map((i) => `${i.label}: ${i.count}`).join(', ')}>
      {[1, 0.66, 0.33].map((s) => <polygon key={s} points={ring(s)} fill="none" stroke="#e4e8ef" />)}
      <polygon points={items.map((it, i) => point(i, 0.08 + 0.92 * Math.sqrt(it.count / max)).join(',')).join(' ')} fill="#8da3ee55" stroke="#4b62c4" strokeWidth="1.5" strokeDasharray="4 3" />
      {items.map((it, i) => {
        const [x, y] = point(i, 1.2);
        return (
          <text key={it.label} x={x} y={y} textAnchor={x < cx - 12 ? 'end' : x > cx + 12 ? 'start' : 'middle'} dominantBaseline="middle">
            {it.label} <tspan className="n">{it.count}</tspan>
          </text>
        );
      })}
    </svg>
  );
}

export function Meters({ items, total }: { items: { label: string; value: number }[]; total: number }) {
  return (
    <div className="x-meters">
      {items.map((item) => (
        <div key={item.label}>
          <p><span>{item.label}</span><strong>{item.value} of {total}</strong></p>
          <div className="x-meter"><i style={{ width: `${total ? (item.value / total) * 100 : 0}%` }} /></div>
        </div>
      ))}
    </div>
  );
}

export type RowClinic = {
  id: string; name: string; slug: string; address: string | null; phone: string | null; image: string | null;
  claimed: boolean; verified: boolean; record?: boolean; tags?: string[];
  open?: { days: number; early: boolean; late: boolean } | null; // days: bit 0 = Sunday
};

// Which days the practice lists as open, Monday first.
export function WeekDots({ days }: { days: number }) {
  const order = [1, 2, 3, 4, 5, 6, 0];
  const names = order.filter((d) => days & (1 << d)).map((d) => DAYS[d]);
  return (
    <div className="x-week" role="img" aria-label={`Open ${names.join(', ')}`}>
      {order.map((d) => <span key={d} aria-hidden="true" className={days & (1 << d) ? 'on' : undefined}>{DAYS[d].charAt(0)}</span>)}
    </div>
  );
}

// Two initials tell neighbouring practices apart better than one.
const initials = (name: string) =>
  name.replace(/^dr\.?\s+/i, '').split(/\s+/).map((w) => w.replace(/[^\p{L}\p{N}]/gu, '')).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');

export const telHref = (phone: string) => `tel:${phone.replace(/[^+\d]/g, '')}`;

export function ClinicRows({ clinics }: { clinics: RowClinic[] }) {
  return (
    <div className="x-list">
      {clinics.map((c) => (
        <article className="x-row" key={c.slug}>
          <div className="x-ava" aria-hidden="true">
            {initials(c.name)}
            {c.image && <img src={c.image} alt="" loading="lazy" width={68} height={68} />}
          </div>
          <div style={{ minWidth: 0 }}>
            <h3><A href={`/clinic/${c.slug}`}>{c.name}</A></h3>
            {c.address && <p>{c.address.replace(/, (USA|United States)$/, '')}</p>}
            {c.open && <WeekDots days={c.open.days} />}
            <div className="x-chips">
              {c.verified ? <span className="x-tag peri">Verified practice</span> : c.claimed ? <span className="x-tag peri">Claimed</span> : <span className="x-tag">{c.record ? 'From public records' : 'Not yet claimed'}</span>}
              {c.tags?.map((t) => <span key={t} className="x-tag ember">{t}</span>)}
            </div>
          </div>
          <div className="x-actions">
            {c.phone && <a className="x-btn ghost" href={telHref(c.phone)}>Call</a>}
            {c.record || !ONLINE_REQUESTS
              ? <A className="x-btn" href={`/clinic/${c.slug}`}>Details</A>
              : (
                <>
                  <A className="x-btn ghost" href={`/clinic/${c.slug}`}>Hours</A>
                  <A className="x-btn" href={`/book/${c.id}`} rel="nofollow">Request</A>
                </>
              )}
          </div>
        </article>
      ))}
    </div>
  );
}

export function Faq({ items, heading }: { items: { q: string; a: string }[]; heading: string }) {
  if (!items.length) return null;
  return (
    <section className="x-section x-faq">
      <h2>{heading}</h2>
      {items.map((f, i) => (
        <details key={f.q} open={i === 0}>
          <summary>{f.q}</summary>
          <p>{f.a}</p>
        </details>
      ))}
    </section>
  );
}

export function LinkCloud({ items }: { items: { href: string; label: string; note?: string }[] }) {
  return (
    <div className="x-links">
      {items.map((l) => <A key={l.href} href={l.href}>{l.label}{l.note && <span>{l.note}</span>}</A>)}
    </div>
  );
}

export function SearchBar({ cities, treatments, plans, city = '', treatment = '' }: {
  cities: { value: string; label: string; state: string }[]; treatments: { slug: string; name: string }[]; city?: string; treatment?: string;
  plans?: { slug: string; name: string }[];
}) {
  const states = [...new Set(cities.map((c) => c.state))];
  return (
    <form className={plans?.length ? 'x-search three' : 'x-search'} action="/api/go" method="get">
      <label>
        Location
        <select name="city" required defaultValue={city}>
          <option value="" disabled>Choose a city</option>
          {states.map((s) => (
            <optgroup key={s} label={s}>
              {cities.filter((c) => c.state === s).map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
            </optgroup>
          ))}
        </select>
      </label>
      <label>
        Treatment
        <select name="treatment" defaultValue={treatment}>
          <option value="">Any dentist</option>
          {treatments.map((t) => <option key={t.slug} value={t.slug}>{t.name}</option>)}
        </select>
      </label>
      {plans && plans.length > 0 && (
        <label>
          Insurance
          <select name="plan" defaultValue="">
            <option value="">Any or none</option>
            {plans.map((p) => <option key={p.slug} value={p.slug}>{p.name}</option>)}
          </select>
        </label>
      )}
      <button className="x-btn" type="submit">Search</button>
    </form>
  );
}

export const weekRows = (week: Week) => [1, 2, 3, 4, 5, 6, 0].map((d) => ({ day: DAYS[d], index: d, value: week[d] ? `${clock(week[d]![0])} – ${clock(week[d]![1])}` : 'Closed' }));
