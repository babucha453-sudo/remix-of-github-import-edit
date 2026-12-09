// Server-only directory data. Used from getStaticProps and API routes, never in the browser.
import { focusOf, SPECIALTIES, type SpecialtyKey } from './specialty';
import towns from './content/towns.json';
import aliases from './content/town-aliases.json';
import { usableImage } from './images';
import { isDentalListing, tidyName } from './listing';
import extraCa from './content/extra/ca.json';
import extraMa from './content/extra/ma.json';
import extraCt from './content/extra/ct.json';
import extraNj from './content/extra/nj.json';

export type StateRow = { id: string; name: string; slug: string; abbr: string };
export type CityRow = { id: string; name: string; slug: string; stateSlug: string; lat: number | null; lng: number | null };
export type ClinicRow = {
  id: string; name: string; slug: string; cityId: string | null; address: string | null; phone: string | null;
  image: string | null; claimed: boolean; verified: boolean; lat: number | null; lng: number | null;
  focus?: SpecialtyKey[]; record?: boolean; // record: found in public records, not in the database
};
export type DayHours = [string, string] | null; // [open, close] or closed
export type Week = DayHours[]; // index 0 = Sunday

export type Index = {
  states: StateRow[];
  cities: CityRow[];
  clinics: ClinicRow[];
  cityById: Map<string, CityRow>;
  byCity: Map<string, ClinicRow[]>;
};

const TTL = 6 * 60 * 60 * 1000; // listings change rarely; keeps database traffic low
const memo = new Map<string, { at: number; value: Promise<unknown> }>();

function cached<T>(key: string, load: () => Promise<T>): Promise<T> {
  const hit = memo.get(key);
  if (hit && Date.now() - hit.at < TTL) return hit.value as Promise<T>;
  const value = load().catch((error) => {
    memo.delete(key);
    throw error;
  });
  memo.set(key, { at: Date.now(), value });
  return value;
}

export async function db<T = any>(path: string): Promise<T[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error('Supabase environment variables are missing');
  for (let attempt = 0; ; attempt++) {
    // A dropped connection is retried the same way as an error reply.
    let status: number | string = 'no connection';
    try {
      const res = await fetch(`${url}/rest/v1/${path}`, { headers: { apikey: key, Authorization: `Bearer ${key}` } });
      if (res.ok) return await res.json();
      status = res.status;
    } catch {}
    if (attempt >= 2) throw new Error(`Directory read failed (${status}) for ${path.split('?')[0]}`);
    await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
  }
}

async function allRows<T = any>(path: string): Promise<T[]> {
  const out: T[] = [];
  const size = 1000;
  // Fetch in parallel groups of eight pages until a short page appears.
  for (let start = 0; ; start += size * 8) {
    const group = await Promise.all([0, 1, 2, 3, 4, 5, 6, 7].map((i) => db<T>(`${path}&offset=${start + i * size}&limit=${size}`)));
    for (const rows of group) out.push(...rows);
    if (group.some((rows) => rows.length < size)) return out;
  }
}


const norm = (s: string) => s.toLowerCase().replace(/[^a-z]/g, '');

export function getPlaces() {
  return cached('places', async () => {
    const [rawStates, rawCities] = await Promise.all([
      db('states?select=id,name,slug,abbreviation&is_active=eq.true&order=name'),
      allRows('cities?select=id,name,slug,latitude,longitude,states!inner(slug)&is_active=eq.true&order=id'),
    ]);
    const states: StateRow[] = rawStates.map((s: any) => ({ id: s.id, name: s.name, slug: s.slug, abbr: s.abbreviation || s.slug.toUpperCase() }));
    const cities: CityRow[] = rawCities.map((c: any) => ({
      id: c.id, name: tidyName(c.name), slug: c.slug, stateSlug: c.states.slug,
      lat: c.latitude ?? null, lng: c.longitude ?? null,
    }));
    // Towns that practices give in their address but that have no city record yet.
    for (const [stateSlug, list] of Object.entries(towns)) {
      for (const [slug, name] of list) {
        if (cities.some((c) => c.stateSlug === stateSlug && (c.slug === slug || norm(c.name) === norm(name)))) continue;
        cities.push({ id: `town:${stateSlug}/${slug}`, name, slug, stateSlug, lat: null, lng: null });
      }
    }
    return { states, cities, cityById: new Map(cities.map((c) => [c.id, c])) };
  });
}

