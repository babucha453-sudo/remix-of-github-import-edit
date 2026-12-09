// Server-only: gathers everything a city page shows.
import { getHoursFor, getIndex, getTreatments, nearbyCities, placesIn, statsFor, topCities, type ClinicRow } from './data';
import { findCity, row, searchCities } from './server';
import { PER_PAGE, SPECIALTIES, focusOf } from './specialty';
import { PLAN_CITIES_PER_STATE } from './insurance';
import type { CityNote, CityProps } from './CityView';
import ca from './content/cities/ca.json';
import caTowns from './content/cities/towns-ca.json';
import ct from './content/cities/ct.json';
import ctTowns from './content/cities/towns-ct.json';
import ma from './content/cities/ma.json';
import maTowns from './content/cities/towns-ma.json';
import nj from './content/cities/nj.json';
import njTowns from './content/cities/towns-nj.json';

export const CITY_NOTES: Record<string, Record<string, CityNote>> = {
  ca: { ...caTowns, ...ca }, ct: { ...ctTowns, ...ct }, ma: { ...maTowns, ...ma }, nj: { ...njTowns, ...nj },
};

export async function cityProps(stateSlug: string, citySlug: string, page: number): Promise<CityProps | null> {
  const [index, treatments] = await Promise.all([getIndex(), getTreatments()]);
  const found = findCity(index, stateSlug, citySlug);
  if (!found) return null;
  const { state, city, clinics } = found;
  const pages = Math.max(1, Math.ceil(clinics.length / PER_PAGE));
  if (page > pages) return null;

  const hours = await getHoursFor(clinics.map((c) => c.id));
  const stats = statsFor(clinics, hours);
  const named = (list: ClinicRow[]) => list.map((c) => ({ name: c.name, href: `/clinic/${c.slug}` }));
  const withDay = (day: number) => clinics.filter((c) => hours.get(c.id)?.[day]);
  const day = 2; // Tuesday: an ordinary weekday
  const places = placesIn(clinics);

  return {
    stateSlug, stateName: state.name, abbr: state.abbr, citySlug, cityName: city.name,
    note: CITY_NOTES[stateSlug]?.[citySlug] ?? null,
    stats, page, pages,
    clinics: clinics.slice((page - 1) * PER_PAGE, page * PER_PAGE).map((c) => row(c, [], hours.get(c.id))),
    // Every practice in the city, for the filters above the list.
    all: clinics.map((c) => ({ ...row(c, [], hours.get(c.id)), image: null })),
    lanes: { day, rows: withDay(day).slice(0, 8).map((c) => ({ name: c.name, href: `/clinic/${c.slug}`, day: hours.get(c.id)![day] })) },
    zips: places.zips,
    streets: places.streets,
    open: {
      saturday: named(withDay(6)).slice(0, 8),
      sunday: named(withDay(0)).slice(0, 6),
      evening: named(clinics.filter((c) => hours.get(c.id)?.slice(1, 6).some((d) => d && d[1] >= '18:00'))).slice(0, 8),
    },
    focus: SPECIALTIES.map((s) => {
      const matches = clinics.filter((c) => focusOf(c).includes(s.key));
      return { label: s.who, plural: s.plural, total: matches.length, names: named(matches.slice(0, 6)) };
    }).filter((f) => f.total > 0),
    nearby: nearbyCities(index, city, 12),
    planPages: topCities(index, stateSlug, PLAN_CITIES_PER_STATE).some((c) => c.href === `/${stateSlug}/${citySlug}`),
    cities: searchCities(index).filter((c) => c.value.startsWith(`${stateSlug}/`)),
    treatments,
  };
}
