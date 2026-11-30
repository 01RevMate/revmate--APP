CREATE OR REPLACE FUNCTION public.propose_swap_with_photo(target_listing uuid, offered_title text, offered_details text, cash integer, swap_note text, offered_photo_url text DEFAULT NULL, offered_listing uuid DEFAULT NULL, offered_car uuid DEFAULT NULL)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
DECLARE me uuid := (SELECT auth.uid()); new_id uuid; photo_path text;
BEGIN
  IF me IS NULL THEN RAISE EXCEPTION 'Sign in to send a swap invitation.'; END IF;
  IF char_length(btrim(COALESCE(offered_details, ''))) < 10 OR char_length(offered_details) > 1000 THEN RAISE EXCEPTION 'Add your car details before sending the invitation.'; END IF;
  IF offered_photo_url IS NOT NULL THEN
    IF char_length(offered_photo_url) > 2000 OR offered_photo_url NOT LIKE 'https://%/storage/v1/object/public/user-media/' || me::text || '/%' THEN
      RAISE EXCEPTION 'Choose a photo you uploaded for this invitation.';
    END IF;
    photo_path := split_part(offered_photo_url, '/storage/v1/object/public/user-media/', 2);
    IF NOT EXISTS (SELECT 1 FROM storage.objects WHERE bucket_id = 'user-media' AND name = photo_path) THEN
      RAISE EXCEPTION 'That photo is no longer available. Upload it again.';
    END IF;
  END IF;
  new_id := public.propose_swap(target_listing, offered_title, offered_details, cash, swap_note, offered_listing, offered_car);
  IF offered_photo_url IS NOT NULL THEN
    UPDATE public.swap_deals SET offered_photo = offered_photo_url WHERE id = new_id AND proposer_id = me AND status = 'pending';
  END IF;
  RETURN new_id;
END $$;
REVOKE EXECUTE ON FUNCTION public.propose_swap_with_photo(uuid,text,text,integer,text,text,uuid,uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.propose_swap_with_photo(uuid,text,text,integer,text,text,uuid,uuid) TO authenticated, service_role;
COMMENT ON FUNCTION public.propose_swap_with_photo(uuid,text,text,integer,text,text,uuid,uuid) IS 'Creates a private swap invitation using the existing guarded proposal flow, with an optional member-owned uploaded photo. Does not change existing deals.';