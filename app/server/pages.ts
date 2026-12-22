// Plain HTML for the public pages. The app draws its pages in the browser, so search engines, AI
// assistants and link previews would otherwise see an empty page. This puts the page's title, preview
// tags and text in the HTML the server sends; the app replaces the text as soon as it has loaded.

import {
  getAllDresses,
  getBoutique,
  getBoutiqueDresses,
  getCatalogue,
  getDress,
  type PublicBoutique,
  type PublicDress,
} from './api';

export const SITE_URL = 'https://bridee.app';
const SUPABASE_URL = process.env.EXPO_PUBLIC_BRIDEE_SUPABASE_URL ?? '';
const HOME_DRESSES = 12;

export type PageView = 'home' | 'discover' | 'explore' | 'dress' | 'boutique';

export type PageContent = {
  status: number;
  // False when the API could not be reached, so the page isn't kept in the cache
  cacheable: boolean;
  head: string;
  body: string;
};

type HeadOptions = {
  title: string;
  description: string;
  path: string;
  image?: string | null;
  jsonLd?: object;
  noindex?: boolean;
};

const HOME_TITLE = 'Bridee | Wedding dresses from real boutiques, with AI try-on';
const HOME_DESCRIPTION =
  'Browse real wedding dresses from real bridal boutiques, see how they look on you with AI, and book a visit.';

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function imageUrl(bucket: string, path: string, width: number): string | null {
  if (!SUPABASE_URL) return null;
  const encoded = path.split('/').map(encodeURIComponent).join('/');
  return `${SUPABASE_URL}/storage/v1/render/image/public/${bucket}/${encoded}?width=${width}&quality=70`;
}

function coverUrl(dress: PublicDress, width: number): string | null {
  const cover = [...(dress.dresses.dress_photos ?? [])].sort((a, b) => a.sort_order - b.sort_order)[0];
  return cover ? imageUrl('dress-photos', cover.path, width) : null;
}

function formatPrice(amount: number, currency: string): string {
  if (currency === 'VND') return `${amount.toLocaleString('vi-VN')}₫`;
  if (currency === 'USD') return `$${amount.toLocaleString('en-US')}`;
  return `${amount.toLocaleString('en-US')} ${currency}`;
}

function shorten(text: string, max = 160): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  return clean.length <= max ? clean : `${clean.slice(0, max - 1).trimEnd()}…`;
}

function renderHead({ title, description, path, image, jsonLd, noindex }: HeadOptions): string {
  const url = `${SITE_URL}${path}`;
  const img = image ?? `${SITE_URL}/icon-512.png`;
  const tags = [
    `<title>${escapeHtml(title)}</title>`,
    `<meta name="description" content="${escapeHtml(description)}" />`,
    `<link rel="canonical" href="${escapeHtml(url)}" />`,
    '<meta property="og:type" content="website" />',
    '<meta property="og:site_name" content="Bridee" />',
    `<meta property="og:title" content="${escapeHtml(title)}" />`,
    `<meta property="og:description" content="${escapeHtml(description)}" />`,
    `<meta property="og:url" content="${escapeHtml(url)}" />`,
    `<meta property="og:image" content="${escapeHtml(img)}" />`,
    `<meta name="twitter:card" content="${image ? 'summary_large_image' : 'summary'}" />`,
  ];
  if (noindex) tags.push('<meta name="robots" content="noindex" />');
  if (jsonLd) {
    // "<" is escaped so text from the database can't close the script tag
    const json = JSON.stringify({ '@context': 'https://schema.org', ...jsonLd }).replace(/</g, '\\u003c');
    tags.push(`<script type="application/ld+json">${json}</script>`);
  }
  return tags.join('\n    ');
}

const NAV =
  '<header><a class="brand" href="/">Bridee</a><nav><a href="/discover">Browse dresses</a><a href="/explore">Explore</a><a href="/sign-in">Sign in</a></nav></header>';

function layout(main: string): string {
  return `<div id="prerender">${NAV}<main>${main}</main></div>`;
}

function dressList(dresses: PublicDress[]): string {
  const items = dresses.map((d) => {
    const img = coverUrl(d, 600);
    const price = d.price_sale !== null ? `<p>${escapeHtml(formatPrice(d.price_sale, d.price_currency))}</p>` : '';
    const boutique = d.boutiques ? `<p>${escapeHtml(d.boutiques.name)}</p>` : '';
    return `<li><a href="/dress/${encodeURIComponent(d.id)}">${
      img ? `<img src="${escapeHtml(img)}" alt="${escapeHtml(d.dresses.title)}" loading="lazy" />` : ''
    }<h3>${escapeHtml(d.dresses.title)}</h3></a>${boutique}${price}</li>`;
  });
  return `<ul class="dresses">${items.join('')}</ul>`;
}

