// One-screen appointment request: tap a reason, a day and a time, add contact details.
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/integrations/supabase/client';
import { useCaptcha } from '@/hooks/useCaptcha';
import { clock, telHref, DAYS } from './parts';

export type BookingClinic = {
  id: string; name: string; slug: string; address: string | null; phone: string | null; claimed: boolean;
};
export type BookingProps = {
  clinic: BookingClinic;
  week: ([string, string] | null)[] | null;
  treatments: { id: string; slug: string; name: string }[];
};

const REASONS: [string, string | null][] = [
  ['Check-up or cleaning', 'dental-checkup'],
  ['Tooth pain or urgent', 'emergency-dental-care'],
  ['Filling or repair', 'dental-fillings'],
  ['Crown', 'dental-crowns'],
  ['Implant', 'dental-implants'],
  ['Braces or aligners', 'braces'],
  ['Whitening', 'teeth-whitening'],
  ['Not sure yet', null],
];

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const fromIso = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const longDate = (s: string) => fromIso(s).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

// With no listed hours we offer ordinary weekday times and say so.
const FALLBACK: ([string, string] | null)[] = [null, ['09:00', '17:00'], ['09:00', '17:00'], ['09:00', '17:00'], ['09:00', '17:00'], ['09:00', '17:00'], null];

function slots([open, close]: [string, string]) {
  const mins = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
  const end = mins(close) > mins(open) ? mins(close) : 24 * 60;
  const out: string[] = [];
  for (let m = mins(open); m <= end - 30; m += 60) out.push(`${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`);
  return out;
}

const clean = (s: string) => s.replace(/[<>]/g, '').trim();