export const CLINIC_COLUMNS = 'id,name,slug,city_id,address,phone,cover_image_url,claim_status,verification_status,latitude,longitude';

export const toClinic = (c: any, cityId: string | null): ClinicRow => ({
  id: c.id, name: c.name.trim(), slug: c.slug, cityId, address: c.address ?? null, phone: c.phone ?? null,
  image: usableImage(c.cover_image_url), claimed: c.claim_status === 'claimed',
  verified: c.claim_status === 'claimed' && c.verification_status === 'verified',
  lat: c.latitude ?? null, lng: c.longitude ?? null,
});

// "12 Main St, Quincy, MA 02169, USA" -> { town: 'Quincy', state: 'ma' }
function townIn(address: string | null) {
  const m = address ? /,\s*([^,]+),\s*([A-Z]{2})\s+\d{5}/.exec(address) : null;
  return m ? { town: m[1].trim(), state: m[2].toLowerCase() } : null;
}

// Village and post-office names that belong to a city are counted with it.
const ALIASES = aliases as unknown as Record<string, Record<string, string>>;
const townKeys = (state: string, town: string) =>
  [town, town.replace(/\s+(Township|Twp|Borough|Boro)$/i, '')].map((t) => `${state}:${norm(ALIASES[state]?.[norm(t)] ?? t)}`);

// Some stored city links are wrong (Union City practices filed under Union, Beverly Hills
// under Beverly, Massachusetts), so the town in the street address wins when it has a page.
function resolveCity(direct: CityRow | undefined, address: string | null, byName: (key: string) => CityRow | undefined) {
  const found = townIn(address);
  if (!found) return direct;
  const named = townKeys(found.state, found.town).map(byName).find(Boolean);
  if (named) return named;
  return direct && direct.stateSlug === found.state ? direct : undefined;
}

export function cityFor(cities: CityRow[], cityId: string | null, address: string | null) {
  const direct = cityId ? cities.find((c) => c.id === cityId) : undefined;
  return resolveCity(direct, address, (key) => cities.find((c) => `${c.stateSlug}:${norm(c.name)}` === key));
}

// Practices found by scripts/practice-crawler in government records and OpenStreetMap.
export type Extra = { i: string; s: string; n: string; a: string; p?: string; t?: string[]; h?: DayHours[]; w?: string; g?: number[] };
export const EXTRAS = [extraCa, extraMa, extraCt, extraNj].flat() as unknown as Extra[];
const extraById = new Map(EXTRAS.map((e) => [e.i, e]));
const extraBySlug = new Map(EXTRAS.map((e) => [e.s, e]));
export const findExtra = (slug: string) => extraBySlug.get(slug);

export const fromExtra = (e: Extra, cityId: string | null): ClinicRow => ({
  id: e.i, name: e.n, slug: e.s, cityId, address: e.a, phone: e.p ?? null, image: null,
  claimed: false, verified: false, lat: e.g?.[0] ?? null, lng: e.g?.[1] ?? null,
  focus: (e.t ?? []) as SpecialtyKey[], record: true,
});

export function extraClinics(cities: CityRow[]): ClinicRow[] {
  const byName = new Map(cities.map((c) => [`${c.stateSlug}:${norm(c.name)}`, c.id]));
  return EXTRAS.flatMap((e) => {
    const found = townIn(e.a);
    const cityId = found && townKeys(found.state, found.town).map((k) => byName.get(k)).find(Boolean);
    return cityId && isDentalListing(e.n) ? [fromExtra(e, cityId)] : [];
  });
}

