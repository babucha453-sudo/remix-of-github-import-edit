// A practice that is not listed sends its details here. They go to the team's inbox;
// nothing is published until someone has phoned the practice.
import { useState } from 'react';
import { Frame } from '@/dir/chrome';
import { PageNotes } from '@/dir/PageNotes';
import { SEOHead } from '@/components/seo/SEOHead';
import { A, Crumbs } from '@/dir/parts';
import { supabase } from '@/integrations/supabase/client';

const FIELDS = [
  ['practice', 'Practice name', 'organization', 'text', 120],
  ['address', 'Street address, city, state and ZIP', 'street-address', 'text', 200],
  ['frontDesk', 'Practice phone number', 'tel', 'tel', 20],
  ['website', 'Website (optional)', 'url', 'url', 160],
  ['name', 'Your name', 'name', 'text', 100],
  ['email', 'Your email', 'email', 'email', 120],
] as const;

type Key = (typeof FIELDS)[number][0] | 'hours';
const EMPTY: Record<Key, string> = { practice: '', address: '', frontDesk: '', website: '', name: '', email: '', hours: '' };

export default function ListYourPractice() {
  const [form, setForm] = useState(EMPTY);
  const [state, setState] = useState<'form' | 'sending' | 'sent'>('form');
  const [problem, setProblem] = useState('');
  const set = (key: Key) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm({ ...form, [key]: e.target.value });

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const v = Object.fromEntries(Object.entries(form).map(([k, s]) => [k, s.trim()])) as typeof EMPTY;
    if (v.practice.length < 3) return setProblem('Enter the practice name.');
    if (v.address.length < 8) return setProblem('Enter the street address.');
    if (v.frontDesk.replace(/\D/g, '').length < 10) return setProblem('Enter the practice phone number with area code.');
    if (v.name.length < 2) return setProblem('Enter your name.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email)) return setProblem('Enter a valid email address.');
    setState('sending');
    setProblem('');
    const { error } = await supabase.from('leads').insert({
      patient_name: v.name,
      patient_email: v.email,
      patient_phone: v.frontDesk,
      message: `[NEW PRACTICE]\nPractice: ${v.practice}\nAddress: ${v.address}\nPhone: ${v.frontDesk}\nWebsite: ${v.website || '-'}\nHours: ${v.hours || '-'}`,
      source: 'list-your-practice',
      status: 'new',
    });
    if (error) { setState('form'); return setProblem('Your details could not be sent. Please try again, or contact us.'); }
    setState('sent');
  }

  return (
    <Frame>
      <SEOHead title="List Your Dental Practice" description="Add a dental practice that is not in the directory. Send the details; we phone the practice to confirm them before the page goes live." canonical="/list-your-practice" />
      <div className="x-wrap">
        <div className="x-hero">
          <Crumbs items={[{ name: 'Home', href: '/' }, { name: 'List your practice', href: '/list-your-practice' }]} />
          <h1 className="x-h1">Add your <em>dental practice</em></h1>
          <p className="x-lead">For practices in California, Massachusetts, Connecticut and New Jersey. Already listed? <A href="/claim-profile">Claim your page</A>.</p>
        </div>
        <div className="x-card x-claim">
          {state === 'sent' ? (
            <>
              <h2>Thank you</h2>
              <p>We have your details. We will phone the practice to confirm them before anything is published.</p>
              <div className="x-chips"><A className="x-btn" href="/">Back to the homepage</A></div>
            </>
          ) : (
            <form onSubmit={send} noValidate>
              {FIELDS.map(([key, label, auto, type, max]) => (
                <label key={key} className="x-field">{label}<input type={type} autoComplete={auto} maxLength={max} value={form[key]} onChange={set(key)} /></label>
              ))}
              <label className="x-field">Opening hours (optional)<textarea rows={3} maxLength={400} value={form.hours} onChange={set('hours')} /></label>
              {problem && <p className="x-error" role="alert">{problem}</p>}
              <div className="x-chips"><button className="x-btn" type="submit" disabled={state === 'sending'}>{state === 'sending' ? 'Sending…' : 'Send details'}</button></div>
              <p className="x-fine">By sending this you accept the <A href="/terms">terms</A> and <A href="/privacy">privacy policy</A>.</p>
            </form>
          )}
        </div>
      </div>
      <PageNotes path="/list-your-practice" />
    </Frame>
  );
}
