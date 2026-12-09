import { A } from './parts';

type Block = { h: string; p?: string[]; list?: string[] };
type Notes = { blocks: Block[]; links: [string, string][] };

// Written for one page each. Shown below the page's own tool or form.
export const PAGE_NOTES: Record<string, Notes> = {
  '/contact': {
    blocks: [
      { h: 'Correcting a listing', p: ['Send the practice name, the address of its page on this site and what is wrong. Hours, phone numbers and addresses matter most, because people plan a visit around them. If you work at the practice, say so, since claiming the listing lets you make changes yourself.'] },
      { h: 'Removing a listing', p: ['If a practice has closed, moved out of the area or should not appear here, tell us which one and how you are connected to it. A listing shown twice is worth reporting too: send both page addresses.'] },
      { h: 'Questions about an appointment request', p: ['A request is not a confirmed booking. The time is only set once the dental office agrees it with you. To change or cancel an agreed visit, or if the matter is urgent, phone the office directly. The number is on its page.'] },
      { h: 'Your own details', p: ['To ask what you have sent us, or to have it deleted, choose “Something else” and write from the email address you used. Please leave medical records, insurance numbers and payment details out of your message.'] },
    ],
    links: [['Privacy policy', '/privacy'], ['How the directory works', '/how-it-works'], ['Emergency dental help', '/emergency-dentist']],
  },
  '/claim-profile': {
    blocks: [
      { h: 'Who can claim a listing', p: ['An owner, a dentist at the practice or someone the practice has asked to look after it, such as an office manager. One listing stands for one location, so a group with three offices has three pages to claim.'] },
      { h: 'Worth fixing first', list: ['Opening hours for each day, including the days you are closed.', 'A phone number that is answered by the front desk.', 'The street address with suite or floor, so patients find the door.', 'The treatments you actually provide, so people do not call for work you refer elsewhere.', 'Photos of your own office and team that you have the right to use.'] },
      { h: 'If your practice is not listed', p: ['Search by a shorter part of the name first, and try the previous name if the office changed hands. If it still does not appear, add it as a new practice. That avoids two pages competing for the same office.'] },
    ],
    links: [['Add a missing practice', '/list-your-practice'], ['Plans for practices', '/pricing'], ['Contact us', '/contact']],
  },
  '/list-your-practice': {
    blocks: [
      { h: 'What to have ready', list: ['The practice name exactly as it appears on your door and website.', 'Street address, including suite number, and the town it is really in.', 'Front desk phone number and a work email address.', 'Opening hours for all seven days.', 'The treatments you provide in house.'] },
      { h: 'Where your page appears', p: ['A listing sits on the page for its town or city, where visitors can narrow the list by Saturday, Sunday, evening and early morning hours. Accurate hours decide which of those lists you are in. The directory currently covers California, Massachusetts, Connecticut and New Jersey.'] },
      { h: 'Appointment requests', p: ['Listing a practice is separate from the paid plans. A claimed practice can see and manage requests from its dashboard. See the pricing page for what each plan includes before you choose one.'] },
    ],
    links: [['Claim an existing listing', '/claim-profile'], ['Plans for practices', '/pricing'], ['How the directory works', '/how-it-works']],
  },
  '/emergency-dentist': {
    blocks: [
      { h: 'Call 911 or go to an emergency room if', list: ['Swelling makes it hard to breathe, swallow or open your mouth.', 'Swelling spreads towards the eye or down the neck, especially with a fever.', 'Bleeding does not slow after steady pressure with clean gauze.', 'You may have a broken jaw, or you hit your head and feel confused or sick.'] },
      { h: 'A knocked-out adult tooth', p: ['Time matters. Pick it up by the white crown, not the root. If it is dirty, rinse it briefly without scrubbing. Put it back in its socket if you can do so gently, or keep it in milk, and get to a dentist within the hour. Do not push a baby tooth back in; call a dentist for advice.'] },
      { h: 'What to say when you phone', p: ['Lead with what happened and when. Mention swelling, fever, bleeding, medicines you take, especially blood thinners, and any allergies. Ask whether they can see you today, what the visit costs before treatment and whether they take your insurance. If they cannot fit you in, ask who they send urgent patients to.'] },
      { h: 'Without a regular dentist or insurance', p: ['Dental schools and community health centers often charge less, some on a sliding scale. An emergency room can treat infection and pain but usually cannot repair the tooth, so a dental visit is still needed afterwards.'] },
    ],
    links: [['What emergency dental care involves', '/services/emergency-dental-care'], ['Root canal treatment', '/services/root-canal-treatment'], ['Tooth extraction', '/services/tooth-extraction']],
  },
  '/tools/dental-cost-calculator': {
    blocks: [
      { h: 'Why one treatment has many prices', p: ['A fee depends on which tooth it is, how much work it needs, the material used, whether a specialist does it and what is charged separately. X-rays, the examination, sedation, a build-up under a crown or the crown after a root canal can each be their own line.'] },
      { h: 'Getting a figure you can rely on', list: ['Ask for a written treatment plan with the procedure code for every item.', 'Ask what is not included and what could be added once work begins.', 'Send the plan to your insurer and ask for a pre-treatment estimate.', 'Check your deductible, your yearly maximum and any waiting period.', 'For large work, a second written opinion is reasonable.'] },
      { h: 'Ways to lower the cost', p: ['Ask about a discount for paying without insurance, an in-house membership plan or paying in stages, and read the terms of any dental credit card for deferred interest. Dental school clinics and community health centers are often cheaper, with longer appointments or waits.'] },
    ],
    links: [['Insurance guide', '/insurance'], ['Dental implants', '/services/dental-implants'], ['Dental crowns', '/services/dental-crowns']],
  },
};

export function PageNotes({ path }: { path: string }) {
  const notes = PAGE_NOTES[path];
  if (!notes) return null;
  return (
    <section className="x-wrap x-section">
      <div className="x-prose x-notes">
        {notes.blocks.map((b) => (
          <div key={b.h}>
            <h2>{b.h}</h2>
            {b.p?.map((t) => <p key={t}>{t}</p>)}
            {b.list && <ul>{b.list.map((t) => <li key={t}>{t}</li>)}</ul>}
          </div>
        ))}
        <p className="x-notes-links">{notes.links.map(([label, href], i) => <span key={href}>{i > 0 && ' · '}<A href={href}>{label}</A></span>)}</p>
      </div>
    </section>
  );
}
