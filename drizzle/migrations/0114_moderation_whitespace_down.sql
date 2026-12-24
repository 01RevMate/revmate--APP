-- Rollback for 0114: puts private.enforce_safe_post() back exactly as 0031
-- defined it, then removes the helper. Safe to run more than once.

CREATE OR REPLACE FUNCTION private.enforce_safe_post()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  normalized text := lower(regexp_replace(NEW.body, '\\s+', ' ', 'g'));
  matched_term text;
BEGIN
  IF NOT private.is_active_account(NEW.user_id) THEN
    RAISE EXCEPTION 'This account cannot publish posts';
  END IF;

  SELECT term INTO matched_term
  FROM public.protected_post_terms
  WHERE active AND (
    (match_type = 'phrase' AND strpos(normalized, lower(btrim(term))) > 0)
    OR (match_type = 'word' AND lower(btrim(term)) = ANY(
      regexp_split_to_array(normalized, '[^a-z0-9]+')
    ))
  )
  LIMIT 1;
  IF matched_term IS NOT NULL THEN
    RAISE EXCEPTION 'Protect Posts blocked this post. Remove the spam phrase and try again.';
  END IF;

  IF TG_OP = 'INSERT' AND NEW.repost_of_id IS NULL AND btrim(NEW.body) <> '' AND EXISTS (
    SELECT 1 FROM public.posts
    WHERE user_id = NEW.user_id
      AND lower(regexp_replace(body, '\\s+', ' ', 'g')) = normalized
      AND created_at > now() - interval '30 minutes'
  ) THEN
    RAISE EXCEPTION 'This looks like a duplicate post';
  END IF;

  IF TG_OP = 'INSERT' AND (
    SELECT count(*) FROM public.posts
    WHERE user_id = NEW.user_id AND created_at > now() - interval '2 minutes'
  ) >= 5 THEN
    RAISE EXCEPTION 'Too many posts in a short time. Please wait before posting again.';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION private.enforce_safe_post() FROM PUBLIC, anon, authenticated;

DROP FUNCTION IF EXISTS private.normalize_post_text(text);
