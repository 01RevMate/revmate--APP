import { PGlite } from "@electric-sql/pglite";
import { describe, expect, test } from "bun:test";
import { readFileSync } from "fs";

// Disposable in-memory Postgres with made-up members. The visibility helpers
// are small stand-ins with the same rules as the live ones (0014/0027/0033).
const m = (f: string) => readFileSync(`${import.meta.dir}/../drizzle/migrations/${f}`, "utf8");
const UP = m("0117_content_reports.sql");
const DOWN = m("0117_content_reports_down.sql");
const U = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const [ME, BOB, CAROL, ADMIN, SUSP] = [U(1), U(2), U(3), U(4), U(5)];
const POST = U(100),
  GROUP_POST = U(101);
const COMMENT = U(200),
  GROUP_COMMENT = U(201),
  MY_COMMENT = U(202);
const STORY = U(300),
  OLD_STORY = U(301);
// Extra cases for the exact-visibility review.
const FRIENDS_POST = U(102),
  HIDDEN_POST = U(103),
  SUSP_POST_COMMENT_POST = U(104);
const FRIENDS_COMMENT = U(203),
  HIDDEN_POST_COMMENT = U(204),
  SUSP_COMMENT = U(205);
const YESTERDAY_STORY = U(302),
  SUSP_STORY = U(303),
  CAROL_STORY = U(304);

