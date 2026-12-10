// Claiming a listing: find the practice, sign in, send a request. Nothing is granted here.
// A person on the AppointPanda team phones the practice on its public number first.
import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { A } from './parts';

type Practice = { id: string; name: string; address: string | null; phone: string | null; claim_status: string | null };

const COLUMNS = 'id,name,address,phone,claim_status';
const ROLES = ['Owner', 'Dentist at the practice', 'Office manager', 'Other staff'];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const shortAddress = (a: string | null) => a?.replace(/, (USA|United States)$/, '') ?? '';

export function Claim() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [found, setFound] = useState<Practice[] | null>(null);
  const [practice, setPractice] = useState<Practice | null>(null);

  // A practice page links here with the name; the sign-up email links back with the id.
  useEffect(() => {
    if (!router.isReady) return;
    const id = String(router.query.practice ?? '');
    const name = String(router.query.clinic ?? '');
    if (/^[0-9a-f-]{36}$/i.test(id)) {
      supabase.from('clinics').select(COLUMNS).eq('id', id).eq('is_active', true).maybeSingle()
        .then(({ data }) => data && setPractice(data as Practice));
    } else if (name) setQuery(name.slice(0, 80));
  }, [router.isReady, router.query.practice, router.query.clinic]);

  useEffect(() => {
    const q = query.replace(/[%_]/g, ' ').trim();
    if (q.length < 3) { setFound(null); return; }
    let live = true;
    const wait = setTimeout(async () => {
      const { data } = await supabase.from('clinics').select(COLUMNS).ilike('name', `%${q}%`).eq('is_active', true).order('name').limit(8);
      if (live) setFound((data ?? []) as Practice[]);
    }, 300);
    return () => { live = false; clearTimeout(wait); };
  }, [query]);

  if (!practice) {
    return (
      <div className="x-card x-claim">
        <h2>Find your practice</h2>
        <label className="x-field">Practice name
          <input value={query} onChange={(e) => setQuery(e.target.value)} maxLength={80} placeholder="Type at least three letters" />
        </label>
        {found?.length === 0 && <p className="x-sub">No match. Try a shorter part of the name, or <A href="/list-your-practice">add your practice</A>.</p>}
        <ul className="x-claim-list">
          {found?.map((p) => (
            <li key={p.id}>
              <div><strong>{p.name}</strong><span>{shortAddress(p.address)}</span></div>
              {p.claim_status === 'claimed'
                ? <span className="x-chip">Already claimed</span>
                : <button type="button" className="x-btn" onClick={() => setPractice(p)}>This is mine</button>}
            </li>
          ))}
        </ul>
        <p className="x-fine">Someone else claimed your practice? <A href="/contact">Tell us</A>.</p>
      </div>
    );
  }

  return (
    <div className="x-card x-claim">
      <button type="button" className="x-btn ghost" onClick={() => setPractice(null)}>← Choose another</button>
      <h2>{practice.name}</h2>
      <p className="x-sub">{shortAddress(practice.address)}</p>
      {practice.claim_status === 'claimed'
        ? <p>This listing is already claimed. If that is wrong, <A href="/contact">contact us</A>.</p>
        : isLoading ? <p className="x-sub">Loading…</p>
        : user ? <Request key={user.id} practice={practice} userId={user.id} email={user.email ?? ''} />
        : <Account practiceId={practice.id} />}
    </div>
  );
}

