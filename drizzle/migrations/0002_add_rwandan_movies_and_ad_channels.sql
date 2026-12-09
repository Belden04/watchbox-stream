ALTER TABLE public.movies
  ADD COLUMN is_rwandan BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE public.movies
  ADD CONSTRAINT rwandan_movies_require_youtube
  CHECK (NOT is_rwandan OR NULLIF(BTRIM(youtube_url), '') IS NOT NULL);

COMMENT ON COLUMN public.movies.is_rwandan IS 'Rwandan movies appear in their own section and must use a YouTube link.';

CREATE TABLE public.ad_campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  image_url TEXT,
  destination_url TEXT NOT NULL,
  channel TEXT NOT NULL DEFAULT 'offers',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT ad_campaigns_title_not_blank CHECK (LENGTH(BTRIM(title)) > 0),
  CONSTRAINT ad_campaigns_destination_http CHECK (destination_url ~ '^https?://'),
  CONSTRAINT ad_campaigns_image_http CHECK (image_url IS NULL OR image_url ~ '^https?://'),
  CONSTRAINT ad_campaigns_channel_valid CHECK (channel IN ('home', 'movies', 'rwandan', 'offers'))
);

GRANT SELECT ON public.ad_campaigns TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.ad_campaigns TO authenticated;
GRANT ALL ON public.ad_campaigns TO service_role;

ALTER TABLE public.ad_campaigns ENABLE ROW LEVEL SECURITY;

CREATE POLICY ad_campaigns_public_active_read
ON public.ad_campaigns FOR SELECT
TO anon, authenticated
USING (is_active = TRUE);

CREATE POLICY ad_campaigns_admin_all
ON public.ad_campaigns FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER ad_campaigns_updated_at
BEFORE UPDATE ON public.ad_campaigns
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.ad_clicks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID NOT NULL REFERENCES public.ad_campaigns(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT INSERT ON public.ad_clicks TO anon, authenticated;
GRANT SELECT ON public.ad_clicks TO authenticated;
GRANT ALL ON public.ad_clicks TO service_role;

ALTER TABLE public.ad_clicks ENABLE ROW LEVEL SECURITY;

CREATE POLICY ad_clicks_public_insert
ON public.ad_clicks FOR INSERT
TO anon, authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.ad_campaigns
    WHERE id = campaign_id AND is_active = TRUE
  )
);

CREATE POLICY ad_clicks_admin_read
ON public.ad_clicks FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));