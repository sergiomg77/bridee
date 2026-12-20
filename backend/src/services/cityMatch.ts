// Matches city names typed in different ways ("Hà Nội", "Ha Noi", "Hanoi", "TP. Hồ Chí Minh", "Saigon")
// so a bride's profile city can be compared with a boutique's city.

const CITY_ALIASES: Record<string, string> = {
  saigon: 'hochiminh',
  hcm: 'hochiminh',
  hcmc: 'hochiminh',
  tphcm: 'hochiminh',
  hochiminhcity: 'hochiminh',
  hanoicity: 'hanoi',
  danangcity: 'danang',
};

// Lowercase, strip accents and punctuation/spaces, drop "city" / "thanh pho" / "tp" wrappers, apply aliases
export function normalizeCity(raw: string | null | undefined): string {
  if (!raw) return '';
  let key = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
  if (CITY_ALIASES[key]) return CITY_ALIASES[key];
  key = key.replace(/^(thanhpho|tp)/, '').replace(/city$/, '');
  return CITY_ALIASES[key] ?? key;
}

export function sameCity(a: string | null | undefined, b: string | null | undefined): boolean {
  const na = normalizeCity(a);
  return na !== '' && na === normalizeCity(b);
}

export type CityCount = { city: string; count: number };

// Distinct cities (first spelling seen wins), most dresses first
export function countCities(cities: Array<string | null | undefined>): CityCount[] {
  const byKey = new Map<string, CityCount>();
  for (const city of cities) {
    const key = normalizeCity(city);
    if (!key || !city) continue;
    const existing = byKey.get(key);
    if (existing) existing.count += 1;
    else byKey.set(key, { city: city.trim(), count: 1 });
  }
  return Array.from(byKey.values()).sort((a, b) => b.count - a.count || a.city.localeCompare(b.city));
}
