CREATE TABLE public.swap_deals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  proposer_id uuid NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  offered_listing_id uuid REFERENCES public.listings(id) ON DELETE SET NULL,
  offered_garage_car_id uuid REFERENCES public.garage_cars(id) ON DELETE SET NULL,
  offered_title text NOT NULL CHECK (char_length(offered_title) BETWEEN 2 AND 120),
  offered_details text NOT NULL DEFAULT '' CHECK (char_length(offered_details) <= 1000),
  offered_photo text,
  cash_amount integer NOT NULL DEFAULT 0 CHECK (abs(cash_amount) <= 1000000),
  note text NOT NULL DEFAULT '' CHECK (char_length(note) <= 500),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','countered','accepted','agreed','completed','declined','withdrawn','cancelled')),
  meet_date date,
  owner_agreed_at timestamptz,
  proposer_agreed_at timestamptz,
  owner_done_at timestamptz,
  proposer_done_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (owner_id <> proposer_id)
);
COMMENT ON COLUMN public.swap_deals.cash_amount IS 'Positive: proposer adds cash to owner. Negative: owner adds cash to proposer.';
GRANT SELECT ON public.swap_deals TO authenticated;
GRANT ALL ON public.swap_deals TO service_role;
ALTER TABLE public.swap_deals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members in a swap can see it" ON public.swap_deals FOR SELECT TO authenticated
  USING ((select auth.uid()) IN (owner_id, proposer_id));
CREATE INDEX swap_deals_owner_idx ON public.swap_deals(owner_id, updated_at DESC);
CREATE INDEX swap_deals_proposer_idx ON public.swap_deals(proposer_id, updated_at DESC);
CREATE INDEX swap_deals_listing_idx ON public.swap_deals(listing_id);
CREATE INDEX swap_deals_offered_listing_idx ON public.swap_deals(offered_listing_id);
CREATE INDEX swap_deals_offered_car_idx ON public.swap_deals(offered_garage_car_id);

CREATE TABLE public.swap_ratings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id uuid NOT NULL REFERENCES public.swap_deals(id) ON DELETE CASCADE,
  rater_id uuid NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  rated_id uuid NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  body text NOT NULL DEFAULT '' CHECK (char_length(body) <= 1000),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (deal_id, rater_id)
);
GRANT SELECT ON public.swap_ratings TO authenticated, anon;
GRANT ALL ON public.swap_ratings TO service_role;
ALTER TABLE public.swap_ratings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Swap ratings are public" ON public.swap_ratings FOR SELECT TO anon, authenticated USING (true);
CREATE INDEX swap_ratings_rated_idx ON public.swap_ratings(rated_id, created_at DESC);
CREATE INDEX swap_ratings_rater_idx ON public.swap_ratings(rater_id);

ALTER TABLE public.notifications DROP CONSTRAINT IF EXISTS notifications_kind_check;
ALTER TABLE public.notifications ADD CONSTRAINT notifications_kind_check CHECK (kind = ANY (ARRAY['comment','like','join_request','membership','friend_request','friend_accepted','car_like','answer','post_review','app_update','message','car_follow','profile_follow','mention','comment_reply','comment_like','meet_rsvp','meet_reminder','repost','spotted','car_of_week','weekly_recap','rank_up','challenge','price_drop','mot_reminder','tax_reminder','issue_resolved','resolve_prompt','search_alert','offer','offer_update','review_request','order_update','auction_bid','auction_outbid','auction_won','auction_ended','badge','charge_request','charge_update','swap','swap_update']::text[]));

