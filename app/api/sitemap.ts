import { getAllDresses, getBoutiques } from '../server/api';
import { SITE_URL } from '../server/pages';

function entry(path: string, lastmod?: string): string {
  const date = lastmod ? `<lastmod>${lastmod.slice(0, 10)}</lastmod>` : '';
  return `<url><loc>${SITE_URL}${path}</loc>${date}</url>`;
}

// GET /sitemap.xml: every public page, so search engines find all dresses and boutiques
export async function GET(): Promise<Response> {
  const [dresses, boutiques] = await Promise.all([getAllDresses(), getBoutiques()]);

  // A partial sitemap would tell search engines that pages are gone
  if (!dresses || !boutiques.data) {
    return new Response('Sitemap is temporarily unavailable', { status: 503, headers: { 'Retry-After': '600' } });
  }

  const urls = [
    entry('/'),
    entry('/discover'),
    entry('/explore'),
    ...boutiques.data.map((b) => entry(`/boutique/${b.id}`)),
    ...dresses.map((d) => entry(`/dress/${d.id}`, d.created_at)),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}
