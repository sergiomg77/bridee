// Same rules as the backend's cityMatch: "Hà Nội", "Ha Noi" and "Hanoi" are one city;
// "Saigon", "HCMC" and "TP. Hồ Chí Minh" are Ho Chi Minh City.
const CITY_ALIASES: Record<string, string> = {
  saigon: 'hochiminh',
  hcm: 'hochiminh',
  hcmc: 'hochiminh',
  tphcm: 'hochiminh',
  hochiminhcity: 'hochiminh',
  hanoicity: 'hanoi',
  danangcity: 'danang',
};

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
