-- Rollback for 0096: removes the two admin functions. Touches no data.
BEGIN;
DROP FUNCTION IF EXISTS public.admin_delete_account(uuid);
DROP FUNCTION IF EXISTS public.admin_push_status();
COMMIT;
