/**
 * One canonical list of Indian states and union territories.
 *
 * Every surface (app filters, static /jobs generator, Cloudflare worker) uses
 * this list so a state never goes missing and the same state never produces
 * two different URLs ("Andaman & Nicobar" vs "Andaman & Nicobar Islands").
 *
 * Source feeds are inconsistent: some send "Jammu and Kashmir", others
 * "Jammu & Kashmir"; some send "Andaman & Nicobar Islands" while the curated
 * catalog says "Andaman & Nicobar". canonicalState() maps those variants to a
 * single display name.
 */

export const ALL_INDIA = 'All India';

export const INDIAN_STATES = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal'
];

export const UNION_TERRITORIES = [
  'Andaman & Nicobar',
  'Chandigarh',
  'Dadra & Nagar Haveli and Daman & Diu',
  'Delhi',
  'Jammu & Kashmir',
  'Ladakh',
  'Lakshadweep',
  'Puducherry'
];

/** All states + UTs (36), without the "All India" bucket. */
export const STATES_AND_UTS = [...INDIAN_STATES, ...UNION_TERRITORIES].sort((a, b) => a.localeCompare(b));

/** Every region a notice can belong to, including the pan-India bucket. */
export const STATE_NAMES = [ALL_INDIA, ...STATES_AND_UTS];

const ALIASES = new Map([
  // Union territories with older / longer spellings.
  ['andaman and nicobar', 'Andaman & Nicobar'],
  ['andaman & nicobar islands', 'Andaman & Nicobar'],
  ['andaman and nicobar islands', 'Andaman & Nicobar'],
  ['jammu and kashmir', 'Jammu & Kashmir'],
  ['jammu kashmir', 'Jammu & Kashmir'],
  ['j&k', 'Jammu & Kashmir'],
  ['jk', 'Jammu & Kashmir'],
  ['dadra and nagar haveli and daman and diu', 'Dadra & Nagar Haveli and Daman & Diu'],
  ['dadra & nagar haveli', 'Dadra & Nagar Haveli and Daman & Diu'],
  ['daman and diu', 'Dadra & Nagar Haveli and Daman & Diu'],
  ['dadra and nagar haveli', 'Dadra & Nagar Haveli and Daman & Diu'],
  ['nct of delhi', 'Delhi'],
  ['nct delhi', 'Delhi'],
  ['new delhi', 'Delhi'],
  ['delhi ncr', 'Delhi'],
  // Renamed states.
  ['orissa', 'Odisha'],
  ['pondicherry', 'Puducherry'],
  ['uttaranchal', 'Uttarakhand'],
  ['chattisgarh', 'Chhattisgarh'],
  ['rajashtan', 'Rajasthan'],
  // Country-level bucket.
  ['india', ALL_INDIA],
  ['all india', ALL_INDIA],
  ['central government', ALL_INDIA],
  ['central govt', ALL_INDIA]
]);

function key(value) {
  return String(value ?? '')
    .toLowerCase()
    .replace(/\./g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

const CANONICAL_LOOKUP = new Map(STATE_NAMES.map(name => [key(name), name]));

/**
 * Returns the canonical display name for a state/UT. Unknown values are kept
 * as-is so a new region from a source is never silently dropped.
 */
export function canonicalState(value) {
  const raw = String(value ?? '').replace(/\s+/g, ' ').trim();
  if (!raw) return ALL_INDIA;
  const normalized = key(raw);
  return ALIASES.get(normalized) || CANONICAL_LOOKUP.get(normalized) || raw;
}

/** URL-safe slug for a state/UT, matching the rest of the site. */
export function stateSlug(value) {
  return canonicalState(value)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'india';
}

/**
 * Every spelling that maps to the same canonical state. Used when querying a
 * database that may still hold older records ("Andaman & Nicobar Islands").
 */
export function stateVariants(value) {
  const canonical = canonicalState(value);
  const variants = new Set([canonical]);
  for (const [alias, target] of ALIASES) {
    if (target === canonical) variants.add(alias);
  }
  return Array.from(variants);
}