function Account({ practiceId }: { practiceId: string }) {
  const [creating, setCreating] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const [sent, setSent] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!EMAIL.test(email.trim())) return setProblem('Enter a valid email address.');
    if (creating && password.length < 8) return setProblem('Use at least 8 characters for the password.');
    setBusy(true);
    setProblem('');
    const credentials = { email: email.trim(), password };
    const { data, error } = creating
      ? await supabase.auth.signUp({ ...credentials, options: { emailRedirectTo: `${window.location.origin}/claim-profile?practice=${practiceId}` } })
      : await supabase.auth.signInWithPassword(credentials);
    setBusy(false);
    if (error) return setProblem(error.message);
    if (creating && !data.session) setSent(true);
  }

  if (sent) return <p><strong>Check your email.</strong> Open the link we sent to {email.trim()} to confirm your account. It brings you back here. If you already have an account, sign in instead.</p>;

  return (
    <form onSubmit={submit} noValidate>
      <p>{creating ? 'Create an account for yourself first.' : 'Sign in to continue.'}</p>
      <label className="x-field">Email<input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={120} /></label>
      <label className="x-field">Password<input type="password" autoComplete={creating ? 'new-password' : 'current-password'} value={password} onChange={(e) => setPassword(e.target.value)} maxLength={72} /></label>
      {problem && <p className="x-error" role="alert">{problem}</p>}
      <div className="x-chips">
        <button className="x-btn" type="submit" disabled={busy}>{busy ? 'Please wait…' : creating ? 'Create account' : 'Sign in'}</button>
        <button className="x-btn ghost" type="button" onClick={() => { setCreating(!creating); setProblem(''); }}>{creating ? 'I have an account' : 'I need an account'}</button>
      </div>
      <p className="x-fine">By continuing you accept the <A href="/terms">terms</A> and <A href="/privacy">privacy policy</A>.</p>
    </form>
  );
}

function Request({ practice, userId, email }: { practice: Practice; userId: string; email: string }) {
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [workEmail, setWorkEmail] = useState(email);
  const [phone, setPhone] = useState('');
  const [state, setState] = useState<'checking' | 'form' | 'sending' | 'sent'>('checking');
  const [problem, setProblem] = useState('');

  useEffect(() => {
    supabase.from('claim_requests').select('id').eq('clinic_id', practice.id).eq('user_id', userId).eq('status', 'pending').limit(1)
      .then(({ data }) => setState((s) => (s !== 'checking' ? s : data?.length ? 'sent' : 'form')));
  }, [practice.id, userId]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2) return setProblem('Enter your full name.');
    if (!role) return setProblem('Choose your role at the practice.');
    if (!EMAIL.test(workEmail.trim())) return setProblem('Enter a valid email address.');
    if (phone.replace(/\D/g, '').length < 10) return setProblem('Enter a phone number with area code.');
    setState('sending');
    setProblem('');
    const { error } = await supabase.from('claim_requests').insert({
      clinic_id: practice.id,
      user_id: userId,
      status: 'pending',
      claim_type: 'manual_review',
      verification_method: 'manual',
      requester_name: name.trim(),
      requester_phone: phone.trim(),
      business_email: workEmail.trim(),
      admin_notes: `Role: ${role}`,
    });
    if (error) { setState('form'); return setProblem('The request could not be sent. Please try again, or contact us.'); }
    setState('sent');
  }

  if (state === 'checking') return <p className="x-sub">Loading…</p>;
  if (state === 'sent') {
    return (
      <>
        <p><strong>Your request is waiting for review.</strong> Nothing changes on the listing yet.</p>
        <p>We confirm every claim by phoning the practice{practice.phone ? ` on ${practice.phone}` : ''}. Let your front desk know to expect the call.</p>
      </>
    );
  }
  return (
    <form onSubmit={submit} noValidate>
      <label className="x-field">Your full name<input autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={100} /></label>
      <label className="x-field">Your role
        <select value={role} onChange={(e) => setRole(e.target.value)}>
          <option value="">Choose one</option>
          {ROLES.map((r) => <option key={r}>{r}</option>)}
        </select>
      </label>
      <label className="x-field">Work email<input type="email" autoComplete="email" value={workEmail} onChange={(e) => setWorkEmail(e.target.value)} maxLength={120} /></label>
      <label className="x-field">Your phone<input type="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={20} /></label>
      {problem && <p className="x-error" role="alert">{problem}</p>}
      <div className="x-chips"><button className="x-btn" type="submit" disabled={state === 'sending'}>{state === 'sending' ? 'Sending…' : 'Send claim request'}</button></div>
    </form>
  );
}
