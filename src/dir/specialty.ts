// No practice has treatments linked in the database, so the only honest specialty
// signal is the practice's own name (for example "Boston Orthodontics").
export type SpecialtyKey = 'orthodontics' | 'pediatric' | 'surgery' | 'periodontics' | 'endodontics' | 'cosmetic' | 'prosthodontics';

export const SPECIALTIES: { key: SpecialtyKey; label: string; who: string; plural: string; match: RegExp }[] = [
  { key: 'orthodontics', label: 'Orthodontics', who: 'Orthodontists', plural: 'orthodontic practices', match: /orthodont|\bbraces\b|\baligners?\b|invisalign/i },
  { key: 'pediatric', label: 'Pediatric', who: 'Pediatric dentists', plural: 'children’s dental practices', match: /pediatric|pedodont|\bchildren|\bkids?\b|kid['’]s/i },
  { key: 'surgery', label: 'Oral surgery', who: 'Oral surgeons and implant dentists', plural: 'oral surgery and implant practices', match: /oral\b.*surg|maxillofacial|implant/i },
  { key: 'periodontics', label: 'Gum care', who: 'Periodontists (gum care)', plural: 'periodontal practices', match: /periodont|\bperio\b/i },
  { key: 'endodontics', label: 'Root canal', who: 'Endodontists (root canals)', plural: 'endodontic practices', match: /endodont|root canal/i },
  { key: 'cosmetic', label: 'Cosmetic', who: 'Cosmetic dentists', plural: 'cosmetic dentistry practices', match: /cosmetic|a?esthetic/i },
  { key: 'prosthodontics', label: 'Dentures', who: 'Denture specialists', plural: 'prosthodontic and denture practices', match: /prosthodont|denture/i },
];

export const specialtyOf = (name: string): SpecialtyKey[] => SPECIALTIES.filter((s) => s.match.test(name)).map((s) => s.key);

/** Specialty from the practice's registration (public records) and from its name. */
export const focusOf = (c: { name: string; focus?: SpecialtyKey[] }): SpecialtyKey[] => [...new Set([...(c.focus ?? []), ...specialtyOf(c.name)])];

/** Which kind of practice name is relevant to each treatment. Treatments not listed have no name signal. */
export const TREATMENT_SPECIALTY: Record<string, SpecialtyKey> = {
  'braces': 'orthodontics', 'invisalign': 'orthodontics',
  'pediatric-dentistry': 'pediatric', 'dental-sealants': 'pediatric',
  'dental-implants': 'surgery', 'all-on-4-implants': 'surgery', 'bone-grafting': 'surgery',
  'wisdom-teeth-removal': 'surgery', 'tooth-extraction': 'surgery',
  'gum-treatment': 'periodontics', 'deep-cleaning': 'periodontics', 'gum-contouring': 'periodontics',
  'root-canal-treatment': 'endodontics',
  'cosmetic-dentistry': 'cosmetic', 'dental-veneers': 'cosmetic', 'smile-makeover': 'cosmetic',
  'teeth-whitening': 'cosmetic', 'dental-bonding': 'cosmetic',
  'dentures': 'prosthodontics', 'full-mouth-reconstruction': 'prosthodontics',
};

/** Older addresses used on the site, sent to the current treatment slug. */
export const TREATMENT_ALIASES: Record<string, string> = {
  'veneers': 'dental-veneers', 'root-canal': 'root-canal-treatment', 'crowns': 'dental-crowns',
  'emergency-dentist': 'emergency-dental-care', 'dental-emergency': 'emergency-dental-care',
  'pediatric-dentist': 'pediatric-dentistry', 'orthodontist': 'braces', 'cosmetic-dentist': 'cosmetic-dentistry',
  'wisdom-teeth': 'wisdom-teeth-removal', 'oral-surgery': 'tooth-extraction', 'gum-disease': 'gum-treatment',
  'periodontist': 'gum-treatment', 'endodontist': 'root-canal-treatment', 'prosthodontist': 'dentures',
  'dental-bridge': 'dental-bridges', 'dental-exam': 'dental-checkup',
};

// Several treatments share one practice list. Only one page per list is offered to search engines.
export const PRIMARY_TREATMENT: Record<SpecialtyKey, string> = {
  orthodontics: 'braces', pediatric: 'pediatric-dentistry', surgery: 'dental-implants', periodontics: 'gum-treatment',
  endodontics: 'root-canal-treatment', cosmetic: 'cosmetic-dentistry', prosthodontics: 'dentures',
};

// "Best" and "top 10" dentist lists we cannot back up are kept out of search.
export const isRankingList = (title: string) => /best\s+dentists?\b|top\s*\d+\s+dentists?\b/i.test(title);

export const MIN_CITY_CLINICS = 2;
export const MIN_LOCAL_MATCHES = 2;
export const MIN_WEEKEND_FOR_EMERGENCY = 3;
export const PER_PAGE = 24;
