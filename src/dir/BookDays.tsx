// Next open days as shortcuts into the request form. Worked out in the browser so they never go stale.
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { DAYS } from './parts';

export function BookDays({ id, week }: { id: string; week: ([string, string] | null)[] }) {
  const [days, setDays] = useState<Date[]>([]);
  useEffect(() => {
    const list: Date[] = [];
    const d = new Date();
    for (let i = 0; i < 40 && list.length < 5; i++) {
      d.setDate(d.getDate() + 1);
      if (week[d.getDay()]) list.push(new Date(d));
    }
    setDays(list);
  }, [week]);

  if (!days.length) return null;
  return (
    <div className="x-bookdays">
      <span>Ask for a time on</span>
      {days.map((d) => (
        <Link key={d.getTime()} prefetch={false} rel="nofollow"
          href={`/book/${id}?day=${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`}>
          <small>{DAYS[d.getDay()].slice(0, 3)}</small>
          <b>{d.getDate()}</b>
        </Link>
      ))}
    </div>
  );
}
