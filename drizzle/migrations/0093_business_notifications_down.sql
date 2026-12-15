-- Rollback for 0093_business_notifications.sql. Removes the triggers and helper
-- functions. Notifications already sent are kept, so the kind check still allows
-- the three business kinds; nothing else is changed.
BEGIN;
DROP TRIGGER IF EXISTS notify_business_change ON public.businesses;
DROP TRIGGER IF EXISTS notify_business_revision ON public.business_revisions;
DROP TRIGGER IF EXISTS notify_business_tier ON public.business_tier_requests;
DROP TRIGGER IF EXISTS notify_business_appeal ON public.business_appeals;
DROP TRIGGER IF EXISTS notify_business_review ON public.business_reviews;
DROP TRIGGER IF EXISTS notify_business_report ON public.business_reports;
DROP TRIGGER IF EXISTS notify_business_report ON public.review_reports;
DROP TRIGGER IF EXISTS notify_business_report ON public.business_photo_reports;
DROP TRIGGER IF EXISTS notify_business_report ON public.business_flags;
DROP FUNCTION IF EXISTS private.notify_business_change();
DROP FUNCTION IF EXISTS private.notify_business_revision();
DROP FUNCTION IF EXISTS private.notify_business_tier();
DROP FUNCTION IF EXISTS private.notify_business_appeal();
DROP FUNCTION IF EXISTS private.notify_business_review();
DROP FUNCTION IF EXISTS private.notify_business_report();
DROP FUNCTION IF EXISTS private.notify_business_owner(uuid, text, text, text);
DROP FUNCTION IF EXISTS private.notify_business_admins(text);
DROP FUNCTION IF EXISTS private.business_name(uuid);
DROP FUNCTION IF EXISTS public.business_notifications_ready();
COMMIT;
