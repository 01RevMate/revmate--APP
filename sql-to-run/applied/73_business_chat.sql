-- Private customer/business conversations. Separate from member DMs.
-- No existing table, conversation or member data is changed.
-- Requires existing private.is_active_account, private.age_at_least and private.users_are_blocked (verified on current live schema).
CREATE TABLE IF NOT EXISTS private.business_chat_threads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  customer_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  blocked_customer boolean NOT NULL DEFAULT false,
  blocked_owner boolean NOT NULL DEFAULT false,
  UNIQUE (business_id, customer_id, owner_id),
  CHECK (customer_id <> owner_id)
);
CREATE TABLE IF NOT EXISTS private.business_chat_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  thread_id uuid NOT NULL REFERENCES private.business_chat_threads(id) ON DELETE CASCADE,
  sender_side text NOT NULL CHECK (sender_side IN ('customer','business')),
  body text NOT NULL CHECK (char_length(btrim(body)) BETWEEN 1 AND 5000),
  request_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  read_at timestamptz,
  UNIQUE (thread_id, sender_side, request_id)
);
CREATE INDEX IF NOT EXISTS business_chat_customer_idx ON private.business_chat_threads(customer_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS business_chat_owner_idx ON private.business_chat_threads(owner_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS business_chat_message_idx ON private.business_chat_messages(thread_id, created_at DESC, id DESC);
ALTER TABLE private.business_chat_threads ENABLE ROW LEVEL SECURITY;
ALTER TABLE private.business_chat_messages ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON private.business_chat_threads, private.business_chat_messages FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION private.business_chat_account_ok(p_uid uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT p_uid IS NOT NULL AND private.is_active_account(p_uid) AND private.age_at_least(p_uid,16)
$$;
REVOKE ALL ON FUNCTION private.business_chat_account_ok(uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION private.business_chat_can_read(p_thread uuid,p_uid uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT private.business_chat_account_ok(p_uid) AND EXISTS (
    SELECT 1 FROM private.business_chat_threads t JOIN public.businesses b ON b.id=t.business_id
    WHERE t.id=p_thread AND (t.customer_id=p_uid OR (t.owner_id=p_uid AND b.owner_user_id=p_uid))
  )
$$;
REVOKE ALL ON FUNCTION private.business_chat_can_read(uuid,uuid) FROM PUBLIC,anon,authenticated;

CREATE OR REPLACE FUNCTION private.business_chat_can_send(p_thread uuid, p_uid uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (
    SELECT 1 FROM private.business_chat_threads t JOIN public.businesses b ON b.id=t.business_id
    WHERE t.id=p_thread AND p_uid IN (t.customer_id,t.owner_id)
      AND b.owner_user_id=t.owner_id AND b.status='active' AND b.approval_status='approved'
      AND b.suspended_at IS NULL
      AND private.business_chat_account_ok(t.customer_id)
      AND private.business_chat_account_ok(t.owner_id)
      AND NOT private.users_are_blocked(t.customer_id,t.owner_id)
      AND NOT t.blocked_customer AND NOT t.blocked_owner
  )
$$;
REVOKE ALL ON FUNCTION private.business_chat_can_send(uuid,uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.business_chat_ready() RETURNS boolean
LANGUAGE sql STABLE SET search_path = '' AS $$ SELECT true $$;
REVOKE ALL ON FUNCTION public.business_chat_ready() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.business_chat_ready() TO anon,authenticated;

CREATE OR REPLACE FUNCTION public.start_business_chat(p_business uuid) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE me uuid:=auth.uid(); owner uuid; existing uuid;
BEGIN
  IF NOT private.business_chat_account_ok(me) THEN RAISE EXCEPTION 'Messaging is unavailable'; END IF;
  SELECT b.owner_user_id INTO owner FROM public.businesses b
    WHERE b.id=p_business AND b.status='active' AND b.approval_status='approved' AND b.suspended_at IS NULL
    FOR SHARE;
  IF owner IS NULL OR owner=me OR NOT private.business_chat_account_ok(owner)
     OR private.users_are_blocked(me,owner) THEN RAISE EXCEPTION 'Messaging is unavailable'; END IF;
  SELECT t.id INTO existing FROM private.business_chat_threads t
    WHERE t.business_id=p_business AND t.customer_id=me AND t.owner_id=owner;
  IF existing IS NOT NULL THEN RETURN existing; END IF;
  IF (SELECT count(*) FROM private.business_chat_threads t WHERE t.customer_id=me AND t.created_at > now()-interval '1 hour')>=15
    THEN RAISE EXCEPTION 'Too many new chats. Try again later.'; END IF;
  INSERT INTO private.business_chat_threads(business_id,customer_id,owner_id)
  VALUES(p_business,me,owner)
  ON CONFLICT (business_id,customer_id,owner_id) DO NOTHING RETURNING id INTO existing;
  IF existing IS NULL THEN
    SELECT t.id INTO existing FROM private.business_chat_threads t
    WHERE t.business_id=p_business AND t.customer_id=me AND t.owner_id=owner;
  END IF;
  RETURN existing;
END
$$;
REVOKE ALL ON FUNCTION public.start_business_chat(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.start_business_chat(uuid) TO authenticated;

-- Customer never receives owner_id/owner profile. New business owner cannot
-- see the previous owner's correspondence; the former owner loses access.
-- The customer retains their own historical messages.
CREATE OR REPLACE FUNCTION public.business_chat_inbox(p_thread uuid DEFAULT NULL)
RETURNS TABLE(thread_id uuid,business_id uuid,business_name text,business_logo text,business_phone text,business_email text,
  viewer_side text,customer_name text,customer_avatar text,can_send boolean,blocked_by_me boolean,
  last_body text,last_side text,last_at timestamptz,unread_count bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT t.id,b.id,b.name,b.logo_url,
    CASE WHEN b.status='active' AND b.approval_status='approved' AND b.suspended_at IS NULL THEN b.phone END,
    CASE WHEN b.status='active' AND b.approval_status='approved' AND b.suspended_at IS NULL THEN b.email END,
    CASE WHEN t.owner_id=auth.uid() THEN 'business' ELSE 'customer' END,
    CASE WHEN t.owner_id=auth.uid() THEN c.username END,
    CASE WHEN t.owner_id=auth.uid() THEN c.avatar_url END,
    private.business_chat_can_send(t.id,auth.uid()),
    CASE WHEN t.owner_id=auth.uid() THEN t.blocked_owner ELSE t.blocked_customer END,
    last.body,last.sender_side,coalesce(last.created_at,t.created_at),
    (SELECT count(*) FROM private.business_chat_messages m WHERE m.thread_id=t.id AND m.read_at IS NULL
       AND m.sender_side<>CASE WHEN t.owner_id=auth.uid() THEN 'business' ELSE 'customer' END)
  FROM private.business_chat_threads t JOIN public.businesses b ON b.id=t.business_id
  LEFT JOIN public.profiles c ON c.user_id=t.customer_id
  LEFT JOIN LATERAL (SELECT m.body,m.sender_side,m.created_at FROM private.business_chat_messages m
     WHERE m.thread_id=t.id ORDER BY m.created_at DESC,m.id DESC LIMIT 1) last ON true
  WHERE private.business_chat_can_read(t.id,auth.uid())
    AND (p_thread IS NULL OR t.id=p_thread)
    AND (p_thread IS NOT NULL OR last.created_at IS NOT NULL OR t.customer_id=auth.uid())
  ORDER BY t.updated_at DESC,t.id DESC LIMIT 100
$$;
REVOKE ALL ON FUNCTION public.business_chat_inbox(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.business_chat_inbox(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.business_chat_messages(
  p_thread uuid,p_before timestamptz DEFAULT NULL,p_before_id uuid DEFAULT NULL,p_limit integer DEFAULT 60
) RETURNS TABLE(id uuid,body text,sent_as text,mine boolean,created_at timestamptz,read_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT m.id,m.body,m.sender_side,
    m.sender_side=CASE WHEN t.owner_id=auth.uid() THEN 'business' ELSE 'customer' END,m.created_at,m.read_at
  FROM private.business_chat_messages m JOIN private.business_chat_threads t ON t.id=m.thread_id
  WHERE t.id=p_thread AND private.business_chat_can_read(t.id,auth.uid())
    AND (p_before IS NULL OR (p_before_id IS NOT NULL AND (m.created_at,m.id)<(p_before,p_before_id)))
  ORDER BY m.created_at DESC,m.id DESC LIMIT least(greatest(coalesce(p_limit,60),1),100)
$$;
REVOKE ALL ON FUNCTION public.business_chat_messages(uuid,timestamptz,uuid,integer) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.business_chat_messages(uuid,timestamptz,uuid,integer) TO authenticated;

CREATE OR REPLACE FUNCTION public.send_business_chat_message(p_thread uuid,p_body text,p_request uuid) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE me uuid:=auth.uid(); t private.business_chat_threads%ROWTYPE; sender text; found_id uuid; old_body text;
BEGIN
  SELECT * INTO t FROM private.business_chat_threads WHERE id=p_thread AND me IN(customer_id,owner_id) FOR UPDATE;
  IF NOT FOUND OR NOT private.business_chat_can_send(p_thread,me) THEN RAISE EXCEPTION 'Messaging is unavailable'; END IF;
  IF p_request IS NULL OR p_body IS NULL OR char_length(btrim(p_body)) NOT BETWEEN 1 AND 5000 THEN
    RAISE EXCEPTION 'Write a message up to 5000 characters'; END IF;
  sender:=CASE WHEN t.owner_id=me THEN 'business' ELSE 'customer' END;
  SELECT m.id,m.body INTO found_id,old_body FROM private.business_chat_messages m
    WHERE m.thread_id=p_thread AND m.sender_side=sender AND m.request_id=p_request;
  IF found_id IS NOT NULL THEN
    IF old_body<>btrim(p_body) THEN RAISE EXCEPTION 'Message request already used'; END IF;
    RETURN found_id;
  END IF;
  IF (SELECT count(*) FROM private.business_chat_messages m WHERE m.thread_id=p_thread AND m.sender_side=sender AND m.created_at>now()-interval '1 minute')>=30
    THEN RAISE EXCEPTION 'Too many messages. Try again in a moment.'; END IF;
  INSERT INTO private.business_chat_messages(thread_id,sender_side,body,request_id)
    VALUES(p_thread,sender,btrim(p_body),p_request) RETURNING id INTO found_id;
  UPDATE private.business_chat_threads SET updated_at=now() WHERE id=p_thread;
  RETURN found_id;
END
$$;
REVOKE ALL ON FUNCTION public.send_business_chat_message(uuid,text,uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.send_business_chat_message(uuid,text,uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.mark_business_chat_read(p_thread uuid,p_seen uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE me uuid:=auth.uid(); t private.business_chat_threads%ROWTYPE; seen_at timestamptz;
BEGIN
  SELECT * INTO t FROM private.business_chat_threads WHERE id=p_thread AND me IN(customer_id,owner_id);
  IF NOT FOUND OR NOT private.business_chat_can_read(p_thread,me) THEN RAISE EXCEPTION 'Messaging is unavailable'; END IF;
  SELECT m.created_at INTO seen_at FROM private.business_chat_messages m WHERE m.thread_id=p_thread AND m.id=p_seen;
  IF seen_at IS NULL THEN RETURN; END IF;
  UPDATE private.business_chat_messages SET read_at=now()
    WHERE thread_id=p_thread AND read_at IS NULL AND (created_at,id)<=(seen_at,p_seen)
      AND sender_side<>CASE WHEN t.owner_id=me THEN 'business' ELSE 'customer' END;
END
$$;
REVOKE ALL ON FUNCTION public.mark_business_chat_read(uuid,uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.mark_business_chat_read(uuid,uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.business_chat_unread_count() RETURNS bigint
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT count(*) FROM private.business_chat_messages m JOIN private.business_chat_threads t ON t.id=m.thread_id
  WHERE private.business_chat_can_read(t.id,auth.uid()) AND m.read_at IS NULL
    AND m.sender_side<>CASE WHEN t.owner_id=auth.uid() THEN 'business' ELSE 'customer' END
$$;
REVOKE ALL ON FUNCTION public.business_chat_unread_count() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.business_chat_unread_count() TO authenticated;

CREATE OR REPLACE FUNCTION public.set_business_chat_blocked(p_thread uuid,p_blocked boolean) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE me uuid:=auth.uid(); t private.business_chat_threads%ROWTYPE;
BEGIN
  SELECT * INTO t FROM private.business_chat_threads WHERE id=p_thread AND me IN(customer_id,owner_id) FOR UPDATE;
  IF NOT FOUND OR NOT private.business_chat_can_read(p_thread,me) OR p_blocked IS NULL THEN RAISE EXCEPTION 'Messaging is unavailable'; END IF;
  IF t.owner_id=me THEN UPDATE private.business_chat_threads SET blocked_owner=p_blocked WHERE id=p_thread;
  ELSE UPDATE private.business_chat_threads SET blocked_customer=p_blocked WHERE id=p_thread; END IF;
END
$$;
REVOKE ALL ON FUNCTION public.set_business_chat_blocked(uuid,boolean) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.set_business_chat_blocked(uuid,boolean) TO authenticated;
