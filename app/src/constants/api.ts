const BASE = process.env.EXPO_PUBLIC_BRIDEE_API_URL ?? '';
// Public links people open in a browser (shared boutique pages). Defaults to the production API,
// which serves /b/<slug>, so a link shared from a dev build still works for the person receiving it.
const SHARE_BASE = process.env.EXPO_PUBLIC_BRIDEE_SHARE_URL ?? 'https://api.bridee.app';

export const API = {
  users: {
    profile: () => `${BASE}/api/users/profile`,
    roles: () => `${BASE}/api/users/roles`,
    promo: () => `${BASE}/api/users/promo`,
    deleteMe: () => `${BASE}/api/users/me`,
  },
  boutiques: {
    detail: (id: string) => `${BASE}/api/boutiques/${id}`,
    slots: (id: string) => `${BASE}/api/boutiques/${id}/slots`,
    save: (id: string) => `${BASE}/api/boutiques/${id}/save`,
    saved: () => `${BASE}/api/boutiques/saved`,
    dresses: (id: string) => `${BASE}/api/boutiques/${id}/dresses`,
    reviews: (id: string) => `${BASE}/api/boutiques/${id}/reviews`,
    search: () => `${BASE}/api/boutiques/search`,
  },
  dresses: {
    feed: () => `${BASE}/api/dresses/feed`,
    explore: () => `${BASE}/api/dresses/explore`,
    nearby: () => `${BASE}/api/dresses/nearby`,
    detail: (id: string) => `${BASE}/api/dresses/${id}`,
    reviews: (id: string) => `${BASE}/api/dresses/${id}/reviews`,
    similar: (id: string) => `${BASE}/api/dresses/similar/${id}`,
    search: () => `${BASE}/api/dresses/search`,
  },
  reviews: {
    report: (type: string, id: string) => `${BASE}/api/reviews/${type}/${id}/report`,
  },
  swipes: {
    record: () => `${BASE}/api/swipes`,
    saved: () => `${BASE}/api/swipes/saved`,
  },
  tryon: {
    referencePhotos: () => `${BASE}/api/tryon/reference-photos`,
    jobs: () => `${BASE}/api/tryon/jobs`,
    job: (id: string) => `${BASE}/api/tryon/jobs/${id}`,
  },
  appointments: {
    list: () => `${BASE}/api/appointments`,
    cancel: (id: string) => `${BASE}/api/appointments/${id}/cancel`,
  },
  conversations: {
    list: () => `${BASE}/api/conversations`,
    messages: (id: string) => `${BASE}/api/conversations/${id}/messages`,
    read: (id: string) => `${BASE}/api/conversations/${id}/read`,
  },
  marketplace: {
    categories: () => `${BASE}/api/marketplace/categories`,
    listings: () => `${BASE}/api/marketplace/listings`,
    listingDetail: (id: string) => `${BASE}/api/marketplace/listings/${id}`,
    listingSave: (id: string) => `${BASE}/api/marketplace/listings/${id}/save`,
    savedListings: () => `${BASE}/api/marketplace/saved`,
    vendor: (id: string) => `${BASE}/api/marketplace/vendors/${id}`,
  },
  search: {
    dresses: () => `${BASE}/api/dresses/search`,
    keywords: () => `${BASE}/api/search/keywords`,
    boutiques: () => `${BASE}/api/boutiques/search`,
  },
  share: {
    boutique: (slugOrId: string) => `${SHARE_BASE}/b/${encodeURIComponent(slugOrId)}`,
  },
  admin: {},
} as const;