CREATE OR REPLACE FUNCTION public.propose_swap(target_listing uuid, offered_title text, offered_details text DEFAULT '', cash integer DEFAULT 0, swap_note text DEFAULT '', offered_listing uuid DEFAULT NULL, offered_car uuid DEFAULT NULL)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
DECLARE me uuid := (SELECT auth.uid()); v_l public.listings; v_id uuid; v_photo text; v_title text := btrim(COALESCE(offered_title,''));
BEGIN
  IF me IS NULL OR NOT private.is_active_account(me) THEN RAISE EXCEPTION 'Sign in to propose a swap.'; END IF;
  IF NOT private.age_at_least(me, 18) THEN RAISE EXCEPTION 'Buying, selling and swapping on RevMate is for people aged 18 and over.'; END IF;
  SELECT * INTO v_l FROM public.listings WHERE id = target_listing;
  IF NOT FOUND OR v_l.status <> 'active' THEN RAISE EXCEPTION 'This car is no longer available.'; END IF;
  IF v_l.type <> 'car' OR NOT v_l.open_to_swaps THEN RAISE EXCEPTION 'This seller isn''t open to swaps.'; END IF;
  IF v_l.user_id = me THEN RAISE EXCEPTION 'You can''t swap with yourself.'; END IF;
  IF private.users_are_blocked(me, v_l.user_id) THEN RAISE EXCEPTION 'You can''t propose a swap to this member.'; END IF;
  IF char_length(v_title) < 2 THEN RAISE EXCEPTION 'Say which car you''re offering.'; END IF;
  IF abs(COALESCE(cash,0)) > 1000000 THEN RAISE EXCEPTION 'That cash amount is too large.'; END IF;
  IF offered_listing IS NOT NULL THEN
    SELECT photos->>0 INTO v_photo FROM public.listings WHERE id = offered_listing AND user_id = me AND type = 'car';
    IF NOT FOUND THEN RAISE EXCEPTION 'You can only offer your own car.'; END IF;
  END IF;
  IF offered_car IS NOT NULL THEN
    SELECT COALESCE(v_photo, photo_url) INTO v_photo FROM public.garage_cars WHERE id = offered_car AND user_id = me;
    IF NOT FOUND THEN RAISE EXCEPTION 'You can only offer your own car.'; END IF;
  END IF;
  IF (SELECT count(*) FROM public.swap_deals WHERE proposer_id = me AND created_at > now() - interval '1 day') >= 10 THEN
    RAISE EXCEPTION 'You''ve proposed a lot of swaps today. Try again tomorrow.'; END IF;
  UPDATE public.swap_deals SET status = 'withdrawn', updated_at = now()
   WHERE listing_id = target_listing AND proposer_id = me AND status IN ('pending','countered');
  INSERT INTO public.swap_deals(listing_id, owner_id, proposer_id, offered_listing_id, offered_garage_car_id, offered_title, offered_details, offered_photo, cash_amount, note)
  VALUES (target_listing, v_l.user_id, me, offered_listing, offered_car, left(v_title,120), left(btrim(COALESCE(offered_details,'')),1000), v_photo, COALESCE(cash,0), left(btrim(COALESCE(swap_note,'')),500))
  RETURNING id INTO v_id;
  INSERT INTO public.notifications(user_id, actor_id, kind, message, action_url)
  VALUES (v_l.user_id, me, 'swap', left('wants to swap their ' || v_title || ' for your ' || v_l.title, 500), '/deals/' || v_id::text);
  RETURN v_id;
END $$;

