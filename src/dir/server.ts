// Server-only helpers that turn directory data into page props.
import type { ClinicRow, Index, Week } from './data';
import { focusOf, SPECIALTIES } from './specialty';
import type { RowClinic } from './parts';

export const DAY = 86400;

function openSummary(week: Week | undefined | null) {
  if (!week) return null;
  const weekdays = week.slice(1, 6).filter(Boolean) as [string, string][];
  return {
    days: week.reduce((bits, d, i) => (d ? bits | (1 << i) : bits), 0),
    early: weekdays.some(([open]) => open <= '08:00'),
    late: weekdays.some(([, close]) => close >= '18:00'),
  };
}

export function row(c: ClinicRow, extra: string[] = [], week?: Week | null): RowClinic {
  const focus = focusOf(c).map((k) => SPECIALTIES.find((s) => s.key === k)!.label);
  return {
    id: c.id, open: openSummary(week), name: c.name, slug: c.slug, address: c.address, phone: c.phone, image: c.image,
    claimed: c.claimed, verified: c.verified, record: Boolean(c.record), tags: [...focus, ...extra].slice(0, 3),
  };
}

export function searchCities(index: Index) {
  const stateName = new Map(index.states.map((s) => [s.slug, s.name]));
  return index.cities
    .filter((c) => (index.byCity.get(c.id)?.length ?? 0) > 0)
    .sort((a, b) => stateName.get(a.stateSlug)!.localeCompare(stateName.get(b.stateSlug)!) || a.name.localeCompare(b.name))
    .map((c) => ({ value: `${c.stateSlug}/${c.slug}`, label: c.name, state: stateName.get(c.stateSlug)! }));
}

export function findCity(index: Index, stateSlug: string, citySlug: string) {
  const state = index.states.find((s) => s.slug === stateSlug);
  const city = state && index.cities.find((c) => c.stateSlug === stateSlug && c.slug === citySlug);
  return state && city ? { state, city, clinics: index.byCity.get(city.id) ?? [] } : null;
}
