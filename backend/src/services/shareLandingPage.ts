// Public web page for a shared boutique link (https://api.bridee.app/b/<slug>).
// Boutiques send this link to customers (e.g. in an Instagram DM). The page shows the boutique and a
// few dresses, has link-preview tags, and points the customer to the Bridee app to try the dresses on.

export type LandingBoutique = {
  id: string;
  name: string;
  city: string | null;
  address: string | null;
  about: string | null;
  logo_path: string | null;
};

export type LandingDress = {
  title: string;
  price_sale: number | null;
  price_currency: string;
  price_visible: boolean | null;
  cover_path: string | null;
};

export type LandingOptions = {
  supabaseUrl: string;
  pageUrl: string;
  // The boutique's page on the web version, which anyone can browse without signing in
  webUrl: string;
  iosAppUrl?: string;
  androidAppUrl?: string;
};

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Only https links may go into the page
function safeHttpsUrl(url: string | undefined): string | null {
  if (!url) return null;
  try {
    return new URL(url).protocol === 'https:' ? url : null;
  } catch {
    return null;
  }
}

function imageUrl(supabaseUrl: string, bucket: string, path: string, width: number): string {
  const encoded = path.split('/').map(encodeURIComponent).join('/');
  return `${supabaseUrl}/storage/v1/render/image/public/${bucket}/${encoded}?width=${width}&quality=70`;
}

export function formatLandingPrice(amount: number, currency: string): string {
  if (currency === 'VND') return `${amount.toLocaleString('vi-VN')}₫`;
  if (currency === 'USD') {
    return `$${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
  return `${amount.toLocaleString('en-US')} ${currency}`;
}

export function renderBoutiqueLandingPage(
  boutique: LandingBoutique,
  dresses: LandingDress[],
  options: LandingOptions
): string {
  const name = escapeHtml(boutique.name);
  const place = escapeHtml([boutique.address, boutique.city].filter(Boolean).join(', '));
  const description = escapeHtml(
    `See ${boutique.name}'s wedding dresses on Bridee and try them on virtually with AI before you visit.`
  );
  const logoUrl = boutique.logo_path ? imageUrl(options.supabaseUrl, 'boutique-logos', boutique.logo_path, 240) : null;
  const firstCover = dresses.find((d) => d.cover_path)?.cover_path ?? null;
  const previewImage = firstCover
    ? imageUrl(options.supabaseUrl, 'dress-photos', firstCover, 1080)
    : logoUrl;
  const deepLink = `bridee://boutique/${encodeURIComponent(boutique.id)}`;
  const ios = safeHttpsUrl(options.iosAppUrl);
  const android = safeHttpsUrl(options.androidAppUrl);

  const dressCards = dresses
    .map((d) => {
      const img = d.cover_path
        ? `<img src="${escapeHtml(imageUrl(options.supabaseUrl, 'dress-photos', d.cover_path, 600))}" alt="${escapeHtml(d.title)}" loading="lazy">`
        : '<div class="ph"></div>';
      const price =
        d.price_visible !== false && d.price_sale !== null
          ? `<p class="price">${escapeHtml(formatLandingPrice(d.price_sale, d.price_currency))}</p>`
          : '';
      return `<div class="card">${img}<p class="title">${escapeHtml(d.title)}</p>${price}</div>`;
    })
    .join('');

  const storeButtons =
    ios || android
      ? `${ios ? `<a class="btn ghost" href="${escapeHtml(ios)}">Download on the App Store</a>` : ''}${
          android ? `<a class="btn ghost" href="${escapeHtml(android)}">Get it on Google Play</a>` : ''
        }`
      : '<p class="note">The Bridee app is coming soon to the App Store and Google Play.</p>';

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${name} on Bridee</title>
<meta name="description" content="${description}">
<link rel="canonical" href="${escapeHtml(options.webUrl)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Bridee">
<meta property="og:title" content="${name} on Bridee">
<meta property="og:description" content="${description}">
<meta property="og:url" content="${escapeHtml(options.pageUrl)}">
${previewImage ? `<meta property="og:image" content="${escapeHtml(previewImage)}">` : ''}
<meta name="twitter:card" content="summary_large_image">
<style>
*{box-sizing:border-box}body{margin:0;background:#FAF8F5;color:#3A2E2B;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif}
main{max-width:480px;margin:0 auto;padding:28px 20px 40px}
.brand{font-family:Georgia,"Times New Roman",serif;font-size:22px;letter-spacing:.5px;margin:0 0 24px;text-align:center}
.head{display:flex;align-items:center;gap:14px}.logo{width:64px;height:64px;border-radius:50%;object-fit:cover;background:#EFE9E4}
h1{font-family:Georgia,"Times New Roman",serif;font-size:24px;margin:0}.place{color:#8C827F;font-size:14px;margin:4px 0 0}
.about{font-size:15px;line-height:1.5;margin:18px 0 0}
.cta{margin:22px 0 6px;display:flex;flex-direction:column;gap:10px}
.btn{display:block;text-align:center;padding:14px 18px;border-radius:999px;background:#D8A7A7;color:#fff;font-weight:600;text-decoration:none;font-size:16px}
.btn.ghost{background:transparent;color:#3A2E2B;border:1px solid #D8A7A7}
.note{color:#8C827F;font-size:13px;text-align:center;margin:4px 0 0}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:24px}
.card{background:#fff;border-radius:14px;overflow:hidden}.card img,.ph{width:100%;aspect-ratio:3/4;object-fit:cover;display:block;background:#EFE9E4}
.title{font-size:14px;font-weight:600;margin:8px 10px 2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.price{font-size:13px;color:#B07F7F;margin:0 10px 10px}
</style>
</head>
<body>
<main>
<p class="brand">Bridee</p>
<div class="head">
${logoUrl ? `<img class="logo" src="${escapeHtml(logoUrl)}" alt="">` : '<div class="logo"></div>'}
<div><h1>${name}</h1>${place ? `<p class="place">${place}</p>` : ''}</div>
</div>
${boutique.about ? `<p class="about">${escapeHtml(boutique.about)}</p>` : ''}
<div class="cta">
<a class="btn" href="${escapeHtml(options.webUrl)}">Browse the collection</a>
<a class="btn ghost" href="${escapeHtml(deepLink)}">Open in the Bridee app</a>
${storeButtons}
</div>
<p class="note">Try these dresses on virtually with AI on Bridee.</p>
<div class="grid">${dressCards}</div>
</main>
</body>
</html>`;
}

export function renderNotFoundPage(): string {
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Bridee</title></head><body style="font-family:sans-serif;background:#FAF8F5;color:#3A2E2B;text-align:center;padding:60px 20px"><h1 style="font-family:Georgia,serif">Bridee</h1><p>This boutique link is no longer available.</p></body></html>`;
}
