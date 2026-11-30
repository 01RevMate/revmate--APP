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
    SELECT to_jsonb(photos)->>0 INTO v_photo FROM public.listings WHERE id = offered_listing AND user_id = me AND type = 'car';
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
REVOKE EXECUTE ON FUNCTION public.propose_swap(uuid,text,text,integer,text,uuid,uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.propose_swap(uuid,text,text,integer,text,uuid,uuid) TO authenticated, service_role;