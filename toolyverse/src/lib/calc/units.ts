/** Units in groups. Each unit's factor converts it to the group's base unit. */

export interface Unit {
  id: string;
  label: string;
  /** Multiply by this to get the base unit (temperature uses toBase/fromBase). */
  factor?: number;
  toBase?: (v: number) => number;
  fromBase?: (v: number) => number;
  note?: string;
}

export interface UnitGroup {
  id: string;
  label: string;
  units: Unit[];
}

export const UNIT_GROUPS: UnitGroup[] = [
  {
    id: 'length',
    label: 'Length',
    units: [
      { id: 'mm', label: 'Millimetre (mm)', factor: 0.001 },
      { id: 'cm', label: 'Centimetre (cm)', factor: 0.01 },
      { id: 'm', label: 'Metre (m)', factor: 1 },
      { id: 'km', label: 'Kilometre (km)', factor: 1000 },
      { id: 'in', label: 'Inch (in)', factor: 0.0254 },
      { id: 'ft', label: 'Foot (ft)', factor: 0.3048 },
      { id: 'yd', label: 'Yard (yd) / gaj', factor: 0.9144 },
      { id: 'mi', label: 'Mile (mi)', factor: 1609.344 },
      { id: 'nmi', label: 'Nautical mile', factor: 1852 },
    ],
  },
  {
    id: 'weight',
    label: 'Weight',
    units: [
      { id: 'mg', label: 'Milligram (mg)', factor: 1e-6 },
      { id: 'g', label: 'Gram (g)', factor: 0.001 },
      { id: 'kg', label: 'Kilogram (kg)', factor: 1 },
      { id: 'quintal', label: 'Quintal', factor: 100 },
      { id: 't', label: 'Tonne (t)', factor: 1000 },
      { id: 'oz', label: 'Ounce (oz)', factor: 0.028349523125 },
      { id: 'lb', label: 'Pound (lb)', factor: 0.45359237 },
      { id: 'tola', label: 'Tola', factor: 0.0116638038, note: 'Standard tola, 11.664 g' },
      { id: 'ct', label: 'Carat (ct)', factor: 0.0002 },
    ],
  },
  {
    id: 'area',
    label: 'Area',
    units: [
      { id: 'sqft', label: 'Square foot', factor: 0.09290304 },
      { id: 'sqyd', label: 'Square yard / gaj', factor: 0.83612736 },
      { id: 'sqm', label: 'Square metre', factor: 1 },
      { id: 'guntha', label: 'Guntha', factor: 101.17141056, note: '1 guntha = 121 square yards' },
      { id: 'bigha', label: 'Bigha', factor: 1600 * 0.83612736, note: 'West Bengal and Assam size, 14,400 sq ft; it differs by state' },
      { id: 'acre', label: 'Acre', factor: 4046.8564224 },
      { id: 'ha', label: 'Hectare', factor: 10000 },
      { id: 'sqkm', label: 'Square kilometre', factor: 1e6 },
    ],
  },
  {
    id: 'volume',
    label: 'Volume',
    units: [
      { id: 'ml', label: 'Millilitre (ml)', factor: 0.001 },
      { id: 'l', label: 'Litre (l)', factor: 1 },
      { id: 'm3', label: 'Cubic metre', factor: 1000 },
      { id: 'tsp', label: 'Teaspoon', factor: 0.005 },
      { id: 'tbsp', label: 'Tablespoon', factor: 0.015 },
      { id: 'cup', label: 'Cup', factor: 0.24 },
      { id: 'galus', label: 'US gallon', factor: 3.785411784 },
      { id: 'galuk', label: 'UK gallon', factor: 4.54609 },
      { id: 'cft', label: 'Cubic foot', factor: 28.316846592 },
    ],
  },
  {
    id: 'temperature',
    label: 'Temperature',
    units: [
      { id: 'c', label: 'Celsius (°C)', toBase: (v) => v, fromBase: (v) => v },
      { id: 'f', label: 'Fahrenheit (°F)', toBase: (v) => ((v - 32) * 5) / 9, fromBase: (v) => (v * 9) / 5 + 32 },
      { id: 'k', label: 'Kelvin (K)', toBase: (v) => v - 273.15, fromBase: (v) => v + 273.15 },
    ],
  },
  {
    id: 'speed',
    label: 'Speed',
    units: [
      { id: 'kmh', label: 'km per hour', factor: 1 / 3.6 },
      { id: 'ms', label: 'metre per second', factor: 1 },
      { id: 'mph', label: 'miles per hour', factor: 0.44704 },
      { id: 'kn', label: 'knot', factor: 0.514444 },
    ],
  },
  {
    id: 'data',
    label: 'Data',
    units: [
      { id: 'b', label: 'Byte', factor: 1 },
      { id: 'kb', label: 'Kilobyte (KB, 1024)', factor: 1024 },
      { id: 'mb', label: 'Megabyte (MB)', factor: 1024 ** 2 },
      { id: 'gb', label: 'Gigabyte (GB)', factor: 1024 ** 3 },
      { id: 'tb', label: 'Terabyte (TB)', factor: 1024 ** 4 },
    ],
  },
];

