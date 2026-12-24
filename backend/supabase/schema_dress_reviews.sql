-- Bridee schema: dress reviews | Created: 2026-12-24
-- Boutiques already have boutique_reviews; this is the same thing for a dress in a boutique.
-- Rollback: DROP TABLE public.dress_reviews;  (deletes every dress review)

CREATE TABLE IF NOT EXISTS public.dress_reviews (
  id                  uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             uuid        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  boutique_dress_id   uuid        NOT NULL REFERENCES public.boutique_dresses(id) ON DELETE CASCADE,
  rating              int         NOT NULL CHECK (rating BETWEEN 1 AND 5),
  body                text        CHECK (char_length(body) <= 1000),
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, boutique_dress_id)
);

CREATE INDEX IF NOT EXISTS idx_dress_reviews_boutique_dress ON public.dress_reviews(boutique_dress_id);

-- The app reads and writes reviews through the API (service role), which hides reviewer ids.
-- Direct access is limited to a bride reading her own reviews.
ALTER TABLE public.dress_reviews ENABLE ROW LEVEL SECURITY;

CREATE POLICY "dress_reviews_select_own"
  ON public.dress_reviews FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);
