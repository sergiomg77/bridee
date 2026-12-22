// What a visitor who isn't signed in may see (web guest browsing).
// Contact details stay behind sign-up, hidden prices stay hidden, and only active boutiques are listed.

type GuestBoutiqueRef = {
  status?: string | null;
  phone?: string | null;
  zalo?: string | null;
};

export type GuestDressRow = {
  price_visible?: boolean | null;
  dresses?: { is_deleted?: boolean | null } | null;
  boutiques?: GuestBoutiqueRef | null;
};

const PRICE_FIELDS = [
  'price_sale',
  'price_original',
  'price_rental',
  'price_rental_original',
  'price_range_min',
  'price_range_max',
  'deal_price',
  'deal_percent',
] as const;

// Boutique columns a guest may read: everything on the profile except contact details and the owner's id
export const GUEST_BOUTIQUE_COLUMNS = `
  id, name, slug, about, address, city, country, latitude, longitude,
  website, facebook, instagram, tiktok, logo_path,
  specialty_tags, credential_tags, tier_label, is_top_rated, status
` as const;

export function isListedForGuests(row: GuestDressRow): boolean {
  if (!row.dresses || row.dresses.is_deleted) return false;
  return row.boutiques?.status === 'active';
}

export function toGuestDress<T extends GuestDressRow>(row: T): T {
  const copy: Record<string, unknown> = { ...row };

  if (row.price_visible === false) {
    for (const field of PRICE_FIELDS) {
      if (field in copy) copy[field] = null;
    }
  }
  if (row.boutiques) {
    const { phone: _phone, zalo: _zalo, ...boutique } = row.boutiques;
    copy.boutiques = boutique;
  }

  return copy as T;
}

export function toGuestDresses<T extends GuestDressRow>(rows: T[]): T[] {
  return rows.filter(isListedForGuests).map(toGuestDress);
}