async function freshDb() {
  const db = new PGlite();
  await db.exec(`
    CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
    CREATE SCHEMA private; CREATE SCHEMA auth;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE
      AS $$ SELECT nullif(current_setting('request.uid', true), '')::uuid $$;
    CREATE TYPE public.post_report_reason AS ENUM ('spam','scam','sexual_spam','harassment','hate','dangerous','off_topic','other');
    CREATE TYPE public.post_report_status AS ENUM ('open','dismissed','actioned');
    -- Matches the live columns 0117 touches (checked read-only 2026-12-24):
    -- no display_name and no role column; account_status is an enum.
    CREATE TYPE public.account_status AS ENUM ('active','suspended','banned');
    CREATE TABLE public.profiles (user_id uuid NOT NULL UNIQUE, username text NOT NULL,
      account_status public.account_status NOT NULL DEFAULT 'active');
    -- Admins come from the live private.is_revmate_admin helper; stubbed with its own list.
    CREATE TABLE private.test_admins (user_id uuid PRIMARY KEY);
    CREATE TABLE public.user_blocks (blocker_id uuid, blocked_id uuid);
    CREATE TABLE public.group_members (group_id uuid, user_id uuid);
    CREATE TABLE public.posts (id uuid PRIMARY KEY, user_id uuid NOT NULL, group_id uuid,
      audience text NOT NULL DEFAULT 'public', moderation_status text NOT NULL DEFAULT 'published');
    CREATE TABLE public.profile_follows (follower_id uuid, following_id uuid);
    CREATE TABLE public.post_comments (id uuid PRIMARY KEY, post_id uuid, user_id uuid, body text);
    CREATE TABLE public.stories (id uuid PRIMARY KEY, user_id uuid, caption text, media_url text,
      media_type text DEFAULT 'image', expires_at timestamptz NOT NULL);
    CREATE TABLE public.messages (id serial, sender_id uuid, body text);
    CREATE FUNCTION private.is_revmate_admin(u uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER AS
      $$ SELECT EXISTS (SELECT 1 FROM private.test_admins a JOIN public.profiles p USING (user_id) WHERE a.user_id = u AND p.account_status = 'active') $$;
    CREATE FUNCTION private.is_active_account(u uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER AS
      $$ SELECT EXISTS (SELECT 1 FROM public.profiles WHERE user_id = u AND account_status = 'active') $$;
    CREATE FUNCTION private.users_are_blocked(a uuid, b uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER AS
      $$ SELECT EXISTS (SELECT 1 FROM public.user_blocks WHERE (blocker_id = a AND blocked_id = b) OR (blocker_id = b AND blocked_id = a)) $$;
    CREATE FUNCTION private.viewer_blocked_profile(viewer uuid, profile uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER AS
      $$ SELECT EXISTS (SELECT 1 FROM public.user_blocks WHERE blocker_id = viewer AND blocked_id = profile) $$;
    -- Same shape as the live 0027 can_view_post (admin/group-rank branches trimmed).
    CREATE FUNCTION private.can_view_post(pid uuid, viewer uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER AS
      $$ SELECT EXISTS (SELECT 1 FROM public.posts p WHERE p.id = pid
         AND private.is_active_account(p.user_id)
         AND (viewer IS NULL OR (private.is_active_account(viewer) AND NOT private.users_are_blocked(p.user_id, viewer)))
         AND (p.group_id IS NULL OR EXISTS (SELECT 1 FROM public.group_members g WHERE g.group_id = p.group_id AND g.user_id = viewer))
         AND (p.moderation_status = 'published' OR p.user_id = viewer)
         AND (p.group_id IS NOT NULL OR p.audience = 'public'
           OR (p.audience = 'friends' AND viewer IS NOT NULL AND (p.user_id = viewer
             OR EXISTS (SELECT 1 FROM public.profile_follows f WHERE f.follower_id = viewer AND f.following_id = p.user_id))))) $$;
  `);
  await db.query(
    `INSERT INTO public.profiles (user_id, username, account_status) VALUES
    ($1,'me','active'), ($2,'bob','active'), ($3,'carol','active'),
    ($4,'admin','active'), ($5,'susp','suspended')`,
    [ME, BOB, CAROL, ADMIN, SUSP],
  );
  await db.query("INSERT INTO private.test_admins VALUES ($1)", [ADMIN]);
  await db.query(`INSERT INTO public.posts VALUES ($1, $3, NULL), ($2, $3, $4)`, [
    POST,
    GROUP_POST,
    CAROL,
    U(900),
  ]);
  await db.query(
    `INSERT INTO public.post_comments VALUES ($1, $4, $5, 'rude comment'), ($2, $6, $5, 'group comment'), ($3, $4, $7, 'mine')`,
    [COMMENT, GROUP_COMMENT, MY_COMMENT, POST, BOB, GROUP_POST, ME],
  );
  await db.query(
    `INSERT INTO public.stories VALUES ($1, $3, 'story caption', 'https://x/s.jpg', 'image', now() + interval '1 hour'),
    ($2, $3, 'old', 'https://x/o.jpg', 'image', now() - interval '3 days')`,
    [STORY, OLD_STORY, BOB],
  );
  // Friends-only post ME can see (ME follows Carol), a hidden post, a post with a suspended commenter.
  await db.query(
    `INSERT INTO public.posts (id, user_id, group_id, audience, moderation_status) VALUES
     ($1, $4, NULL, 'friends', 'published'), ($2, $4, NULL, 'public', 'hidden'), ($3, $4, NULL, 'public', 'published')`,
    [FRIENDS_POST, HIDDEN_POST, SUSP_POST_COMMENT_POST, CAROL],
  );
  await db.query("INSERT INTO public.profile_follows VALUES ($1, $2)", [ME, CAROL]);
  await db.query(
    `INSERT INTO public.post_comments VALUES ($1, $4, $7, 'friends-only comment'),
     ($2, $5, $7, 'comment on hidden post'), ($3, $6, $8, 'suspended commenter')`,
    [
      FRIENDS_COMMENT,
      HIDDEN_POST_COMMENT,
      SUSP_COMMENT,
      FRIENDS_POST,
      HIDDEN_POST,
      SUSP_POST_COMMENT_POST,
      BOB,
      SUSP,
    ],
  );
  await db.query(
    `INSERT INTO public.stories VALUES ($1, $4, 'ended an hour ago', 'https://x/y.jpg', 'image', now() - interval '1 hour'),
     ($2, $5, 'suspended author', 'https://x/z.jpg', 'image', now() + interval '1 hour'),
     ($3, $6, 'carol live', 'https://x/c.jpg', 'image', now() + interval '1 hour')`,
    [YESTERDAY_STORY, SUSP_STORY, CAROL_STORY, BOB, SUSP, CAROL],
  );
  await db.query("INSERT INTO public.messages (sender_id, body) VALUES ($1, 'private chat text')", [
    BOB,
  ]);
  await db.exec(UP);
  const as = (u: string | null) =>
    db.query("SELECT set_config('request.uid', $1, false)", [u ?? ""]);
  const report = async (type: string, id: string, reason = "harassment", details = "") => {
    try {
      return (
        await db.query<{ r: string }>("SELECT public.report_content($1, $2, $3, $4) AS r", [
          type,
          id,
          reason,
          details,
        ])
      ).rows[0]!.r;
    } catch (e) {
      return `error: ${(e as Error).message}`;
    }
  };
  const q = async <T>(sql: string, args: unknown[] = []) => (await db.query<T>(sql, args)).rows;
  /** Read the table the way a signed-in member would (RLS on). */
  const asMember = async <T>(u: string, sql: string) => {
    await db.exec(`SET ROLE authenticated`);
    await as(u);
    try {
      return await q<T>(sql);
    } finally {
      await db.exec("RESET ROLE");
    }
  };
  await db.exec("GRANT USAGE ON SCHEMA private TO authenticated");
  return { db, as, report, q, asMember };
}