function boutiqueList(boutiques: PublicBoutique[]): string {
  const items = boutiques.map(
    (b) =>
      `<li><a href="/boutique/${encodeURIComponent(b.id)}">${escapeHtml(b.name)}</a>${b.city ? `, ${escapeHtml(b.city)}` : ''}</li>`,
  );
  return `<ul>${items.join('')}</ul>`;
}

// Same message as LandingScreen, with links to every boutique
async function renderHome(): Promise<PageContent> {
  const { dresses, boutiques } = await getCatalogue();

  const main = `
<h1>Find your wedding dress</h1>
<p>${HOME_DESCRIPTION}</p>
<p><a class="button" href="/discover">Browse dresses</a></p>
${dresses?.length ? `<h2>New on Bridee</h2>${dressList(dresses.slice(0, HOME_DRESSES))}` : ''}
<h2>How it works</h2>
<ol>
<li><strong>Browse.</strong> Look through dresses from bridal boutiques, with prices, sizes and details. No account needed.</li>
<li><strong>Try on with AI.</strong> Upload a photo of yourself and see the dress on you before you visit.</li>
<li><strong>Meet the boutique.</strong> Message the boutique and book an appointment to try the dress in person.</li>
</ol>
<h2>Who it's for</h2>
<p><strong>Brides:</strong> shortlist dresses at home, compare them side by side, and visit only the boutiques you like.</p>
<p><strong>Boutiques:</strong> show your collection to brides who are looking, and share one link to your page.</p>
${boutiques?.length ? `<h2>Bridal boutiques on Bridee</h2>${boutiqueList(boutiques)}` : ''}
<section lang="vi"><h2>Tìm chiếc váy cưới của bạn</h2><p>Xem váy cưới thật từ các cửa hàng váy cưới, thử váy trên ảnh của bạn bằng AI và đặt lịch đến thử.</p></section>`;

  return {
    status: 200,
    cacheable: dresses !== null && boutiques !== null,
    head: renderHead({
      title: HOME_TITLE,
      description: HOME_DESCRIPTION,
      path: '/',
      jsonLd: { '@type': 'WebSite', name: 'Bridee', url: SITE_URL, description: HOME_DESCRIPTION },
    }),
    body: layout(main),
  };
}

async function renderBrowse(view: 'discover' | 'explore'): Promise<PageContent> {
  const dresses = await getAllDresses();
  const description = 'Wedding dresses from bridal boutiques on Bridee, with photos, prices and sizes. Browse without an account.';
  return {
    status: 200,
    cacheable: dresses !== null,
    head: renderHead({
      title: view === 'discover' ? 'Browse wedding dresses | Bridee' : 'Explore wedding dresses | Bridee',
      description,
      path: `/${view}`,
    }),
    body: layout(`<h1>Wedding dresses</h1><p>${description}</p>${dressList(dresses ?? [])}`),
  };
}

function dressFacts(dress: PublicDress): Array<[string, string]> {
  const d = dress.dresses;
  const facts: Array<[string, string | null | undefined]> = [
    ['Designer', d.designer],
    ['Silhouette', d.silhouette],
    ['Neckline', d.neckline],
    ['Sleeve', d.sleeve],
    ['Length', d.length],
    ['Train', d.train],
    ['Colour', d.color_name],
    ['Fabric', d.fabric?.join(', ')],
    ['Style', d.style_tags?.join(', ')],
    ['Available sizes', dress.available_sizes?.join(', ')],
    ['Price', dress.price_sale !== null ? formatPrice(dress.price_sale, dress.price_currency) : null],
    ['Rental price', dress.price_rental !== null ? formatPrice(dress.price_rental, dress.price_currency) : null],
  ];
  return facts.filter((fact): fact is [string, string] => Boolean(fact[1]));
}

