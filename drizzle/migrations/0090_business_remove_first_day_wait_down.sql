-- Rollback for 0090_business_remove_first_day_wait.sql.
--
-- Restores private.guard_business_insert() exactly as 0081_business_trust_safety.sql defined it,
-- bringing back the "New accounts can add a business after their first day" check.
-- Touches no tables, columns, rows, policies, grants or triggers. Businesses created while the
-- wait was off are kept as they are.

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
  IF NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.user_id = me AND p.created_at <= now() - interval '1 day') THEN
    RAISE EXCEPTION 'New accounts can add a business after their first day';
  END IF;
  IF (SELECT count(*) FROM public.businesses b
        WHERE b.owner_user_id = NEW.owner_user_id AND b.approval_status <> 'rejected') >= 3 THEN
    RAISE EXCEPTION 'You can have up to 3 businesses';
  END IF;
  RETURN NEW;
END; $$;