CREATE OR REPLACE FUNCTION public.respond_swap(target_deal uuid, swap_action text, new_cash integer DEFAULT NULL, new_meet date DEFAULT NULL)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
DECLARE me uuid := (SELECT auth.uid()); d public.swap_deals; v_other uuid; v_text text; v_status text;
BEGIN
  SELECT * INTO d FROM public.swap_deals WHERE id = target_deal FOR UPDATE;
  IF NOT FOUND OR me IS NULL OR me NOT IN (d.owner_id, d.proposer_id) THEN RAISE EXCEPTION 'Swap not found.'; END IF;
  v_other := CASE WHEN me = d.owner_id THEN d.proposer_id ELSE d.owner_id END;
  v_status := d.status;
  IF swap_action = 'accept' THEN
    IF NOT ((d.status = 'pending' AND me = d.owner_id) OR (d.status = 'countered' AND me = d.proposer_id)) THEN RAISE EXCEPTION 'It''s not your turn to answer.'; END IF;
    v_status := 'accepted'; v_text := 'accepted the swap. Next: agree the terms.';
  ELSIF swap_action = 'decline' THEN
    IF NOT ((d.status = 'pending' AND me = d.owner_id) OR (d.status = 'countered' AND me = d.proposer_id)) THEN RAISE EXCEPTION 'It''s not your turn to answer.'; END IF;
    v_status := 'declined'; v_text := 'declined the swap.';
  ELSIF swap_action = 'counter' THEN
    IF NOT ((d.status = 'pending' AND me = d.owner_id) OR (d.status = 'countered' AND me = d.proposer_id)) THEN RAISE EXCEPTION 'It''s not your turn to answer.'; END IF;
    IF new_cash IS NULL OR abs(new_cash) > 1000000 THEN RAISE EXCEPTION 'Enter a cash amount.'; END IF;
    IF new_cash = d.cash_amount THEN RAISE EXCEPTION 'Change the cash amount to counter.'; END IF;
    UPDATE public.swap_deals SET cash_amount = new_cash WHERE id = d.id;
    v_status := CASE WHEN me = d.owner_id THEN 'countered' ELSE 'pending' END;
    v_text := 'came back with new cash terms on your swap.';
  ELSIF swap_action = 'withdraw' THEN
    IF d.status NOT IN ('pending','countered') THEN RAISE EXCEPTION 'This swap can''t be withdrawn now.'; END IF;
    v_status := 'withdrawn'; v_text := 'withdrew the swap.';
  ELSIF swap_action = 'cancel' THEN
    IF d.status NOT IN ('accepted','agreed') THEN RAISE EXCEPTION 'This swap can''t be cancelled now.'; END IF;
    v_status := 'cancelled'; v_text := 'called off the swap.';
  ELSIF swap_action = 'meet' THEN
    IF d.status <> 'accepted' THEN RAISE EXCEPTION 'Set the handover date before agreeing.'; END IF;
    IF new_meet IS NULL OR new_meet < current_date THEN RAISE EXCEPTION 'Pick a date from today.'; END IF;
    UPDATE public.swap_deals SET meet_date = new_meet, owner_agreed_at = NULL, proposer_agreed_at = NULL WHERE id = d.id;
    v_text := 'set a handover date for your swap.';
  ELSIF swap_action = 'agree' THEN
    IF d.status <> 'accepted' THEN RAISE EXCEPTION 'There are no terms to agree yet.'; END IF;
    IF me = d.owner_id THEN UPDATE public.swap_deals SET owner_agreed_at = now() WHERE id = d.id;
    ELSE UPDATE public.swap_deals SET proposer_agreed_at = now() WHERE id = d.id; END IF;
    SELECT * INTO d FROM public.swap_deals WHERE id = d.id;
    IF d.owner_agreed_at IS NOT NULL AND d.proposer_agreed_at IS NOT NULL THEN v_status := 'agreed'; v_text := 'agreed the swap terms. You''re both agreed.';
    ELSE v_text := 'agreed the swap terms. Your turn.'; END IF;
  ELSIF swap_action = 'done' THEN
    IF d.status <> 'agreed' THEN RAISE EXCEPTION 'Agree the terms first.'; END IF;
    IF me = d.owner_id THEN UPDATE public.swap_deals SET owner_done_at = now() WHERE id = d.id;
    ELSE UPDATE public.swap_deals SET proposer_done_at = now() WHERE id = d.id; END IF;
    SELECT * INTO d FROM public.swap_deals WHERE id = d.id;
    IF d.owner_done_at IS NOT NULL AND d.proposer_done_at IS NOT NULL THEN
      v_status := 'completed'; v_text := 'confirmed the swap is done. Rate how it went.';
      UPDATE public.listings SET status = 'sold' WHERE id = d.listing_id AND status = 'active';
    ELSE v_text := 'marked the swap as done. Please confirm.'; END IF;
  ELSE RAISE EXCEPTION 'Unknown action.'; END IF;
  UPDATE public.swap_deals SET status = v_status, updated_at = now() WHERE id = d.id;
  INSERT INTO public.notifications(user_id, actor_id, kind, message, action_url)
  VALUES (v_other, me, 'swap_update', v_text, '/deals/' || d.id::text);
  RETURN v_status;
END $$;

CREATE OR REPLACE FUNCTION public.rate_swap(target_deal uuid, stars integer, review text DEFAULT '')
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
DECLARE me uuid := (SELECT auth.uid()); d public.swap_deals;
BEGIN
  SELECT * INTO d FROM public.swap_deals WHERE id = target_deal;
  IF NOT FOUND OR me IS NULL OR me NOT IN (d.owner_id, d.proposer_id) THEN RAISE EXCEPTION 'Swap not found.'; END IF;
  IF d.status <> 'completed' THEN RAISE EXCEPTION 'You can rate once the swap is done.'; END IF;
  IF stars IS NULL OR stars < 1 OR stars > 5 THEN RAISE EXCEPTION 'Pick 1 to 5 stars.'; END IF;
  INSERT INTO public.swap_ratings(deal_id, rater_id, rated_id, rating, body)
  VALUES (d.id, me, CASE WHEN me = d.owner_id THEN d.proposer_id ELSE d.owner_id END, stars, left(btrim(COALESCE(review,'')),1000))
  ON CONFLICT (deal_id, rater_id) DO UPDATE SET rating = EXCLUDED.rating, body = EXCLUDED.body;
END $$;

REVOKE EXECUTE ON FUNCTION public.propose_swap(uuid,text,text,integer,text,uuid,uuid), public.respond_swap(uuid,text,integer,date), public.rate_swap(uuid,integer,text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.propose_swap(uuid,text,text,integer,text,uuid,uuid), public.respond_swap(uuid,text,integer,date), public.rate_swap(uuid,integer,text) TO authenticated, service_role;