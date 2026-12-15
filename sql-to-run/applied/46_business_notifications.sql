-- Business notifications: owners hear about decisions on their business and new
-- reviews; admins hear when something needs checking.
--
-- * Three new notification kinds: business_update (owner: decisions, suspensions,
--   appeals, edits, upgrades), business_review (owner: a new review) and
--   business_admin (admins: something waiting in Admin -> Businesses).
-- * Sent from AFTER triggers, so the existing approval/report functions and their
--   checks are untouched. Each trigger is wrapped so a notification can never make
--   the underlying action fail.
-- * Owner messages never name the admin who decided. Admin alerts never include
--   reporter names or report text, only what kind of item is waiting.
-- * Admin alerts are de-duplicated: an admin who already has the same unread alert
--   from the last 6 hours doesn't get another.
-- * No tables, policies or grants change. Rollback: 0093_business_notifications_down.sql.

BEGIN;

ALTER TABLE public.notifications DROP CONSTRAINT IF EXISTS notifications_kind_check;
ALTER TABLE public.notifications ADD CONSTRAINT notifications_kind_check CHECK (kind = ANY (ARRAY['comment','like','join_request','membership','friend_request','friend_accepted','car_like','answer','post_review','app_update','message','car_follow','profile_follow','mention','comment_reply','comment_like','meet_rsvp','meet_reminder','repost','spotted','car_of_week','weekly_recap','rank_up','challenge','price_drop','mot_reminder','tax_reminder','issue_resolved','resolve_prompt','search_alert','offer','offer_update','review_request','order_update','auction_bid','auction_outbid','auction_won','auction_ended','badge','charge_request','charge_update','swap','swap_update','business_update','business_review','business_admin']::text[]));