describe("reporting profiles, comments and stories (0117)", () => {
  test("a member can report a profile, a visible comment and a live story", async () => {
    const t = await freshDb();
    await t.as(ME);
    expect(await t.report("profile", BOB, "scam", "  asked for money  ")).toBe("reported");
    expect(await t.report("comment", COMMENT)).toBe("reported");
    expect(await t.report("story", STORY, "sexual_spam")).toBe("reported");
    const rows = await t.q<{
      target_type: string;
      reported_user_id: string;
      details: string;
      status: string;
    }>(
      "SELECT target_type, reported_user_id, details, status FROM public.content_reports ORDER BY target_type",
    );
    expect(rows.map((r) => [r.target_type, r.reported_user_id === BOB, r.status])).toEqual([
      ["comment", true, "open"],
      ["profile", true, "open"],
      ["story", true, "open"],
    ]);
    expect(rows.find((r) => r.target_type === "profile")!.details).toBe("asked for money");
  });

  test("who is reported is worked out by the server", async () => {
    const t = await freshDb();
    await t.as(ME);
    await t.report("comment", COMMENT);
    // The function takes no "reported person" argument at all, and members can't insert directly.
    expect(
      (
        await t.q<{ ok: boolean }>(
          "SELECT has_table_privilege('authenticated', 'public.content_reports', 'INSERT') AS ok",
        )
      )[0]!.ok,
    ).toBe(false);
    expect(
      (
        await t.q<{ ok: boolean }>(
          "SELECT has_table_privilege('authenticated', 'public.content_reports', 'UPDATE') AS ok",
        )
      )[0]!.ok,
    ).toBe(false);
    expect(
      (await t.q<{ r: string }>("SELECT reported_user_id AS r FROM public.content_reports"))[0]!.r,
    ).toBe(BOB);
  });

  const refused: [string, () => Promise<void>, string, string, string][] = [
    ["signed out", async () => {}, "profile", BOB, "Sign in to report"],
    ["suspended reporter", async () => {}, "profile", BOB, "Sign in to report"],
    ["own profile", async () => {}, "profile", ME, "You can't report yourself"],
    ["own comment", async () => {}, "comment", MY_COMMENT, "You can't report yourself"],
    ["comment in a group they're not in", async () => {}, "comment", GROUP_COMMENT, "Not found"],
    ["story that ended days ago", async () => {}, "story", OLD_STORY, "Not found"],
    // Exact live visibility (review fixes):
    [
      "story that ended an hour ago (live RLS hides it)",
      async () => {},
      "story",
      YESTERDAY_STORY,
      "Not found",
    ],
    ["live story by a suspended member", async () => {}, "story", SUSP_STORY, "Not found"],
    [
      "comment on a friends-only post they can see",
      async () => {},
      "comment",
      FRIENDS_COMMENT,
      "Not found",
    ],
    [
      "comment on a hidden (moderated) post",
      async () => {},
      "comment",
      HIDDEN_POST_COMMENT,
      "Not found",
    ],
    ["comment by a suspended member", async () => {}, "comment", SUSP_COMMENT, "Not found"],
    ["suspended profile", async () => {}, "profile", SUSP, "Not found"],
    ["made-up id", async () => {}, "comment", U(999), "Not found"],
    ["unsupported type (messages)", async () => {}, "message", U(1), "can't be reported here"],
  ];
  for (const [name, , type, id, msg] of refused) {
    test(`refused: ${name}`, async () => {
      const t = await freshDb();
      await t.as(name === "signed out" ? null : name === "suspended reporter" ? SUSP : ME);
      expect(await t.report(type, id)).toContain(msg);
      expect((await t.q("SELECT 1 FROM public.content_reports")).length).toBe(0);
    });
  }

  test("bad reason is refused", async () => {
    const t = await freshDb();
    await t.as(ME);
    expect(await t.report("profile", BOB, "because")).toContain("Pick a reason");
  });

  test("blocks: if they blocked you it reads as not found; if you blocked them you can still report", async () => {
    const t = await freshDb();
    await t.db.query("INSERT INTO public.user_blocks VALUES ($1, $2)", [BOB, ME]);
    await t.as(ME);
    expect(await t.report("profile", BOB)).toBe("error: Not found");
    expect(await t.report("story", STORY)).toBe("error: Not found");
    await t.db.exec("DELETE FROM public.user_blocks");
    await t.db.query("INSERT INTO public.user_blocks VALUES ($1, $2)", [ME, BOB]);
    expect(await t.report("profile", BOB)).toBe("reported");
  });

  test("blocks both ways hide comments and stories; your own block still lets you report the profile", async () => {
    const t = await freshDb();
    // I blocked Carol: her live story and her profile under RLS.
    await t.db.query("INSERT INTO public.user_blocks VALUES ($1, $2)", [ME, CAROL]);
    await t.as(ME);
    expect(await t.report("story", CAROL_STORY)).toBe("error: Not found");
    expect(await t.report("profile", CAROL)).toBe("reported");
    // Bob (commenter) blocked me: his comment on Carol's public post is hidden too.
    await t.db.exec("DELETE FROM public.user_blocks");
    await t.db.query("INSERT INTO public.user_blocks VALUES ($1, $2)", [BOB, ME]);
    expect(await t.report("comment", COMMENT)).toBe("error: Not found");
  });

  test("a suspended profile I had blocked is still visible to me under RLS, so it can be reported", async () => {
    const t = await freshDb();
    await t.db.query("INSERT INTO public.user_blocks VALUES ($1, $2)", [ME, SUSP]);
    await t.as(ME);
    expect(await t.report("profile", SUSP)).toBe("reported");
  });

  test("duplicates are quiet and don't count; 10 new reports a day then refused", async () => {
    const t = await freshDb();
    await t.as(ME);
    expect(await t.report("profile", BOB)).toBe("reported");
    expect(await t.report("profile", BOB)).toBe("already");
    for (let n = 0; n < 9; n++) {
      await t.db.query("INSERT INTO public.profiles (user_id, username) VALUES ($1, $2)", [
        U(500 + n),
        `x${n}`,
      ]);
      expect(await t.report("profile", U(500 + n))).toBe("reported");
    }
    expect(await t.report("profile", CAROL)).toContain("a lot of reports today");
    // Next day it works again.
    await t.db.exec("UPDATE public.content_reports SET created_at = now() - interval '25 hours'");
    expect(await t.report("profile", CAROL)).toBe("reported");
  });

  test("visibility: reporters see only their own; reported people see nothing; admins see all", async () => {
    const t = await freshDb();
    await t.as(ME);
    await t.report("profile", BOB);
    await t.as(CAROL);
    await t.report("comment", COMMENT);
    expect((await t.asMember(ME, "SELECT target_type FROM public.content_reports")).length).toBe(1);
    expect((await t.asMember(BOB, "SELECT 1 FROM public.content_reports")).length).toBe(0);
    expect((await t.asMember(ADMIN, "SELECT 1 FROM public.content_reports")).length).toBe(2);
  });

  test("admin queue: live public item only, no private messages; only admins", async () => {
    const t = await freshDb();
    await t.as(ME);
    await t.report("comment", COMMENT, "harassment", "keeps doing this");
    await t.report("story", STORY);
    await t.report("profile", BOB);
    await t.as(BOB);
    expect(t.q("SELECT public.admin_content_reports('open')")).rejects.toThrow("Admins only");
    await t.as(ADMIN);
    const list = (
      await t.q<{
        j: { target_type: string; item: { text: string } | null; open_on_person: number }[];
      }>("SELECT public.admin_content_reports('open') AS j")
    )[0]!.j;
    expect(list.length).toBe(3);
    expect(list.find((r) => r.target_type === "comment")!.item!.text).toBe("rude comment");
    expect(list[0]!.open_on_person).toBe(3);
    expect(JSON.stringify(list)).not.toContain("private chat text");
    // Deleted comment: the report stays, the item is gone.
    await t.db.query("DELETE FROM public.post_comments WHERE id = $1", [COMMENT]);
    const after = (
      await t.q<{ j: { target_type: string; item: unknown }[] }>(
        "SELECT public.admin_content_reports('all') AS j",
      )
    )[0]!.j;
    expect(after.find((r) => r.target_type === "comment")!.item).toBeNull();
  });

  test("admin preview follows the item: public → hidden, group, private, account, back", async () => {
    const t = await freshDb();
    await t.as(ME);
    expect(await t.report("comment", COMMENT, "harassment", "keeps doing this")).toBe("reported");
    await t.as(ADMIN);
    type Row = {
      id: string;
      reason: string;
      details: string;
      status: string;
      reported_username: string;
      item: Record<string, unknown> | null;
    };
    const row = async () =>
      (await t.q<{ j: Row[] }>("SELECT public.admin_content_reports('all') AS j"))[0]!.j[0]!;
    const set = (sql: string, args: unknown[] = []) => t.db.query(sql, args);
    const seen: Record<string, unknown>[] = [];
    const step = async () => {
      const r = await row();
      // Whatever happens to the item, the report itself stays actionable.
      expect(r.reason).toBe("harassment");
      expect(r.details).toBe("keeps doing this");
      expect(r.reported_username).toBe("bob");
      seen.push(r.item!);
      return r;
    };
    expect((await step()).item).toEqual({ text: "rude comment", post_id: POST });
    await set("UPDATE public.posts SET moderation_status = 'hidden' WHERE id = $1", [POST]);
    expect((await step()).item).toEqual({ hidden: "removed" });
    await set(
      "UPDATE public.posts SET moderation_status = 'published', group_id = $2 WHERE id = $1",
      [POST, U(900)],
    );
    expect((await step()).item).toEqual({ hidden: "group" });
    await set("UPDATE public.posts SET group_id = NULL, audience = 'friends' WHERE id = $1", [
      POST,
    ]);
    expect((await step()).item).toEqual({ hidden: "private" });
    await set("UPDATE public.posts SET audience = 'public' WHERE id = $1", [POST]);
    await set("UPDATE public.profiles SET account_status = 'suspended' WHERE user_id = $1", [BOB]);
    expect((await step()).item).toEqual({ hidden: "account" });
    await set("UPDATE public.profiles SET account_status = 'active' WHERE user_id = $1", [BOB]);
    await set("UPDATE public.profiles SET account_status = 'suspended' WHERE user_id = $1", [
      CAROL,
    ]);
    expect((await step()).item).toEqual({ hidden: "removed" }); // post author gone
    await set("UPDATE public.profiles SET account_status = 'active' WHERE user_id = $1", [CAROL]);
    expect((await step()).item).toEqual({ text: "rude comment", post_id: POST }); // public again
    // Hidden states never carry the comment's words or a link to the post.
    for (const item of seen.filter((i) => "hidden" in i)) {
      expect(JSON.stringify(item)).not.toContain("rude comment");
      expect(JSON.stringify(item)).not.toContain(POST);
    }
    // Still reviewable while hidden.
    await set("UPDATE public.posts SET audience = 'friends' WHERE id = $1", [POST]);
    const r = await row();
    await t.q("SELECT public.admin_review_content_report($1, 'actioned')", [r.id]);
    expect((await row()).status).toBe("actioned");
    expect((await row()).item).toEqual({ hidden: "private" });
  });

  test("admin preview of a profile uses the existing username only (no display name column live)", async () => {
    const t = await freshDb();
    await t.as(ME);
    expect(await t.report("profile", BOB, "scam")).toBe("reported");
    await t.as(ADMIN);
    const row = async () =>
      (
        await t.q<{ j: { reason: string; item: Record<string, unknown> | null }[] }>(
          "SELECT public.admin_content_reports('all') AS j",
        )
      )[0]!.j[0]!;
    expect((await row()).item).toEqual({ username: "bob" });
    await t.db.query("UPDATE public.profiles SET account_status = 'suspended' WHERE user_id = $1", [
      BOB,
    ]);
    const r = await row();
    expect(r.item).toEqual({ hidden: "account" });
    expect(r.reason).toBe("scam");
  });

  test("admin preview: a story's media and caption go once it ends or its author is inactive", async () => {
    const t = await freshDb();
    await t.as(ME);
    expect(await t.report("story", STORY, "sexual_spam")).toBe("reported");
    await t.as(ADMIN);
    const row = async () =>
      (
        await t.q<{
          j: { reason: string; status: string; item: Record<string, unknown> | null }[];
        }>("SELECT public.admin_content_reports('all') AS j")
      )[0]!.j[0]!;
    expect((await row()).item).toEqual({
      text: "story caption",
      media_url: "https://x/s.jpg",
      media_type: "image",
    });
    await t.db.query("UPDATE public.profiles SET account_status = 'suspended' WHERE user_id = $1", [
      BOB,
    ]);
    expect((await row()).item).toEqual({ hidden: "account" });
    await t.db.query("UPDATE public.profiles SET account_status = 'active' WHERE user_id = $1", [
      BOB,
    ]);
    // Expires: no media URL, no caption, just "ended"; the report is still there to act on.
    await t.db.query(
      "UPDATE public.stories SET expires_at = now() - interval '1 second' WHERE id = $1",
      [STORY],
    );
    const ended = await row();
    expect(ended.item).toEqual({ hidden: "ended" });
    expect(JSON.stringify(ended)).not.toContain("s.jpg");
    expect(JSON.stringify(ended)).not.toContain("story caption");
    expect(ended.reason).toBe("sexual_spam");
    expect(ended.status).toBe("open");
    // Deleted entirely: the report stays with no item.
    await t.db.query("DELETE FROM public.stories WHERE id = $1", [STORY]);
    expect((await row()).item).toBeNull();
  });

  test("admin review: dismiss/action/reopen; members can't", async () => {
    const t = await freshDb();
    await t.as(ME);
    await t.report("profile", BOB);
    const id = (await t.q<{ id: string }>("SELECT id FROM public.content_reports"))[0]!.id;
    expect(t.q("SELECT public.admin_review_content_report($1, 'dismissed')", [id])).rejects.toThrow(
      "Admins only",
    );
    await t.as(ADMIN);
    await t.q("SELECT public.admin_review_content_report($1, 'actioned')", [id]);
    let r = (
      await t.q<{ status: string; reviewed_by: string }>(
        "SELECT status, reviewed_by FROM public.content_reports",
      )
    )[0]!;
    expect(r).toEqual({ status: "actioned", reviewed_by: ADMIN });
    await t.q("SELECT public.admin_review_content_report($1, 'open')", [id]);
    r = (
      await t.q<{ status: string; reviewed_by: string }>(
        "SELECT status, reviewed_by FROM public.content_reports",
      )
    )[0]!;
    expect(r).toEqual({ status: "open", reviewed_by: null as unknown as string });
    expect(t.q("SELECT public.admin_review_content_report($1, 'deleted')", [id])).rejects.toThrow(
      "Unknown status",
    );
  });

  test("permissions and rollback", async () => {
    const t = await freshDb();
    const can = async (role: string, fn: string) =>
      (
        await t.q<{ ok: boolean }>(
          `SELECT has_function_privilege('${role}', '${fn}', 'EXECUTE') AS ok`,
        )
      )[0]!.ok;
    expect(await can("anon", "public.report_content(text, uuid, text, text)")).toBe(false);
    expect(await can("authenticated", "public.report_content(text, uuid, text, text)")).toBe(true);
    expect(await can("anon", "public.admin_content_reports(text)")).toBe(false);
    expect(
      (
        await t.q<{ ok: boolean }>(
          "SELECT has_table_privilege('anon', 'public.content_reports', 'SELECT') AS ok",
        )
      )[0]!.ok,
    ).toBe(false);
    await t.db.exec(UP); // re-runnable
    await t.db.exec(DOWN);
    await t.db.exec(DOWN);
    expect(
      (
        await t.q(
          "SELECT 1 FROM pg_proc WHERE proname IN ('report_content','admin_content_reports','admin_review_content_report')",
        )
      ).length,
    ).toBe(0);
    expect((await t.q("SELECT to_regclass('public.content_reports') AS r"))[0]).toEqual({
      r: null,
    });
  });
});
