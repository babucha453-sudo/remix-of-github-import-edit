// Dental plan pages. The site does not know which offices take which plan, so every page
// explains how to check, using facts that differ by plan and by state.
import data from './content/insurance.json';

export type PlanState = { title: string; body: string; directory: string; phone: string | null };
export type Plan = {
  name: string; about: string; networks: string[]; directory: string;
  questions: { q: string; a: string }[]; states: Record<string, PlanState>; checked: unknown;
};

export const PLANS = data as unknown as Record<string, Plan>;
export const PLAN_SLUGS = Object.keys(PLANS);

/** Plans that get a searchable page for the larger cities, and how many cities per state. */
export const CITY_PLANS = ['delta-dental', 'medicaid', 'metlife', 'cigna', 'aetna'].filter((s) => PLANS[s]);
export const PLAN_CITIES_PER_STATE = 10;

export const STATE_PROGRAMS: Record<string, string> = { ca: 'Medi-Cal Dental', ma: 'MassHealth', ct: 'HUSKY Health', nj: 'NJ FamilyCare' };

export const cityPlanSlug = (plan: string) => `${plan}-dentists`;
/** The name people search for: the state programme for Medicaid, the carrier otherwise. */
export const planLabel = (plan: string, stateSlug: string, fallback: string) => (plan === 'medicaid' ? STATE_PROGRAMS[stateSlug] ?? fallback : PLANS[plan]?.name ?? fallback);
