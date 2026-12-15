-- Remove the "first day" wait before a new account can add a business.
--
-- Replaces private.guard_business_insert() (last defined in 0081_business_trust_safety.sql)
-- with the same body minus the profile-age check. Everything else is identical:
-- confirmed email is still required, the 3-business cap stays, ordinary members' rows are
-- still forced to a private 'draft' on the 'listing' tier, and the signed-out/admin branch
-- is untouched. No tables, columns, rows, policies, grants or triggers change.
--
-- Rollback: 0090_business_remove_first_day_wait_down.sql (restores the 0081 body).

CREATE OR REPLACE FUNCTION private.guard_business_insert() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  me uuid := (SELECT auth.uid());
BEGIN
  IF me IS NULL OR private.is_revmate_admin(me) THEN
    IF NEW.approval_status = 'draft' AND NEW.status = 'active' THEN
      NEW.approval_status := 'approved';
      NEW.approved_at := now();
      NEW.approved_by := me;
    END IF;
    RETURN NEW;
  END IF;
  NEW.approval_status := 'draft';
  NEW.tier := 'listing';
  NEW.suspended_at := NULL; NEW.suspended_reason := NULL;
  NEW.review_reason := NULL; NEW.submitted_at := NULL;
  NEW.approved_at := NULL; NEW.approved_by := NULL;
  NEW.legacy_approved := false; NEW.legacy_approved_at := NULL;
  NEW.appeal_message := NULL; NEW.appeal_used := false;
  IF NOT EXISTS (SELECT 1 FROM auth.users u WHERE u.id = me AND u.email_confirmed_at IS NOT NULL) THEN
    RAISE EXCEPTION 'Confirm your email address before adding a business';
  END IF;
  IF (SELECT count(*) FROM public.businesses b
        WHERE b.owner_user_id = NEW.owner_user_id AND b.approval_status <> 'rejected') >= 3 THEN
    RAISE EXCEPTION 'You can have up to 3 businesses';
  END IF;
  RETURN NEW;
END; $$;