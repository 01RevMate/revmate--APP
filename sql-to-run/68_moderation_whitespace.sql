-- 0114: Protect Posts whitespace fix (additive, re-runnable).
--
-- Bug: private.enforce_safe_post() normalised text with
--   regexp_replace(body, '\\s+', ' ', 'g')
-- With standard_conforming_strings on (the Postgres default), '\\s+' is the
-- regex "a backslash followed by s's", not "whitespace". So a blocked phrase
-- typed with a double space, tab or new line ("free  money", "free\nmoney")
-- slipped past, and so did a repeat post with extra spaces.
--
-- Fix: one shared helper that lower-cases, removes zero-width characters,
-- turns every run of whitespace (including non-breaking and other Unicode
-- spaces) into a single space, and trims. The phrase/word terms are
-- normalised the same way. Nothing else about the trigger changes: same
-- account check, same 30-minute duplicate rule, same 5-posts-in-2-minutes
-- limit, same messages. Existing posts are not touched; the trigger still
-- only runs when a post is created or its text is edited.
--
-- Rollback: drizzle/migrations/0114_moderation_whitespace_down.sql

CREATE OR REPLACE FUNCTION private.normalize_post_text(input text)
RETURNS text
LANGUAGE sql
IMMUTABLE
PARALLEL SAFE
SET search_path = ''
AS $fn$
  SELECT btrim(
    regexp_replace(
      regexp_replace(
        lower(coalesce(input, '')),
        E'[\\u200B-\\u200D\\u2060\\uFEFF\\u00AD]', '', 'g'
      ),
      E'[\\s\\u00A0\\u1680\\u2000-\\u200A\\u2028\\u2029\\u202F\\u205F\\u3000]+', ' ', 'g'
    )
  );
$fn$;
REVOKE ALL ON FUNCTION private.normalize_post_text(text) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION private.enforce_safe_post()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  normalized text := private.normalize_post_text(NEW.body);
  matched_term text;
BEGIN
  IF NOT private.is_active_account(NEW.user_id) THEN
    RAISE EXCEPTION 'This account cannot publish posts';
  END IF;

  SELECT term INTO matched_term
  FROM public.protected_post_terms
  WHERE active AND (
    (match_type = 'phrase'
      AND private.normalize_post_text(term) <> ''
      AND strpos(normalized, private.normalize_post_text(term)) > 0)
    OR (match_type = 'word' AND private.normalize_post_text(term) = ANY(
      regexp_split_to_array(normalized, '[^a-z0-9]+')
    ))
  )
  LIMIT 1;
  IF matched_term IS NOT NULL THEN
    RAISE EXCEPTION 'Protect Posts blocked this post. Remove the spam phrase and try again.';
  END IF;

  IF TG_OP = 'INSERT' AND NEW.repost_of_id IS NULL AND normalized <> '' AND EXISTS (
    SELECT 1 FROM public.posts
    WHERE user_id = NEW.user_id
      AND private.normalize_post_text(body) = normalized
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
