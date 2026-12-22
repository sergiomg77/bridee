import { readFile } from 'node:fs/promises';
import path from 'node:path';

import { fillTemplate, renderPage, type PageView } from '../server/pages';

// Serves the public pages (see the rewrites in vercel.json): the app's HTML with the page's own
// title, preview tags and text filled in.

const VIEWS: readonly PageView[] = ['home', 'discover', 'explore', 'dress', 'boutique'];

let template: Promise<string> | null = null;

function loadTemplate(): Promise<string> {
  template ??= readFile(path.join(__dirname, '..', 'dist', 'app.html'), 'utf8');
  return template;
}

export async function GET(request: Request): Promise<Response> {
  const params = new URL(request.url, 'https://bridee.app').searchParams;
  const view = VIEWS.find((v) => v === params.get('view')) ?? 'home';

  const [html, content] = await Promise.all([loadTemplate(), renderPage(view, params.get('id') ?? '')]);

  return new Response(fillTemplate(html, content), {
    status: content.status,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      // Browsers always ask again; Vercel keeps a copy for 10 minutes and refreshes it in the background
      'Cache-Control': content.cacheable
        ? 'public, max-age=0, s-maxage=600, stale-while-revalidate=86400'
        : 'no-store',
    },
  });
}
