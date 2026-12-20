-- Rollback for 0104_suggested_swaps.sql. Removes Suggested Swaps and the
-- confirmed preferences owners saved for it. Adverts are untouched.
DROP FUNCTION IF EXISTS public.admin_swap_suggestion_stats(integer);
DROP FUNCTION IF EXISTS public.note_swap_suggestion(text);
DROP FUNCTION IF EXISTS public.suggest_swaps(uuid);
DROP FUNCTION IF EXISTS public.get_my_swap_prefs(uuid);
DROP FUNCTION IF EXISTS public.save_my_swap_prefs(uuid, jsonb);
DROP FUNCTION IF EXISTS private.swap_fit(text, text, text, text, text, integer, integer, public.listing_swap_prefs);
DROP FUNCTION IF EXISTS private.swap_label(jsonb);
DROP FUNCTION IF EXISTS private.swap_gearbox(text);
DROP FUNCTION IF EXISTS private.swap_fuel(text);
DROP FUNCTION IF EXISTS private.swap_make_key(text);
DROP FUNCTION IF EXISTS private.swap_words(text);
DROP TABLE IF EXISTS public.swap_suggestion_events;
DROP TABLE IF EXISTS public.listing_swap_prefs;