-- Tell the owner of a business. Actor is whoever caused it (or the owner), but the
-- app shows only the message for these kinds, so admins stay anonymous.
CREATE OR REPLACE FUNCTION private.notify_business_owner(p_business uuid, p_kind text, p_message text, p_url text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_owner uuid;
BEGIN
  SELECT owner_user_id INTO v_owner FROM public.businesses WHERE id = p_business;
  IF v_owner IS NULL THEN RETURN; END IF;
  INSERT INTO public.notifications(user_id, actor_id, kind, message, action_url)
  VALUES (v_owner, coalesce((SELECT auth.uid()), v_owner), p_kind, left(p_message, 500), p_url);
END $$;

-- Tell every active admin, skipping anyone who already has this unread alert.
CREATE OR REPLACE FUNCTION private.notify_business_admins(p_message text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  INSERT INTO public.notifications(user_id, actor_id, kind, message, action_url)
  SELECT p.user_id, p.user_id, 'business_admin', left(p_message, 500), '/admin?section=businesses'
  FROM public.profiles p
  WHERE p.role = 'admin' AND p.account_status = 'active'
    AND p.user_id IS DISTINCT FROM (SELECT auth.uid())
    AND NOT EXISTS (
      SELECT 1 FROM public.notifications n
      WHERE n.user_id = p.user_id AND n.kind = 'business_admin' AND n.read_at IS NULL
        AND n.message = left(p_message, 500) AND n.created_at > now() - interval '6 hours'
    );
END $$;

CREATE OR REPLACE FUNCTION private.business_name(p_business uuid)
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT coalesce(nullif(btrim(name), ''), 'your business') FROM public.businesses WHERE id = p_business
$$;

-- Status and suspension changes on the business itself.
CREATE OR REPLACE FUNCTION private.notify_business_change()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_name text := coalesce(nullif(btrim(NEW.name), ''), 'your business');
  v_reason text := nullif(btrim(coalesce(NEW.review_reason, '')), '');
BEGIN
  BEGIN
    IF NEW.approval_status IS DISTINCT FROM OLD.approval_status THEN
      IF NEW.approval_status = 'approved' THEN
        PERFORM private.notify_business_owner(NEW.id, 'business_update',
          v_name || ' is approved and live on RevMate.', '/businesses/' || NEW.id::text);
      ELSIF NEW.approval_status = 'needs_changes' THEN
        PERFORM private.notify_business_owner(NEW.id, 'business_update',
          v_name || ' needs a few changes before it goes live' || coalesce(': ' || v_reason, '.'), '/businesses/manage');
      ELSIF NEW.approval_status = 'rejected' THEN
        PERFORM private.notify_business_owner(NEW.id, 'business_update',
          v_name || ' wasn''t approved' || coalesce(': ' || v_reason, '.') || ' You can appeal once from Manage business.', '/businesses/manage');
      ELSIF NEW.approval_status = 'pending' THEN
        PERFORM private.notify_business_admins('A business is waiting to be checked: ' || v_name);
      ELSIF NEW.approval_status = 'appealed' THEN
        PERFORM private.notify_business_admins('A business owner appealed a decision: ' || v_name);
      END IF;
    END IF;

    IF OLD.suspended_at IS NULL AND NEW.suspended_at IS NOT NULL THEN
      PERFORM private.notify_business_owner(NEW.id, 'business_update',
        v_name || ' is hidden while we look into it. Open Manage business for details or to appeal.', '/businesses/manage');
    ELSIF OLD.suspended_at IS NOT NULL AND NEW.suspended_at IS NULL THEN
      PERFORM private.notify_business_owner(NEW.id, 'business_update',
        v_name || ' is visible on RevMate again.', '/businesses/' || NEW.id::text);
    END IF;
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'business notification skipped: %', SQLERRM;
  END;
  RETURN NULL;
END $$;

DROP TRIGGER IF EXISTS notify_business_change ON public.businesses;
CREATE TRIGGER notify_business_change AFTER UPDATE OF approval_status, suspended_at ON public.businesses
  FOR EACH ROW EXECUTE FUNCTION private.notify_business_change();

-- Edits sent for checking, and the decision on them.
CREATE OR REPLACE FUNCTION private.notify_business_revision()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_name text := private.business_name(NEW.business_id);
  v_reason text := nullif(btrim(coalesce(NEW.reason, '')), '');
BEGIN
  BEGIN
    IF TG_OP = 'INSERT' AND NEW.status = 'pending' THEN
      PERFORM private.notify_business_admins('Changes to a business are waiting to be checked: ' || v_name);
    ELSIF TG_OP = 'UPDATE' AND OLD.status = 'pending' AND NEW.status IN ('approved', 'rejected') THEN
      PERFORM private.notify_business_owner(NEW.business_id, 'business_update',
        CASE WHEN NEW.status = 'approved'
          THEN 'Your changes to ' || v_name || ' are approved and live.'
          ELSE 'Your changes to ' || v_name || ' weren''t approved' || coalesce(': ' || v_reason, '.') END,
        '/businesses/manage');
    END IF;
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'business notification skipped: %', SQLERRM;
  END;
  RETURN NULL;
END $$;

DROP TRIGGER IF EXISTS notify_business_revision ON public.business_revisions;
CREATE TRIGGER notify_business_revision AFTER INSERT OR UPDATE OF status ON public.business_revisions
  FOR EACH ROW EXECUTE FUNCTION private.notify_business_revision();

-- Upgrade requests and their decision.
CREATE OR REPLACE FUNCTION private.notify_business_tier()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_name text := private.business_name(NEW.business_id);
  v_reason text := nullif(btrim(coalesce(NEW.reason, '')), '');
BEGIN
  BEGIN
    IF TG_OP = 'INSERT' AND NEW.status = 'pending' THEN
      PERFORM private.notify_business_admins('A business asked to upgrade: ' || v_name);
    ELSIF TG_OP = 'UPDATE' AND OLD.status = 'pending' AND NEW.status IN ('approved', 'rejected') THEN
      PERFORM private.notify_business_owner(NEW.business_id, 'business_update',
        CASE WHEN NEW.status = 'approved'
          THEN v_name || ' is upgraded to a full business page.'
          ELSE 'The upgrade for ' || v_name || ' wasn''t approved' || coalesce(': ' || v_reason, '.') END,
        '/businesses/manage');
    END IF;
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'business notification skipped: %', SQLERRM;
  END;
  RETURN NULL;
END $$;

DROP TRIGGER IF EXISTS notify_business_tier ON public.business_tier_requests;
CREATE TRIGGER notify_business_tier AFTER INSERT OR UPDATE OF status ON public.business_tier_requests
  FOR EACH ROW EXECUTE FUNCTION private.notify_business_tier();

-- Appeals against a report, flag, review decision or suspension.
CREATE OR REPLACE FUNCTION private.notify_business_appeal()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_name text := private.business_name(NEW.business_id);
  v_note text := nullif(btrim(coalesce(NEW.decision_note, '')), '');
BEGIN
  BEGIN
    IF TG_OP = 'INSERT' THEN
      PERFORM private.notify_business_admins('An appeal is waiting to be checked: ' || v_name);
    ELSIF TG_OP = 'UPDATE' AND OLD.status = 'open' AND NEW.status IN ('upheld', 'dismissed') THEN
      PERFORM private.notify_business_owner(NEW.business_id, 'business_update',
        CASE WHEN NEW.status = 'upheld'
          THEN 'Your appeal for ' || v_name || ' was accepted' || coalesce(': ' || v_note, '.')
          ELSE 'Your appeal for ' || v_name || ' wasn''t accepted' || coalesce(': ' || v_note, '.') END,
        '/businesses/manage');
    END IF;
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'business notification skipped: %', SQLERRM;
  END;
  RETURN NULL;
END $$;

DROP TRIGGER IF EXISTS notify_business_appeal ON public.business_appeals;
CREATE TRIGGER notify_business_appeal AFTER INSERT OR UPDATE OF status ON public.business_appeals
  FOR EACH ROW EXECUTE FUNCTION private.notify_business_appeal();

-- A new review: the owner hears about it (not for their own review).
CREATE OR REPLACE FUNCTION private.notify_business_review()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_owner uuid;
  v_name text;
BEGIN
  BEGIN
    SELECT owner_user_id, coalesce(nullif(btrim(name), ''), 'your business') INTO v_owner, v_name
    FROM public.businesses WHERE id = NEW.business_id;
    IF v_owner IS NOT NULL AND v_owner <> NEW.user_id THEN
      INSERT INTO public.notifications(user_id, actor_id, kind, message, action_url)
      VALUES (v_owner, NEW.user_id, 'business_review',
        left('left a ' || NEW.rating::text || '-star review on ' || v_name, 500),
        '/businesses/' || NEW.business_id::text);
    END IF;
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'business notification skipped: %', SQLERRM;
  END;
  RETURN NULL;
END $$;

DROP TRIGGER IF EXISTS notify_business_review ON public.business_reviews;
CREATE TRIGGER notify_business_review AFTER INSERT ON public.business_reviews
  FOR EACH ROW EXECUTE FUNCTION private.notify_business_review();

-- Reports of businesses, reviews and photos, and automatic review flags: admins only.
CREATE OR REPLACE FUNCTION private.notify_business_report()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_business uuid;
  v_what text;
BEGIN
  BEGIN
    IF TG_TABLE_NAME = 'business_reports' THEN
      v_business := NEW.business_id; v_what := 'A business was reported: ';
    ELSIF TG_TABLE_NAME = 'review_reports' THEN
      SELECT business_id INTO v_business FROM public.business_reviews WHERE id = NEW.review_id;
      v_what := 'A review was reported on ';
    ELSIF TG_TABLE_NAME = 'business_photo_reports' THEN
      SELECT business_id INTO v_business FROM public.business_photos WHERE id = NEW.photo_id;
      v_what := 'A photo was reported on ';
    ELSIF TG_TABLE_NAME = 'business_flags' THEN
      v_business := NEW.business_id; v_what := 'Reviews were flagged for a check on ';
    END IF;
    IF v_business IS NOT NULL THEN
      PERFORM private.notify_business_admins(v_what || private.business_name(v_business));
    END IF;
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'business notification skipped: %', SQLERRM;
  END;
  RETURN NULL;
END $$;

DROP TRIGGER IF EXISTS notify_business_report ON public.business_reports;
CREATE TRIGGER notify_business_report AFTER INSERT ON public.business_reports
  FOR EACH ROW EXECUTE FUNCTION private.notify_business_report();
DROP TRIGGER IF EXISTS notify_business_report ON public.review_reports;
CREATE TRIGGER notify_business_report AFTER INSERT ON public.review_reports
  FOR EACH ROW EXECUTE FUNCTION private.notify_business_report();
DROP TRIGGER IF EXISTS notify_business_report ON public.business_photo_reports;
CREATE TRIGGER notify_business_report AFTER INSERT ON public.business_photo_reports
  FOR EACH ROW EXECUTE FUNCTION private.notify_business_report();
DROP TRIGGER IF EXISTS notify_business_report ON public.business_flags;
CREATE TRIGGER notify_business_report AFTER INSERT ON public.business_flags
  FOR EACH ROW EXECUTE FUNCTION private.notify_business_report();

REVOKE ALL ON FUNCTION private.notify_business_owner(uuid, text, text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION private.notify_business_admins(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION private.business_name(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION private.notify_business_change() FROM PUBLIC;
REVOKE ALL ON FUNCTION private.notify_business_revision() FROM PUBLIC;
REVOKE ALL ON FUNCTION private.notify_business_tier() FROM PUBLIC;
REVOKE ALL ON FUNCTION private.notify_business_appeal() FROM PUBLIC;
REVOKE ALL ON FUNCTION private.notify_business_review() FROM PUBLIC;
REVOKE ALL ON FUNCTION private.notify_business_report() FROM PUBLIC;

-- Lets the app know the new notification kinds exist.
CREATE OR REPLACE FUNCTION public.business_notifications_ready()
RETURNS boolean LANGUAGE sql STABLE SET search_path = '' AS $$ SELECT true $$;
GRANT EXECUTE ON FUNCTION public.business_notifications_ready() TO anon, authenticated;

COMMIT;
