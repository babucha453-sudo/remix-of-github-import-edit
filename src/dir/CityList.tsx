// Filters over a city's practices. Without a filter the saved, paged list is shown.
import { useState } from 'react';
import { ClinicRows, type RowClinic } from './parts';

const FILTERS: [string, (c: RowClinic) => boolean][] = [
  ['Open Saturday', (c) => Boolean(c.open && c.open.days & 64)],
  ['Open Sunday', (c) => Boolean(c.open && c.open.days & 1)],
  ['Evenings', (c) => Boolean(c.open?.late)],
  ['Early mornings', (c) => Boolean(c.open?.early)],
  ['Takes online requests', (c) => c.claimed],
];

export function CityList({ all, city, children }: { all: RowClinic[]; city: string; children: React.ReactNode }) {
  const [on, setOn] = useState<string[]>([]);
  const [term, setTerm] = useState('');
  const [limit, setLimit] = useState(24);
  const q = term.trim().toLowerCase();
  const active = on.length > 0 || q.length > 1;
  const usable = FILTERS.filter(([, test]) => all.some(test));
  const found = active
    ? all.filter((c) => usable.every(([label, test]) => !on.includes(label) || test(c)) && (q.length < 2 || `${c.name} ${c.address ?? ''}`.toLowerCase().includes(q)))
    : [];

  return (
    <>
      {all.length > 3 && (
        <div className="x-filters">
          <input type="search" value={term} onChange={(e) => { setTerm(e.target.value); setLimit(24); }} placeholder="Name, street or ZIP" aria-label={`Search ${city} practices`} />
          <div className="x-picks">
            {usable.map(([label]) => (
              <button type="button" key={label} aria-pressed={on.includes(label)}
                onClick={() => { setOn(on.includes(label) ? on.filter((x) => x !== label) : [...on, label]); setLimit(24); }}>
                {label}
              </button>
            ))}
          </div>
        </div>
      )}
      <p className="x-count" aria-live="polite">{active ? `${found.length} of ${all.length} practices match` : ''}</p>
      {active ? (
        <>
          <ClinicRows clinics={found.slice(0, limit)} />
          {found.length > limit && <button type="button" className="x-btn ghost" style={{ marginTop: 14 }} onClick={() => setLimit(limit + 24)}>Show more</button>}
          {found.length === 0 && <p className="x-card">No practice matches. Remove a filter.</p>}
        </>
      ) : children}
    </>
  );
}
