DROP POLICY "Swap ratings are public" ON public.swap_ratings;
REVOKE SELECT ON public.swap_ratings FROM anon;
CREATE POLICY "Swap participants can read ratings" ON public.swap_ratings
  FOR SELECT TO authenticated
  USING ((select auth.uid()) IN (rater_id, rated_id));
COMMENT ON TABLE public.swap_ratings IS 'Detailed swap ratings are private to the rating author and recipient; unrelated members and anonymous visitors cannot read them.';