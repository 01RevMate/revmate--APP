-- Disable the feature without deleting private conversations or messages.
CREATE OR REPLACE FUNCTION public.business_chat_ready() RETURNS boolean
LANGUAGE sql STABLE SET search_path = '' AS $$ SELECT false $$;
REVOKE EXECUTE ON FUNCTION public.start_business_chat(uuid) FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.business_chat_inbox(uuid) FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.business_chat_messages(uuid,timestamptz,uuid,integer) FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.send_business_chat_message(uuid,text,uuid) FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.mark_business_chat_read(uuid,uuid) FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.business_chat_unread_count() FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.set_business_chat_blocked(uuid,boolean) FROM authenticated;