export function getIndex(): Promise<Index> {
  return cached('index', async () => {
    const [{ states, cities: source, cityById }, rawClinics] = await Promise.all([
      getPlaces(),
      allRows(`clinics?select=${CLINIC_COLUMNS}&is_active=eq.true&is_duplicate=eq.false&order=id`),
    ]);
    const cities = source.map((c) => ({ ...c }));
    const cityByName = new Map(cities.map((c) => [`${c.stateSlug}:${norm(c.name)}`, c]));

    // A few stored web addresses contain spaces or tabs and cannot be linked.
    const listed: ClinicRow[] = rawClinics.filter((c: any) => c.slug && !/[\s/?#]/.test(c.slug) && isDentalListing(c.name)).map((c: any) => {
      return toClinic(c, resolveCity(cityById.get(c.city_id), c.address, (key) => cityByName.get(key))?.id ?? null);
    });
    // A database listing wins over a public record that uses the same page address.
    const taken = new Set(listed.map((c) => c.slug));
    const clinics = listed.concat(extraClinics(cities).filter((c) => !taken.has(c.slug)));

    const byCity = new Map<string, ClinicRow[]>();
    for (const clinic of clinics) {
      if (!clinic.cityId) continue;
      const list = byCity.get(clinic.cityId);
      if (list) list.push(clinic);
      else byCity.set(clinic.cityId, [clinic]);
    }
    // Claimed practices first, then A to Z. No paid or rating-based order.
    for (const list of byCity.values()) list.sort((a, b) => Number(b.claimed) - Number(a.claimed) || a.name.localeCompare(b.name));

    // Cities without coordinates take the middle of their practices.
    for (const city of cities) {
      if (city.lat != null && city.lng != null) continue;
      const pts = (byCity.get(city.id) ?? []).filter((c) => c.lat != null && c.lng != null);
      if (!pts.length) continue;
      city.lat = pts.reduce((n, c) => n + c.lat!, 0) / pts.length;
      city.lng = pts.reduce((n, c) => n + c.lng!, 0) / pts.length;
    }
    return { states, cities, clinics, cityById: new Map(cities.map((c) => [c.id, c])), byCity };
  });
}

// ---- opening hours ----

function toWeeks(rows: any[]): Map<string, Week> {
  const map = new Map<string, Week>();
  for (const r of rows) {
    let week = map.get(r.clinic_id);
    if (!week) map.set(r.clinic_id, (week = [null, null, null, null, null, null, null]));
    if (!r.is_closed && r.open_time && r.close_time) week[r.day_of_week] = [r.open_time.slice(0, 5), r.close_time.slice(0, 5)];
  }
  // "Closed every day" means nobody filled the hours in.
  for (const [id, week] of map) if (week.every((d) => !d)) map.delete(id);
  return map;
}

const HOURS = 'clinic_hours?select=clinic_id,day_of_week,open_time,close_time,is_closed';

const addExtraHours = (map: Map<string, Week>, ids: Iterable<string>) => {
  for (const id of ids) {
    const week = extraById.get(id)?.h;
    if (week) map.set(id, week);
  }
  return map;
};

export async function getHoursFor(ids: string[]): Promise<Map<string, Week>> {
  const stored = ids.filter((id) => !extraById.has(id));
  const chunks: string[][] = [];
  for (let i = 0; i < stored.length; i += 100) chunks.push(stored.slice(i, i + 100));
  const rows = await Promise.all(chunks.map((c) => db(`${HOURS}&clinic_id=in.(${c.join(',')})&limit=1000`)));
  return addExtraHours(toWeeks(rows.flat()), ids);
}

export const getAllHours = () =>
  cached('hours', async () => addExtraHours(toWeeks(await allRows(`${HOURS}&is_closed=eq.false&order=clinic_id,day_of_week`)), extraById.keys()));

// ---- summaries computed from real listings ----

export type Stats = {
  total: number; claimed: number; withHours: number; saturday: number; sunday: number; evening: number; early: number;
  perDay: number[]; // practices with listed hours that are open each day, Sunday first
  specialties: { key: SpecialtyKey; label: string; count: number }[];
};

