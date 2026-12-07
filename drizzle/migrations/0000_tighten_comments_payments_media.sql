DROP POLICY IF EXISTS comments_public_read ON public.comments;
CREATE POLICY comments_public_read ON public.comments FOR SELECT TO anon, authenticated
USING (movie_id IS NOT NULL OR is_pinned = true);

DROP POLICY IF EXISTS pp_insert_anyone ON public.premium_payments;
CREATE POLICY pp_insert_anyone ON public.premium_payments FOR INSERT TO anon, authenticated
WITH CHECK (
  status = 'pending'
  AND (user_id IS NULL OR user_id = (select auth.uid()))
  AND length(btrim(full_name)) > 0
  AND length(btrim(email)) > 0
  AND length(btrim(method)) > 0
  AND amount > 0
);

DROP POLICY IF EXISTS media_public_read ON storage.objects;
CREATE POLICY media_admin_read ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = ANY (ARRAY['posters','videos','thumbnails']) AND (select public.has_role((select auth.uid()), 'admin')));