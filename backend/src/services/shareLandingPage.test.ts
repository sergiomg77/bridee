import { test } from 'node:test';
import assert from 'node:assert/strict';
import { escapeHtml, renderBoutiqueLandingPage } from './shareLandingPage';

const boutique = {
  id: '11111111-1111-1111-1111-111111111111',
  name: 'CIEL de GIA <Bridal>',
  city: 'Hanoi',
  address: '12 "Hang" Street',
  about: null,
  logo_path: 'b1/logo.jpg',
};

const opts = { supabaseUrl: 'https://x.supabase.co', pageUrl: 'https://api.bridee.app/b/ciel', webUrl: 'https://bridee.app/boutique/11111111-1111-1111-1111-111111111111' };

test('escapeHtml escapes markup and quotes', () => {
  assert.equal(escapeHtml(`<a href="x">'&`), '&lt;a href=&quot;x&quot;&gt;&#39;&amp;');
});

test('landing page escapes boutique text and links the app', () => {
  const html = renderBoutiqueLandingPage(boutique, [], opts);
  assert.ok(html.includes('CIEL de GIA &lt;Bridal&gt; on Bridee'));
  assert.ok(!html.includes('<Bridal>'));
  assert.ok(html.includes('12 &quot;Hang&quot; Street, Hanoi'));
  assert.ok(html.includes('bridee://boutique/11111111-1111-1111-1111-111111111111'));
  assert.ok(html.includes('coming soon to the App Store'));
  assert.ok(html.includes('href="https://bridee.app/boutique/11111111-1111-1111-1111-111111111111"'));
});

test('landing page uses sized dress covers and hides hidden prices', () => {
  const html = renderBoutiqueLandingPage(
    boutique,
    [
      { title: 'Madeleine', price_sale: 800, price_currency: 'USD', price_visible: true, cover_path: 'd1/a b.jpg' },
      { title: 'Secret', price_sale: 999, price_currency: 'USD', price_visible: false, cover_path: null },
    ],
    { ...opts, iosAppUrl: 'https://apps.apple.com/app/id1', androidAppUrl: 'javascript:alert(1)' }
  );
  assert.ok(html.includes('/render/image/public/dress-photos/d1/a%20b.jpg?width=600'));
  assert.ok(html.includes('og:image" content="https://x.supabase.co/storage/v1/render/image/public/dress-photos/d1/a%20b.jpg?width=1080'));
  assert.ok(html.includes('$800.00'));
  assert.ok(!html.includes('$999.00'));
  assert.ok(html.includes('https://apps.apple.com/app/id1'));
  assert.ok(!html.includes('javascript:'));
});
