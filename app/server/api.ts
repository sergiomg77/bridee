// Public Bridee API reads for the pages the web server renders (server/pages.ts, api/sitemap.ts).
// No token is sent, so these get the same guest data as any visitor.

const API_URL = process.env.EXPO_PUBLIC_BRIDEE_API_URL || 'https://api.bridee.app';
const TIMEOUT_MS = 6000;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Photo = { path: string; sort_order: number };

export type PublicDress = {
  id: string;
  created_at?: string;
  price_sale: number | null;
  price_rental: number | null;
  price_currency: string;
  available_sizes: string[] | null;
  dresses: {
    title: string;
    subtitle?: string | null;
    long_description?: string | null;
    designer?: string | null;
    silhouette?: string | null;
    neckline?: string | null;
    sleeve?: string | null;
    length?: string | null;
    train?: string | null;
    color_name?: string | null;
    fabric?: string[] | null;
    style_tags?: string[] | null;
    dress_photos?: Photo[] | null;
  };
  boutiques?: { id: string; name: string; city: string | null } | null;
};

export type PublicBoutique = {
  id: string;
  name: string;
  about?: string | null;
  address?: string | null;
  city: string | null;
  country?: string | null;
  website?: string | null;
  logo_path: string | null;
  specialty_tags: string[] | null;
};

// notFound is true only when the API says so; a failed call must not look like a missing page
export type ApiResult<T> = { data: T | null; notFound: boolean };

async function get<T>(path: string): Promise<ApiResult<T>> {
  try {
    const response = await fetch(`${API_URL}${path}`, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (response.status === 404) return { data: null, notFound: true };
    if (!response.ok) {
      console.error(`Bridee API ${path} answered ${response.status}`);
      return { data: null, notFound: false };
    }
    const body = (await response.json()) as { data: T | null };
    return { data: body.data, notFound: false };
  } catch (err) {
    console.error(`Bridee API ${path} failed`, err);
    return { data: null, notFound: false };
  }
}

function getById<T>(prefix: string, id: string, suffix = ''): Promise<ApiResult<T>> {
  if (!UUID_RE.test(id)) return Promise.resolve({ data: null, notFound: true });
  return get<T>(`${prefix}/${id}${suffix}`);
}

export const getDress = (id: string) => getById<PublicDress>('/api/dresses', id);
export const getBoutique = (id: string) => getById<PublicBoutique>('/api/boutiques', id);
export const getBoutiqueDresses = (id: string) => getById<PublicDress[]>('/api/boutiques', id, '/dresses');

export async function getAllDresses(): Promise<PublicDress[] | null> {
  const { data } = await get<{ dresses: PublicDress[] }>('/api/dresses/nearby');
  return data?.dresses ?? null;
}

// Every dress, and the boutiques that have at least one. An empty boutique page (often a test
// account) has nothing for a visitor, so it isn't listed. A list is null when its call failed.
export async function getCatalogue(): Promise<{ dresses: PublicDress[] | null; boutiques: PublicBoutique[] | null }> {
  const [dresses, boutiques] = await Promise.all([getAllDresses(), get<PublicBoutique[]>('/api/boutiques')]);
  if (!dresses || !boutiques.data) return { dresses, boutiques: null };
  const withDresses = new Set(dresses.map((d) => d.boutiques?.id));
  return { dresses, boutiques: boutiques.data.filter((b) => withDresses.has(b.id)) };
}
