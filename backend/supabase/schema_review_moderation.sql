-- Bridee schema: review moderation | Created: 2026-12-24
-- Lets an admin hide a review, and users report one. Run after schema_dress_reviews.sql.
-- Rollback:
--   DROP TABLE public.review_reports;  (deletes every report)
--   ALTER TABLE public.boutique_reviews DROP COLUMN hidden_at;  (hidden reviews become visible again)
--   ALTER TABLE public.dress_reviews DROP COLUMN hidden_at;
--   and recreate the three boutique_reviews policies from 20260510000005_domain4_discovery_swipe.sql

-- Set when an admin hides the review; null means it is visible
ALTER TABLE public.boutique_reviews ADD COLUMN IF NOT EXISTS hidden_at timestamptz;
ALTER TABLE public.dress_reviews    ADD COLUMN IF NOT EXISTS hidden_at timestamptz;

-- One report per person per review, about a boutique review or a dress review
CREATE TABLE IF NOT EXISTS public.review_reports (
  id                   uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id          uuid        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  boutique_review_id   uuid        REFERENCES public.boutique_reviews(id) ON DELETE CASCADE,
  dress_review_id      uuid        REFERENCES public.dress_reviews(id) ON DELETE CASCADE,
  reason               text        NOT NULL CHECK (reason IN ('offensive','spam','false','other')),
  -- Set when an admin has decided to hide or keep the review
  resolved_at          timestamptz,
  created_at           timestamptz NOT NULL DEFAULT now(),
  CHECK (num_nonnulls(boutique_review_id, dress_review_id) = 1),
  UNIQUE (reporter_id, boutique_review_id),
  UNIQUE (reporter_id, dress_review_id)
);

CREATE INDEX IF NOT EXISTS idx_review_reports_boutique_review ON public.review_reports(boutique_review_id);
CREATE INDEX IF NOT EXISTS idx_review_reports_dress_review    ON public.review_reports(dress_review_id);

-- Only the API (service role) reads and writes reports, so there are no policies
ALTER TABLE public.review_reports ENABLE ROW LEVEL SECURITY;

-- Without this, anyone could read hidden reviews and their writers' ids straight from the database,
-- and a writer could un-hide her own review. The app only goes through the API.
DROP POLICY IF EXISTS "boutique_reviews_select_public" ON public.boutique_reviews;
DROP POLICY IF EXISTS "boutique_reviews_insert_authenticated" ON public.boutique_reviews;
DROP POLICY IF EXISTS "boutique_reviews_update_own" ON public.boutique_reviews;
DROP POLICY IF EXISTS "boutique_reviews_select_own" ON public.boutique_reviews;

CREATE POLICY "boutique_reviews_select_own"
  ON public.boutique_reviews FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);