async function renderDress(id: string): Promise<PageContent> {
  const { data: dress, notFound } = await getDress(id);
  if (!dress) return renderMissing(notFound);

  const d = dress.dresses;
  const boutique = dress.boutiques;
  const where = boutique ? ` at ${boutique.name}${boutique.city ? `, ${boutique.city}` : ''}` : '';
  const description = shorten(d.long_description || d.subtitle || `${d.title}, a wedding dress${where}. See it on Bridee.`);
  const image = coverUrl(dress, 1080);
  const path = `/dress/${dress.id}`;

  const main = `
<h1>${escapeHtml(d.title)}</h1>
${boutique ? `<p>Available at <a href="/boutique/${encodeURIComponent(boutique.id)}">${escapeHtml(boutique.name)}</a>${boutique.city ? `, ${escapeHtml(boutique.city)}` : ''}</p>` : ''}
${image ? `<img class="hero" src="${escapeHtml(image)}" alt="${escapeHtml(d.title)}" />` : ''}
${d.subtitle ? `<p>${escapeHtml(d.subtitle)}</p>` : ''}
${d.long_description ? `<p>${escapeHtml(d.long_description)}</p>` : ''}
<dl>${dressFacts(dress).map(([k, v]) => `<dt>${k}</dt><dd>${escapeHtml(v)}</dd>`).join('')}</dl>`;

  return {
    status: 200,
    cacheable: true,
    head: renderHead({
      title: [d.title, boutique?.name, 'Bridee'].filter(Boolean).join(' | '),
      description,
      path,
      image,
      jsonLd: {
        '@type': 'Product',
        name: d.title,
        description,
        category: 'Wedding dress',
        url: `${SITE_URL}${path}`,
        ...(image ? { image } : {}),
        ...(d.color_name ? { color: d.color_name } : {}),
        ...(d.designer ? { brand: { '@type': 'Brand', name: d.designer } } : {}),
        ...(dress.price_sale !== null
          ? {
              offers: {
                '@type': 'Offer',
                price: dress.price_sale,
                priceCurrency: dress.price_currency,
                url: `${SITE_URL}${path}`,
                ...(boutique ? { seller: { '@type': 'Organization', name: boutique.name } } : {}),
              },
            }
          : {}),
      },
    }),
    body: layout(main),
  };
}

async function renderBoutique(id: string): Promise<PageContent> {
  const [{ data: boutique, notFound }, dresses] = await Promise.all([getBoutique(id), getBoutiqueDresses(id)]);
  if (!boutique) return renderMissing(notFound);

  const place = [boutique.address, boutique.city].filter(Boolean).join(', ');
  const description = shorten(
    boutique.about || `See ${boutique.name}'s wedding dresses on Bridee and try them on with AI before you visit.`,
  );
  const list = dresses.data ?? [];
  const logo = boutique.logo_path ? imageUrl('boutique-logos', boutique.logo_path, 240) : null;
  const image = list.map((d) => coverUrl(d, 1080)).find(Boolean) ?? logo;
  const path = `/boutique/${boutique.id}`;

  const main = `
<h1>${escapeHtml(boutique.name)}</h1>
${place ? `<p>${escapeHtml(place)}</p>` : ''}
${boutique.specialty_tags?.length ? `<p>${escapeHtml(boutique.specialty_tags.join(' · '))}</p>` : ''}
${boutique.about ? `<p>${escapeHtml(boutique.about)}</p>` : ''}
${list.length ? `<h2>Wedding dresses</h2>${dressList(list)}` : ''}`;

  return {
    status: 200,
    cacheable: dresses.data !== null,
    head: renderHead({
      title: `${boutique.name}${boutique.city ? `, ${boutique.city}` : ''} | Bridal boutique on Bridee`,
      description,
      path,
      image,
      // No dresses yet: visitors can open the page, search engines skip it
      noindex: dresses.data?.length === 0,
      jsonLd: {
        '@type': 'ClothingStore',
        name: boutique.name,
        description,
        url: `${SITE_URL}${path}`,
        ...(image ? { image } : {}),
        ...(place
          ? {
              address: {
                '@type': 'PostalAddress',
                ...(boutique.address ? { streetAddress: boutique.address } : {}),
                ...(boutique.city ? { addressLocality: boutique.city } : {}),
                ...(boutique.country ? { addressCountry: boutique.country } : {}),
              },
            }
          : {}),
      },
    }),
    body: layout(main),
  };
}

// The app shows its own "not found" or error message; the status tells search engines to skip the page
function renderMissing(notFound: boolean): PageContent {
  return {
    status: notFound ? 404 : 200,
    cacheable: false,
    head: '<title>Bridee</title>\n    <meta name="robots" content="noindex" />',
    body: '',
  };
}

export function renderPage(view: PageView, id: string): Promise<PageContent> {
  switch (view) {
    case 'home':
      return renderHome();
    case 'discover':
    case 'explore':
      return renderBrowse(view);
    case 'dress':
      return renderDress(id);
    case 'boutique':
      return renderBoutique(id);
  }
}

const HEAD_SLOT = /<!-- page-head -->[\s\S]*?<!-- \/page-head -->/;
const BODY_SLOT = '<!-- page-body -->';

export function fillTemplate(template: string, content: PageContent): string {
  // Replacer functions, so "$" in dress prices isn't read as a replacement pattern
  return template.replace(HEAD_SLOT, () => content.head).replace(BODY_SLOT, () => content.body);
}
