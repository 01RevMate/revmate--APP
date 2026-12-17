-- Admin tools: permanently delete a removed or banned account, and see who
-- has phone notifications switched on. Adds two functions only: no tables,
-- rows, policies or grants on existing tables change.
--
-- * admin_delete_account(member) reuses private.delete_account(), the same
--   full erasure a member gets from Settings → Delete my account. Only an
--   active admin can call it, never on themselves or another admin, and only
--   once the account is already removed or banned (so a live account can't
--   be wiped by a mis-tap). If anything blocks the delete, nothing changes.
-- * admin_push_status() lists, for each member with notifications on, how
--   many devices and when the latest was added. Admins only. It shows no
--   device details or keys.
-- Rollback: 0096_admin_delete_and_push_status_down.sql

BEGIN;

CREATE OR REPLACE FUNCTION public.admin_delete_account(p_member uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  actor uuid := (SELECT auth.uid());
  target_status text;
  target_role text;
BEGIN
  IF actor IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.profiles WHERE user_id = actor AND role = 'admin' AND account_status = 'active'
  ) THEN
    RAISE EXCEPTION 'Only admins can delete accounts';
  END IF;
  IF p_member IS NULL OR p_member = actor THEN
    RAISE EXCEPTION 'Use Settings to delete your own account';
  END IF;
  SELECT account_status, role INTO target_status, target_role
  FROM public.profiles WHERE user_id = p_member;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Account not found';
  END IF;
  IF target_role = 'admin' THEN
    RAISE EXCEPTION 'Remove their admin access first';
  END IF;
  IF target_status = 'active' THEN
    RAISE EXCEPTION 'Remove or ban the account before deleting it';
  END IF;
  PERFORM private.delete_account(p_member);
END; $$;
REVOKE ALL ON FUNCTION public.admin_delete_account(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_delete_account(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_push_status()
RETURNS TABLE (member_id uuid, devices integer, last_added timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE user_id = (SELECT auth.uid()) AND role = 'admin' AND account_status = 'active'
  ) THEN
    RAISE EXCEPTION 'Only admins can see notification settings';
  END IF;
  RETURN QUERY
    SELECT s.user_id, count(*)::integer, max(s.created_at)
    FROM public.push_subscriptions s
    GROUP BY s.user_id;
END; $$;
REVOKE ALL ON FUNCTION public.admin_push_status() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_push_status() TO authenticated;

COMMIT;
