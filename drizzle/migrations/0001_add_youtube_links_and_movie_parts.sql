ALTER TABLE public.movies
  ADD COLUMN IF NOT EXISTS youtube_url TEXT,
  ADD COLUMN IF NOT EXISTS part_label TEXT;

COMMENT ON COLUMN public.movies.youtube_url IS 'Optional canonical YouTube watch URL for in-site embedded playback.';
COMMENT ON COLUMN public.movies.part_label IS 'Optional part label (A, B, C, etc.); rows with the same title or series title are presented as one movie.';