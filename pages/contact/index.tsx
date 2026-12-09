import { useState } from 'react';
import { Frame } from '@/dir/chrome';
import { PageNotes } from '@/dir/PageNotes';
import { SEOHead } from '@/components/seo/SEOHead';
import { A, Crumbs, telHref } from '@/dir/parts';
import { supabase } from '@/integrations/supabase/client';
import { useSiteSettings } from '@/hooks/useSiteSettings';

const TOPICS = ['Correct a listing', 'Remove a listing', 'Help with a request', 'List or claim my practice', 'Something else'];

export default function ContactPage() {
  const { data: settings } = useSiteSettings();
  const details = settings?.contactDetails;
  const [form, setForm] = useState({ topic: TOPICS[0], name: '', email: '', phone: '', message: '' });
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [error, setError] = useState('');
  const field = (key: keyof typeof form) => ({
    value: form[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setForm({ ...form, [key]: e.target.value }),
  });

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (form.name.trim().length < 2) return setError('Enter your name.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) return setError('Enter a valid email address.');
    if (form.message.trim().length < 10) return setError('Tell us a little more in the message.');
    setError('');
    setState('sending');
    const { error: failed } = await supabase.from('leads').insert({
      patient_name: form.name.trim(),
      patient_email: form.email.trim(),
      patient_phone: form.phone.trim() || 'N/A',
      message: `[${form.topic}]\n${form.message.trim()}`,
      source: 'contact-form',
      status: 'new',
    });
    if (failed) {
      setState('idle');
      return setError('The message could not be sent. Please try again.');
    }
    setState('sent');
  }

  return (
    <Frame>
      <SEOHead title="Contact AppointPanda" description="Report a wrong listing, ask for a removal, get help with a request or ask about listing your practice." canonical="/contact" />
      <div className="x-wrap">
        <div className="x-hero">
          <Crumbs items={[{ name: 'Home', href: '/' }, { name: 'Contact', href: '/contact' }]} />
          <h1 className="x-h1">Contact us <em>about a listing or a request</em></h1>
          <p className="x-lead">We are a directory, not a dental office. For anything about your treatment, call your dentist.</p>
        </div>
        <div className="x-two">
          <div className="x-card">
            {state === 'sent' ? (
              <p role="status"><strong>Message sent.</strong> We will reply to {form.email}.</p>
            ) : (
              <form onSubmit={send} noValidate>
                <label className="x-field">Topic<select {...field('topic')}>{TOPICS.map((t) => <option key={t}>{t}</option>)}</select></label>
                <label className="x-field">Your name<input autoComplete="name" maxLength={100} {...field('name')} /></label>
                <label className="x-field">Email<input type="email" autoComplete="email" maxLength={200} {...field('email')} /></label>
                <label className="x-field">Phone (optional)<input type="tel" autoComplete="tel" maxLength={20} {...field('phone')} /></label>
                <label className="x-field">Message<textarea rows={5} maxLength={2000} {...field('message')} /></label>
                {error && <p className="x-error" role="alert">{error}</p>}
                <button className="x-btn" style={{ marginTop: 16, minHeight: 48 }} disabled={state === 'sending'}>{state === 'sending' ? 'Sending…' : 'Send message'}</button>
              </form>
            )}
          </div>
          <aside className="x-aside">
            {(details?.support_phone || details?.support_email) && (
              <div className="x-card">
                <h3>Reach us directly</h3>
                {details.support_phone && <p style={{ marginTop: 8 }}><a href={telHref(details.support_phone)}>{details.support_phone}</a></p>}
                {details.support_email && <p><a href={`mailto:${details.support_email}`}>{details.support_email}</a></p>}
              </div>
            )}
            <div className="x-card">
              <h3>Faster routes</h3>
              <p style={{ marginTop: 8 }}><A href="/claim-profile">Claim your listing</A></p>
              <p><A href="/list-your-practice">Add a missing practice</A></p>
              <p><A href="/faq">Read common questions</A></p>
            </div>
          </aside>
        </div>
      </div>
      <PageNotes path="/contact" />
    </Frame>
  );
}