export function Booking({ clinic, week, treatments }: BookingProps) {
  const hours = week ?? FALLBACK;
  const { executeCaptcha } = useCaptcha();
  const [days, setDays] = useState<string[]>([]);
  const [reason, setReason] = useState('');
  const [other, setOther] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [note, setNote] = useState('');
  const [problem, setProblem] = useState<{ field: string; text: string } | null>(null);
  const [state, setState] = useState<'form' | 'sending' | 'sent'>('form');
  const refs = useRef<Record<string, HTMLElement | null>>({});

  // Dates depend on the visitor's clock, so they are worked out after loading.
  useEffect(() => {
    const list: string[] = [];
    const d = new Date();
    for (let i = 0; i < 60 && list.length < 12; i++) {
      d.setDate(d.getDate() + 1);
      if (hours[d.getDay()]) list.push(iso(d));
    }
    setDays(list);
    const wanted = new URLSearchParams(window.location.search).get('day');
    if (wanted && list.includes(wanted)) setDate(wanted);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const day = date ? hours[fromIso(date).getDay()] : null;
  const times = useMemo(() => (day ? slots(day) : []), [day]);
  const groups = [
    ['Morning', times.filter((t) => t < '12:00')],
    ['Afternoon', times.filter((t) => t >= '12:00' && t < '17:00')],
    ['Evening', times.filter((t) => t >= '17:00')],
  ].filter(([, list]) => list.length) as [string, string[]][];

  const reasonLabel = reason === 'other' ? treatments.find((t) => t.id === other)?.name : reason;

  function check(): { field: string; text: string } | null {
    if (!reasonLabel) return { field: 'reason', text: 'Choose what you need.' };
    if (!date) return { field: 'date', text: 'Choose a day.' };
    if (!time) return { field: 'time', text: 'Choose a time.' };
    if (clean(name).length < 2) return { field: 'name', text: 'Enter your name.' };
    if (phone.replace(/\D/g, '').length < 10) return { field: 'phone', text: 'Enter a 10-digit phone number.' };
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) return { field: 'email', text: 'Enter a valid email address.' };
    return null;
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const found = check();
    setProblem(found);
    if (found) {
      const el = refs.current[found.field];
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      (el?.querySelector('input, button, select') as HTMLElement | null)?.focus({ preventScroll: true });
      return;
    }
    setState('sending');
    try {
      if (!(await executeCaptcha())) throw new Error('captcha');
      const id = crypto.randomUUID();
      const slug = REASONS.find(([label]) => label === reason)?.[1];
      const treatmentId = reason === 'other' ? other : treatments.find((t) => t.slug === slug)?.id ?? null;
      const { error } = await supabase.from('appointments').insert({
        id,
        clinic_id: clinic.id,
        patient_name: clean(name),
        patient_phone: phone.trim(),
        patient_email: email.trim(),
        treatment_id: treatmentId,
        preferred_date: date,
        preferred_time: time,
        notes: clean(note) || null,
        status: 'pending',
        source: 'website',
        // Requests for unclaimed practices go to the team's "unassigned" queue.
        ...(clinic.claimed ? {} : { is_assigned: false }),
      });
      if (error) throw error;
      supabase.functions.invoke('send-booking-email', { body: { appointmentId: id, type: 'new_booking', newStatus: 'pending' } }).catch(() => {});
      setState('sent');
      window.scrollTo({ top: 0 });
    } catch {
      setState('form');
      setProblem({ field: 'send', text: `The request could not be sent. Please try again${clinic.phone ? `, or call ${clinic.phone}` : ''}.` });
    }
  }

  const directions = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${clinic.name} ${clinic.address ?? ''}`)}`;
  const error = (field: string) => problem?.field === field && <p className="x-error" role="alert">{problem.text}</p>;
  const set = (field: string) => (el: HTMLElement | null) => { refs.current[field] = el; };

  if (state === 'sent') {
    return (
      <div className="x-done x-card">
        <div className="x-tick" aria-hidden="true">✓</div>
        <h1>Request sent</h1>
        <p><strong>{reasonLabel}</strong><br />{longDate(date)} at {clock(time)}<br />{clinic.name}</p>
        <p>
          {clinic.claimed
            ? 'This is not a confirmed appointment yet. The practice will contact you.'
            : 'This is not a confirmed appointment. The practice has not joined AppointPanda yet, so please call it to book the time.'}
        </p>
        <div className="x-chips" style={{ justifyContent: 'center' }}>
          {clinic.phone && <a className="x-btn" href={telHref(clinic.phone)}>Call {clinic.phone}</a>}
          <a className="x-btn ghost" href={directions} target="_blank" rel="noopener">Directions</a>
          <Link className="x-btn ghost" href={`/clinic/${clinic.slug}`} prefetch={false}>Back to the practice</Link>
        </div>
      </div>
    );
  }

  return (
    <form className="x-book" onSubmit={send} noValidate>
      <div className="x-book-main">
        <header>
          <h1>Request an appointment</h1>
          <p>{clinic.name}{clinic.address ? ` · ${clinic.address.replace(/, (USA|United States)$/, '')}` : ''}</p>
        </header>

        {!clinic.claimed && (
          <div className="x-notice">
            <p><strong>Calling is quickest.</strong> This practice has not joined AppointPanda, so a request here is not delivered to it automatically.</p>
            {clinic.phone && <a className="x-btn" href={telHref(clinic.phone)}>Call {clinic.phone}</a>}
          </div>
        )}

        <fieldset className="x-card" ref={set('reason')}>
          <legend>What do you need?</legend>
          <div className="x-picks">
            {REASONS.map(([label]) => (
              <button type="button" key={label} aria-pressed={reason === label} onClick={() => setReason(label)}>{label}</button>
            ))}
          </div>
          <label className="x-field">
            Something else
            <select value={reason === 'other' ? other : ''} onChange={(e) => { setOther(e.target.value); setReason(e.target.value ? 'other' : ''); }}>
              <option value="">Pick from all treatments</option>
              {treatments.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </label>
          {error('reason')}
        </fieldset>

        <fieldset className="x-card" ref={set('date')}>
          <legend>Which day suits you?</legend>
          {!week && <p className="x-sub">This practice has not listed its hours. Choose the time you would prefer.</p>}
          <div className="x-daystrip">
            {days.length === 0 && <span className="x-sub">Loading days…</span>}
            {days.map((d) => (
              <button type="button" key={d} aria-pressed={date === d} onClick={() => { setDate(d); setTime(''); }}>
                <small>{DAYS[fromIso(d).getDay()].slice(0, 3)}</small>
                <b>{fromIso(d).getDate()}</b>
                <small>{fromIso(d).toLocaleDateString('en-US', { month: 'short' })}</small>
              </button>
            ))}
          </div>
          {error('date')}
          <div ref={set('time')}>
            {date && groups.map(([label, list]) => (
              <div key={label} className="x-slotgroup">
                <span>{label}</span>
                <div className="x-picks">
                  {list.map((t) => <button type="button" key={t} aria-pressed={time === t} onClick={() => setTime(t)}>{clock(t)}</button>)}
                </div>
              </div>
            ))}
            {error('time')}
          </div>
        </fieldset>

        <fieldset className="x-card">
          <legend>How can you be reached?</legend>
          <label className="x-field" ref={set('name')}>Full name<input autoComplete="name" value={name} maxLength={100} onChange={(e) => setName(e.target.value)} />{error('name')}</label>
          <label className="x-field" ref={set('phone')}>Mobile phone<input type="tel" inputMode="tel" autoComplete="tel" value={phone} maxLength={20} onChange={(e) => setPhone(e.target.value)} />{error('phone')}</label>
          <label className="x-field" ref={set('email')}>Email<input type="email" inputMode="email" autoComplete="email" value={email} maxLength={120} onChange={(e) => setEmail(e.target.value)} />{error('email')}</label>
          <label className="x-field">Anything the practice should know? (optional)<textarea rows={3} value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} /></label>
        </fieldset>
      </div>

      <aside className="x-book-side x-card">
        <h2>Your request</h2>
        <dl>
          <div><dt>Visit</dt><dd>{reasonLabel || '—'}</dd></div>
          <div><dt>When</dt><dd>{date ? `${longDate(date)}${time ? `, ${clock(time)}` : ''}` : '—'}</dd></div>
        </dl>
        <button className="x-btn" type="submit" disabled={state === 'sending'}>{state === 'sending' ? 'Sending…' : 'Send request'}</button>
        {error('send')}
        <p className="x-fine">Free. Your details are used for this request. <Link href="/privacy" prefetch={false}>Privacy</Link></p>
      </aside>
    </form>
  );
}
