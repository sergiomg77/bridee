-- Bridee schema: try-on settings | Created: 2026-12-24
-- Remembers which AI model the app uses for try-ons, so an admin can switch it from the AdminIT page.
-- Rollback: DROP TABLE public.tryon_settings;  (try-ons go back to the default model set on the server)

-- One row only: the CHECK stops a second one
CREATE TABLE IF NOT EXISTS public.tryon_settings (
  id          int         PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  model       text        NOT NULL,
  updated_by  uuid        REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at  timestamptz NOT NULL DEFAULT now()
);

-- Only the API (service role) reads and writes it, so there are no policies
ALTER TABLE public.tryon_settings ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE ON public.tryon_settings TO service_role;
