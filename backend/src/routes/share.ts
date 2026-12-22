import { Router } from 'express';
import { supabase } from '../lib/supabase';
import { logger } from '../lib/logger';
import { LandingDress, renderBoutiqueLandingPage, renderNotFoundPage } from '../services/shareLandingPage';

const router = Router();

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SLUG_RE = /^[a-z0-9-]{1,120}$/i;
const MAX_DRESSES = 12;

type DressRow = {
  price_sale: number | null;
  price_currency: string;
  price_visible: boolean | null;
  dresses: {
    title: string;
    is_deleted: boolean | null;
    dress_photos: Array<{ path: string; sort_order: number }> | null;
  } | null;
};

// GET /b/:slugOrId — public boutique page for shared links (no sign-in)
router.get('/:slugOrId', async (req, res) => {
  const { slugOrId } = req.params as { slugOrId: string };
  res.type('html');

  if (!SLUG_RE.test(slugOrId)) {
    res.status(404).send(renderNotFoundPage());
    return;
  }

  const column = UUID_RE.test(slugOrId) ? 'id' : 'slug';
  const { data: boutique, error } = await supabase
    .from('boutiques')
    .select('id, name, city, address, about, logo_path')
    .eq(column, slugOrId)
    .eq('status', 'active')
    .maybeSingle();

  if (error) {
    logger.error('GET /b/:slugOrId boutique query failed', error);
    res.status(500).send(renderNotFoundPage());
    return;
  }
  if (!boutique) {
    res.status(404).send(renderNotFoundPage());
    return;
  }

  const { data: rows, error: dressError } = await supabase
    .from('boutique_dresses')
    .select('price_sale, price_currency, price_visible, dresses(title, is_deleted, dress_photos(path, sort_order))')
    .eq('boutique_id', boutique.id)
    .eq('is_active', true)
    .order('created_at', { ascending: false })
    .limit(MAX_DRESSES * 2);

  // The page still works without dresses, so log and carry on
  if (dressError) logger.error('GET /b/:slugOrId dresses query failed', dressError);

  const dresses: LandingDress[] = ((rows ?? []) as unknown as DressRow[])
    .filter((r) => r.dresses && !r.dresses.is_deleted)
    .slice(0, MAX_DRESSES)
    .map((r) => {
      const photos = [...(r.dresses?.dress_photos ?? [])].sort((a, b) => a.sort_order - b.sort_order);
      return {
        title: r.dresses?.title ?? '',
        price_sale: r.price_sale,
        price_currency: r.price_currency,
        price_visible: r.price_visible,
        cover_path: photos[0]?.path ?? null,
      };
    });

  const baseUrl = process.env.BRIDEE_PUBLIC_BASE_URL ?? 'https://api.bridee.app';
  const webBaseUrl = process.env.BRIDEE_WEB_URL ?? 'https://bridee.app';
  const pageUrl = `${baseUrl}/b/${encodeURIComponent(slugOrId)}`;
  res.set('Cache-Control', 'public, max-age=300');
  res.send(
    renderBoutiqueLandingPage(boutique, dresses, {
      supabaseUrl: process.env.BRIDEE_SUPABASE_URL ?? '',
      pageUrl,
      webUrl: `${webBaseUrl}/boutique/${encodeURIComponent(boutique.id)}`,
      iosAppUrl: process.env.BRIDEE_IOS_APP_URL,
      androidAppUrl: process.env.BRIDEE_ANDROID_APP_URL,
    })
  );
});

export default router;