/** A bigha as one state, or one part of a state, measures it. */
export interface BighaSize {
  id: string;
  state: string;
  /** Which bigha, or where in the state it is used; left out when the state has one. */
  area?: string;
  /** Square feet in one bigha. */
  sqft: number;
  /** How the source puts it. */
  basis: string;
  /** The government source of the size. */
  source: string;
}

const RAJASTHAN = 'Rajasthan Land Revenue (Land Records) Rules, 1957, Appendix I';
const PUNJAB = 'Government of Punjab, land measures used in the state (Chief Town Planner, 1986)';
const GUJARAT = 'Revenue Department, Government of Gujarat (history of land revenue)';
const SOME_DISTRICTS = 'Some districts use more than one chain; the patwari’s records say which.';

/**
 * Bigha sizes from state government sources. A size can still differ by district or village,
 * so the converter also takes the visitor's own size in square feet.
 */
export const BIGHA_SIZES: BighaSize[] = [
  { id: 'west-bengal', state: 'West Bengal', sqft: 14400, basis: '20 katha of 720 sq ft', source: 'Directorate of Registration and Stamp Revenue, West Bengal' },
  { id: 'assam', state: 'Assam', sqft: 14400, basis: '5 katha, or 100 lessa of 144 sq ft', source: 'Government of Assam (Statistical Handbook; Public Works Department)' },
  { id: 'bihar-patna', state: 'Bihar', area: 'Patna area', sqft: 20 * 1361, basis: '20 katha of about 1,361 sq ft; the katha is different in other parts of Bihar', source: 'Revenue and Land Reforms Department, Bihar (revenue glossary)' },
  { id: 'delhi', state: 'Delhi', sqft: 43560 / 4.8, basis: '20 biswa, about 1,008 sq yd; 4 bigha 16 biswa make an acre', source: 'Revenue Department, Government of Delhi' },
  { id: 'haryana', state: 'Haryana', sqft: 43560 / 4.8, basis: 'Where land is recorded in bigha and biswa: 20 biswa; 4 bigha 16 biswa make an acre', source: 'Haryana land records (HALRIS), units of measurement' },
  { id: 'punjab-1008', state: 'Punjab', area: 'Fazilka, Ropar and former Patiala, Nabha, Malerkotla states', sqft: 43560 / 4.8, basis: '20 biswa, about 1,008 sq yd; 4 bigha 16 biswa make an acre', source: PUNJAB },
  { id: 'punjab-3025', state: 'Punjab', area: 'Ludhiana and former Jind state', sqft: 3025 * 9, basis: '20 biswa, 3,025 sq yd; 1 bigha 12 biswa make an acre', source: PUNJAB },
  { id: 'rajasthan-165', state: 'Rajasthan', area: '165 ft chain (Alwar, Jhunjhunu, Jaipur, Tonk, Sikar)', sqft: 165 * 165, basis: `165 ft × 165 ft; 1 bigha 12 biswa make an acre. ${SOME_DISTRICTS}`, source: RAJASTHAN },
  { id: 'rajasthan-152', state: 'Rajasthan', area: '152½ ft chain (former Udaipur state areas)', sqft: 152.5 * 152.5, basis: `152½ ft × 152½ ft; 1 bigha 17½ biswa make an acre. ${SOME_DISTRICTS}`, source: RAJASTHAN },
  { id: 'rajasthan-150', state: 'Rajasthan', area: '150 ft chain (former Karauli, Dholpur, Pratapgarh states)', sqft: 150 * 150, basis: `150 ft × 150 ft; about 1.94 bigha make an acre. ${SOME_DISTRICTS}`, source: RAJASTHAN },
  { id: 'rajasthan-132', state: 'Rajasthan', area: '132 ft chain (Jodhpur, Barmer, Pali, Nagaur, Bharatpur, Bundi)', sqft: 132 * 132, basis: `132 ft × 132 ft; 2½ bigha make an acre. ${SOME_DISTRICTS}`, source: RAJASTHAN },
  { id: 'rajasthan-127', state: 'Rajasthan', area: '127½ ft chain (parts of Bikaner, Churu, Ganganagar)', sqft: 127.5 * 127.5, basis: `127½ ft × 127½ ft; about 2.68 bigha make an acre. ${SOME_DISTRICTS}`, source: RAJASTHAN },
  { id: 'rajasthan-110', state: 'Rajasthan', area: '110 ft chain (former Sikar thikana)', sqft: 110 * 110, basis: `110 ft × 110 ft; 3 bigha 12 biswa make an acre. ${SOME_DISTRICTS}`, source: RAJASTHAN },
  { id: 'gujarat-16', state: 'Gujarat', area: 'Saurashtra vigha of 16 guntha', sqft: 16 * 1089, basis: '16 guntha of 121 sq yd', source: GUJARAT },
  { id: 'gujarat-24', state: 'Gujarat', area: 'vigha of 24 guntha (former Gaekwad areas of Saurashtra)', sqft: 24 * 1089, basis: '24 guntha of 121 sq yd', source: GUJARAT },
  { id: 'uttarakhand', state: 'Uttarakhand', sqft: 82.5 * 82.5, basis: '82½ ft × 82½ ft, 20 biswa; 6 bigha 8 biswa make an acre', source: 'Uttarakhand Academy of Administration (revenue records)' },
];

/** The size the converter starts with: the same 1,600 square yards it always used. */
export const DEFAULT_BIGHA = 'west-bengal';

/** The area units with one bigha set to `sqft` square feet (no usable size gives no bigha figures). */
export function withBigha(group: UnitGroup, sqft: number, note: string): UnitGroup {
  const factor = sqft > 0 && Number.isFinite(sqft) ? sqft * 0.09290304 : NaN;
  return { ...group, units: group.units.map((u) => (u.id === 'bigha' ? { ...u, factor, note } : u)) };
}

export function convert(value: number, from: Unit, to: Unit): number {
  const base = from.toBase ? from.toBase(value) : value * (from.factor ?? 1);
  return to.fromBase ? to.fromBase(base) : base / (to.factor ?? 1);
}

/** A readable number: up to 6 significant decimals, no trailing zeros, Indian digit grouping off. */
export function tidy(n: number): string {
  if (!Number.isFinite(n)) return '';
  if (n !== 0 && (Math.abs(n) >= 1e15 || Math.abs(n) < 1e-6)) return n.toExponential(6).replace(/\.?0+e/, 'e');
  return String(Number(n.toPrecision(10)));
}
