// What counts as a dental practice, shared with scripts/practice-crawler.
import rules from './content/not-dental.json';

const dental = new RegExp(rules.dental, 'i');
const never = new RegExp(rules.never, 'i');
const unlessDental = new RegExp(rules.unlessDental, 'i');

/** Some names arrive in decorative Unicode letters. */
export const tidyName = (name: string) => name.normalize('NFKC').trim();

/** Shops, vets, post offices and similar that slipped into the listings are not shown. */
export function isDentalListing(name: string) {
  const n = tidyName(name);
  if (/^babucha dental practice$/i.test(n)) return false; // our own test listing
  return !never.test(n) && (dental.test(n) || !unlessDental.test(n));
}
