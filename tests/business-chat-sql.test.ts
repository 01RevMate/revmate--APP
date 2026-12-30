import { test, expect } from "bun:test";
import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";
const id = (n: number) => "00000000-0000-4000-8000-" + String(n).padStart(12, "0");
test("business chat: private identity, membership, age, blocks, receipts, ownership and safe rollback", async () => {
  const db = new PGlite();
  const owner = id(1),
    customer = id(2),
    stranger = id(3),
    minor = id(4),
    newOwner = id(5),
    business = id(10);
  try {
    await db.exec(`
 CREATE ROLE anon; CREATE ROLE authenticated; CREATE SCHEMA private; CREATE SCHEMA auth;
 CREATE TABLE auth.users(id uuid PRIMARY KEY);
 CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
 GRANT USAGE ON SCHEMA auth,public TO anon,authenticated;
 CREATE TABLE public.profiles(user_id uuid PRIMARY KEY,username text,avatar_url text,account_status text DEFAULT 'active',age int DEFAULT 30);
 CREATE TABLE public.businesses(id uuid PRIMARY KEY,owner_user_id uuid,name text,logo_url text,phone text,email text,status text DEFAULT 'active',approval_status text DEFAULT 'approved',suspended_at timestamptz);
 CREATE TABLE public.user_blocks(blocker_id uuid,blocked_id uuid);
 CREATE FUNCTION private.is_active_account(uid uuid) RETURNS boolean LANGUAGE sql STABLE AS $$ SELECT EXISTS(SELECT 1 FROM public.profiles p WHERE p.user_id=uid AND p.account_status='active') $$;
 CREATE FUNCTION private.age_at_least(uid uuid,y int) RETURNS boolean LANGUAGE sql STABLE AS $$ SELECT coalesce((SELECT p.age>=y FROM public.profiles p WHERE p.user_id=uid),true) $$;
 CREATE FUNCTION private.users_are_blocked(a uuid,b uuid) RETURNS boolean LANGUAGE sql STABLE AS $$ SELECT EXISTS(SELECT 1 FROM public.user_blocks WHERE (blocker_id=a AND blocked_id=b) OR (blocker_id=b AND blocked_id=a)) $$;
 `);
    for (const [uid, name, age] of [
      [owner, "privateowner", 30],
      [customer, "customer", 30],
      [stranger, "stranger", 30],
      [minor, "minor", 15],
      [newOwner, "newowner", 30],
    ] as const) {
      await db.query("INSERT INTO auth.users VALUES($1)", [uid]);
      await db.query("INSERT INTO public.profiles(user_id,username,age) VALUES($1,$2,$3)", [
        uid,
        name,
        age,
      ]);
    }
    await db.query(
      "INSERT INTO public.businesses(id,owner_user_id,name,logo_url,phone,email) VALUES($1,$2,'Fixture Garage','https://example.test/logo.png','012345','shop@example.test')",
      [business, owner],
    );
    await db.exec(await readFile("drizzle/migrations/0119_business_chat.sql", "utf8"));
    const as = async (uid: string) => {
      await db.exec("RESET ROLE; SET ROLE authenticated");
      await db.query("SELECT set_config('request.jwt.claim.sub',$1,false)", [uid]);
    };
    const start = async () =>
      (await db.query<{ id: string }>("SELECT public.start_business_chat($1) AS id", [business]))
        .rows[0]!.id;
    const send = async (thread: string, body: string, request: string) =>
      (
        await db.query<{ id: string }>("SELECT public.send_business_chat_message($1,$2,$3) AS id", [
          thread,
          body,
          request,
        ])
      ).rows[0]!.id;
    await as(customer);
    const thread = await start();
    expect(await start()).toBe(thread);
    await expect(db.query("SELECT * FROM private.business_chat_threads")).rejects.toThrow();
    const msg = await send(thread, "Hello business", id(20));
    expect(await send(thread, "Hello business", id(20))).toBe(msg);
    await expect(send(thread, "Changed text", id(20))).rejects.toThrow();
    await expect(send(thread, "", id(21))).rejects.toThrow();
    const customerInbox = (await db.query("SELECT * FROM public.business_chat_inbox($1)", [thread]))
      .rows[0]!;
    expect(customerInbox).toMatchObject({
      business_name: "Fixture Garage",
      business_logo: "https://example.test/logo.png",
      business_phone: "012345",
      business_email: "shop@example.test",
      viewer_side: "customer",
      customer_name: null,
    });
    expect(JSON.stringify(customerInbox)).not.toContain(owner);
    expect(JSON.stringify(customerInbox)).not.toContain("privateowner");
    await as(owner);
    expect(
      (await db.query("SELECT * FROM public.business_chat_inbox($1)", [thread])).rows[0],
    ).toMatchObject({ viewer_side: "business", customer_name: "customer", unread_count: 1 });
    await db.query("SELECT public.mark_business_chat_read($1,$2)", [thread, msg]);
    expect(
      Number(
        (await db.query<{ n: bigint }>("SELECT public.business_chat_unread_count() AS n")).rows[0]
          ?.n,
      ),
    ).toBe(0);
    const reply = await send(thread, "We can help", id(22));
    await as(customer);
    const messages = (await db.query("SELECT * FROM public.business_chat_messages($1)", [thread]))
      .rows;
    expect(messages[0]).toMatchObject({ id: reply, sent_as: "business", mine: false });
    expect(messages[1]).toMatchObject({ id: msg, sent_as: "customer", mine: true });
    expect(
      Number(
        (await db.query<{ n: bigint }>("SELECT public.business_chat_unread_count() AS n")).rows[0]
          ?.n,
      ),
    ).toBe(1);
    const older = (
      await db.query("SELECT * FROM public.business_chat_messages($1,$2,$3,1)", [
        thread,
        messages[0]!.created_at,
        reply,
      ])
    ).rows;
    expect(older[0]).toMatchObject({ id: msg });
    await db.query("SELECT public.set_business_chat_blocked($1,true)", [thread]);
    await as(owner);
    await expect(send(thread, "Blocked", id(23))).rejects.toThrow();
    await db.query("SELECT public.set_business_chat_blocked($1,false)", [thread]);
    await expect(send(thread, "Still blocked", id(24))).rejects.toThrow();
    await as(customer);
    await db.query("SELECT public.set_business_chat_blocked($1,false)", [thread]);
    await as(stranger);
    expect(
      (await db.query("SELECT * FROM public.business_chat_inbox($1)", [thread])).rows,
    ).toHaveLength(0);
    expect(
      (await db.query("SELECT * FROM public.business_chat_messages($1)", [thread])).rows,
    ).toHaveLength(0);
    await expect(send(thread, "Impersonation", id(25))).rejects.toThrow();
    await expect(
      db.query("SELECT public.set_business_chat_blocked($1,true)", [thread]),
    ).rejects.toThrow();
    await as(minor);
    await expect(start()).rejects.toThrow();
    await db.exec("RESET ROLE; SET ROLE anon");
    await expect(db.query("SELECT public.start_business_chat($1)", [business])).rejects.toThrow();
    await db.exec("RESET ROLE");
    await db.query("INSERT INTO public.user_blocks VALUES($1,$2)", [owner, customer]);
    await as(customer);
    await expect(send(thread, "Blocked globally", id(26))).rejects.toThrow();
    await db.exec("RESET ROLE; DELETE FROM public.user_blocks");
    await db.query("UPDATE businesses SET status='suspended' WHERE id=$1", [business]);
    await as(customer);
    await expect(send(thread, "Suspended", id(27))).rejects.toThrow();
    await db.exec("RESET ROLE");
    await db.query("UPDATE businesses SET status='active',owner_user_id=$1 WHERE id=$2", [
      newOwner,
      business,
    ]);
    await as(newOwner);
    expect(
      (await db.query("SELECT * FROM public.business_chat_messages($1)", [thread])).rows,
    ).toHaveLength(0);
    await as(owner);
    await expect(send(thread, "Previous owner", id(28))).rejects.toThrow();
    expect(
      (await db.query("SELECT * FROM public.business_chat_messages($1)", [thread])).rows,
    ).toHaveLength(0);
    expect(
      (await db.query("SELECT * FROM public.business_chat_inbox($1)", [thread])).rows,
    ).toHaveLength(0);
    expect(
      Number(
        (await db.query<{ n: bigint }>("SELECT public.business_chat_unread_count() AS n")).rows[0]
          ?.n,
      ),
    ).toBe(0);
    await expect(
      db.query("SELECT public.mark_business_chat_read($1,$2)", [thread, msg]),
    ).rejects.toThrow();
    await expect(
      db.query("SELECT public.set_business_chat_blocked($1,true)", [thread]),
    ).rejects.toThrow();
    await as(customer);
    expect(
      (await db.query("SELECT * FROM public.business_chat_messages($1)", [thread])).rows,
    ).toHaveLength(2);
    await expect(send(thread, "Old chat", id(29))).rejects.toThrow();
    expect(await start()).not.toBe(thread);
    await db.exec("RESET ROLE");
    await db.exec(await readFile("drizzle/migrations/0119_business_chat_down.sql", "utf8"));
    expect((await db.query("SELECT * FROM private.business_chat_messages")).rows).toHaveLength(2);
    await as(customer);
    await expect(db.query("SELECT * FROM public.business_chat_inbox()")).rejects.toThrow();
  } finally {
    await db.close();
  }
}, 30000);