export function statsFor(clinics: ClinicRow[], hours: Map<string, Week>): Stats {
  const s: Stats = {
    total: clinics.length, claimed: 0, withHours: 0, saturday: 0, sunday: 0, evening: 0, early: 0,
    perDay: [0, 0, 0, 0, 0, 0, 0],
    specialties: SPECIALTIES.map((x) => ({ key: x.key, label: x.label, count: 0 })),
  };
  for (const c of clinics) {
    if (c.claimed) s.claimed++;
    for (const key of focusOf(c)) s.specialties.find((x) => x.key === key)!.count++;
    const week = hours.get(c.id);
    if (!week) continue;
    s.withHours++;
    week.forEach((d, i) => d && s.perDay[i]++);
    if (week[6]) s.saturday++;
    if (week[0]) s.sunday++;
    const weekdays = week.slice(1, 6).filter(Boolean) as [string, string][];
    if (weekdays.some(([, close]) => close >= '18:00')) s.evening++;
    if (weekdays.some(([open]) => open <= '08:00')) s.early++;
  }
  return s;
}

/** Most common ZIP codes and streets, read from practice addresses. */
export function placesIn(clinics: ClinicRow[]) {
  const zips = new Map<string, number>();
  const streets = new Map<string, number>();
  for (const c of clinics) {
    if (!c.address) continue;
    const zip = /\b[A-Z]{2}\s+(\d{5})\b/.exec(c.address)?.[1];
    if (zip) zips.set(zip, (zips.get(zip) ?? 0) + 1);
    const street = /^\s*\d+[A-Za-z]?(?:-\d+)?\s+([^,#]+?\b(?:St|Ave|Rd|Blvd|Dr|Way|Pkwy|Hwy|Ln|Pl|Ct|Sq|Cir|Pike|Turnpike|Street|Avenue|Road|Boulevard|Drive)\b\.?)/.exec(c.address)?.[1];
    if (street) {
      const name = street.replace(/\.$/, '').replace(/\bStreet\b/, 'St').replace(/\bAvenue\b/, 'Ave').replace(/\bRoad\b/, 'Rd').replace(/\bBoulevard\b/, 'Blvd').replace(/\bDrive\b/, 'Dr');
      streets.set(name, (streets.get(name) ?? 0) + 1);
    }
  }
  const top = (m: Map<string, number>, n: number) =>
    [...m].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, n).map(([name, count]) => ({ name, count }));
  return { zips: top(zips, 6), streets: top(streets, 6).filter((s) => s.count > 1) };
}

export function miles(a: { lat: number | null; lng: number | null }, b: { lat: number | null; lng: number | null }) {
  if (a.lat == null || a.lng == null || b.lat == null || b.lng == null) return Infinity;
  const r = Math.PI / 180;
  const x = Math.sin(((b.lat - a.lat) * r) / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lng - a.lng) * r) / 2) ** 2;
  return 7918 * Math.asin(Math.sqrt(x));
}

export type CityLink = { name: string; href: string; count: number; miles: number | null };

export const cityLink = (index: Index, city: CityRow, from?: CityRow): CityLink => ({
  name: city.name,
  href: `/${city.stateSlug}/${city.slug}`,
  count: index.byCity.get(city.id)?.length ?? 0,
  miles: from ? Math.max(1, Math.round(miles(from, city))) : null,
});

export function nearbyCities(index: Index, city: CityRow, n = 8, filter?: (clinics: ClinicRow[]) => boolean): CityLink[] {
  return index.cities
    .filter((c) => c.id !== city.id && (index.byCity.get(c.id)?.length ?? 0) > 1)
    .filter((c) => !filter || filter(index.byCity.get(c.id)!))
    .map((c) => ({ c, d: miles(city, c) }))
    .filter((x) => x.d < 60)
    .sort((a, b) => a.d - b.d)
    .slice(0, n)
    .map((x) => cityLink(index, x.c, city));
}

export function topCities(index: Index, stateSlug: string | null, n: number): CityLink[] {
  return index.cities
    .filter((c) => !stateSlug || c.stateSlug === stateSlug)
    .map((c) => cityLink(index, c))
    .filter((c) => c.count > 0)
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .slice(0, n);
}

export async function getTreatments(): Promise<{ name: string; slug: string }[]> {
  return cached('treatments', () => db('treatments?select=name,slug&is_active=eq.true&order=name'));
}

export async function getInsurers(): Promise<{ name: string; slug: string }[]> {
  return cached('insurers', () => db('insurances?select=name,slug&is_active=eq.true&order=name'));
}
