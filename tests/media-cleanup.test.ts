import { PGlite } from "@electric-sql/pglite";
import { describe, expect, test } from "bun:test";
import { readFileSync } from "fs";
import { runCleanup, type CleanupDeps } from "../supabase/functions/media-cleanup/worker";

// Disposable in-memory Postgres with a fake storage table and a fake Storage
// API. Made-up members; no real files or accounts are touched.
const m = (f: string) => readFileSync(`${import.meta.dir}/../drizzle/migrations/${f}`, "utf8");
const s40 = m("0040_age_and_consent.sql");
const at = s40.indexOf("CREATE OR REPLACE FUNCTION private.delete_account(uid uuid)");
const OLD_DELETE = s40.slice(at, s40.indexOf("END; $$;", at) + 8);
const UP = m("0116_media_cleanup.sql");
const DOWN = m("0116_media_cleanup_down.sql");

const GONE = "00000000-0000-4000-8000-0000000000d1"; // member being deleted
const ALICE = "00000000-0000-4000-8000-0000000000a1"; // someone else
const ADMIN = "00000000-0000-4000-8000-0000000000ad";

async function freshDb() {
  const db = new PGlite();
  await db.exec(`
    CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
    CREATE SCHEMA private; CREATE SCHEMA auth; CREATE SCHEMA storage;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE
      AS $$ SELECT nullif(current_setting('request.uid', true), '')::uuid $$;
    CREATE TABLE auth.users (id uuid PRIMARY KEY);
    CREATE TABLE storage.objects (
      id serial PRIMARY KEY, bucket_id text, name text, owner uuid, owner_id text,
      UNIQUE (bucket_id, name));
    CREATE TABLE public.profiles (user_id uuid PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE,
      role text DEFAULT 'user', avatar_url text, cover_photo_url text, created_at timestamptz DEFAULT now());
    CREATE FUNCTION public.is_admin(check_user_id uuid) RETURNS boolean LANGUAGE sql STABLE
      AS $$ SELECT EXISTS (SELECT 1 FROM public.profiles WHERE user_id = check_user_id AND role = 'admin') $$;
    CREATE TABLE public.community_groups (id serial PRIMARY KEY, owner_id uuid, cover_url text, icon_url text);
    CREATE TABLE public.group_members (group_id int, user_id uuid, status text, role text, requested_at timestamptz DEFAULT now());
    CREATE TABLE public.protected_post_terms (created_by uuid);
    CREATE TABLE public.answers (user_id uuid); CREATE TABLE public.questions (user_id uuid);
    CREATE TABLE public.saved_cars (user_id uuid);
    CREATE TABLE public.listings (user_id uuid, photos text[]);
    CREATE TABLE public.posts (user_id uuid REFERENCES public.profiles ON DELETE CASCADE, image_url text);
    CREATE TABLE public.messages (sender_id uuid REFERENCES public.profiles ON DELETE CASCADE, image_path text);
    CREATE TABLE public.stories (user_id uuid REFERENCES public.profiles ON DELETE CASCADE, media_url text);
    -- Columns outside the known media list (like the live ones), and a backup table.
    CREATE TABLE public.car_faults (source_url text);
    CREATE TABLE public.notifications (action_url text);
    CREATE TABLE public.business_foundation_backup_20261115 (logo_url text, covers_areas text[]);
    -- Like Supabase's protect_objects_delete: SQL can't delete storage rows;
    -- only the Storage API path (emulated by the fake remover) can.
    CREATE FUNCTION storage.protect_delete() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
      IF coalesce(current_setting('storage.allow_delete_query', true), '') <> 'true' THEN
        RAISE EXCEPTION 'Direct deletion from storage tables is not allowed. Use the Storage API instead.';
      END IF;
      RETURN OLD;
    END $$;
    CREATE TRIGGER protect_objects_delete BEFORE DELETE ON storage.objects
      FOR EACH ROW EXECUTE FUNCTION storage.protect_delete();
    ${OLD_DELETE}
  `);
  for (const id of [GONE, ALICE, ADMIN]) {
    await db.query("INSERT INTO auth.users VALUES ($1)", [id]);
    await db.query("INSERT INTO public.profiles (user_id, role) VALUES ($1, $2)", [
      id,
      id === ADMIN ? "admin" : "user",
    ]);
  }
  const put = (bucket: string, name: string, owner: string | null) =>
    db.query(
      "INSERT INTO storage.objects (bucket_id, name, owner, owner_id) VALUES ($1, $2, $3, $4)",
      [bucket, name, owner, owner],
    );
  const exists = async (bucket: string, name: string) =>
    (
      await db.query("SELECT 1 FROM storage.objects WHERE bucket_id = $1 AND name = $2", [
        bucket,
        name,
      ])
    ).rows.length > 0;
  const q = async <T>(sql: string, args: unknown[] = []) => (await db.query<T>(sql, args)).rows;
  /** What the Storage API (service role) does; plain SQL deletes are refused by the trigger. */
  const apiDelete = (bucket: string, name: string) =>
    db.transaction(async (tx) => {
      await tx.query("SELECT set_config('storage.allow_delete_query', 'true', true)");
      await tx.query("DELETE FROM storage.objects WHERE bucket_id = $1 AND name = $2", [
        bucket,
        name,
      ]);
    });
  const items = () =>
    q<{
      bucket: string;
      path: string;
      status: string;
      attempts: number;
      last_error: string | null;
    }>(
      "SELECT bucket, path, status, attempts, last_error FROM private.media_cleanup_items ORDER BY path",
    );
  const job = async () =>
    (
      await q<{ status: string; item_total: number; over_limit: boolean }>(
        "SELECT status, item_total, over_limit FROM private.media_cleanup_jobs",
      )
    )[0];
  /** Fake Storage API: removes rows like the real one, can fail or lie on chosen paths. */
  const storage = (opts: { fail?: Set<string>; lie?: Set<string>; throwAll?: boolean } = {}) => {
    const calls: string[][] = [];
    const deps: CleanupDeps = {
      claim: async (limit) =>
        q("SELECT item_id::int, bucket, path, lease::text FROM public.media_cleanup_claim($1)", [
          limit,
        ]),
      confirm: async (items) =>
        (
          await q<{ item_id: number; lease: string }>(
            "SELECT item_id::int, lease::text FROM public.media_cleanup_confirm($1::jsonb)",
            [JSON.stringify(items)],
          )
        ).map((r) => ({ id: r.item_id, lease: r.lease })),
      remove: async (bucket, paths) => {
        calls.push(paths);
        if (opts.throwAll) throw new Error("Storage unavailable");
        const ok: string[] = [];
        for (const p of paths) {
          if (opts.fail?.has(p)) continue;
          if (!opts.lie?.has(p)) await apiDelete(bucket, p);
          ok.push(p);
        }
        return ok;
      },
      report: async (removed, failed) => {
        await db.query("SELECT public.media_cleanup_report($1::jsonb, $2::jsonb)", [
          JSON.stringify(removed),
          JSON.stringify(failed),
        ]);
      },
    };
    return { deps, calls };
  };
  const ageRetries = () =>
    db.exec("UPDATE private.media_cleanup_items SET next_attempt_at = now() - interval '1 second'");
  return { db, put, exists, q, items, job, storage, ageRetries, apiDelete };
}

/** Typical member: own files, a file in a group they hand on, someone else's file, an impostor file. */
async function seeded() {
  const t = await freshDb();
  await t.db.exec(UP);
  await t.put("post-images", `${GONE}/car.jpg`, GONE);
  await t.put("user-media", `${GONE}/avatar.webp`, GONE);
  await t.put("message-images", `${GONE}/chat/pic.jpg`, GONE);
  await t.put("group-images", `${GONE}/group-cover.jpg`, GONE); // group passes to Alice
  await t.put("post-images", `${ALICE}/alice.jpg`, ALICE); // not theirs
  await t.put("post-images", `${GONE}/planted.jpg`, ALICE); // in their folder but uploaded by Alice
  await t.put("post-images", `${ALICE}/odd.jpg`, GONE); // uploaded by them into Alice's folder
  await t.put("other-bucket", `${GONE}/x.jpg`, GONE); // unsupported bucket
  await t.db.query("INSERT INTO public.posts VALUES ($1, $2)", [
    GONE,
    `https://x/storage/v1/object/public/post-images/${GONE}/car.jpg`,
  ]);
  await t.db.query("INSERT INTO public.community_groups (owner_id, cover_url) VALUES ($1, $2)", [
    GONE,
    `group-images:${GONE}/group-cover.jpg`,
  ]);
  await t.db.query("INSERT INTO public.group_members VALUES (1, $1, 'approved', 'member')", [
    ALICE,
  ]);
  return t;
}
const deleteAccount = (t: Awaited<ReturnType<typeof freshDb>>) =>
  t.db.query(`SELECT private.delete_account('${GONE}')`);

describe("deleted members' files (0116)", () => {
  test("deleting lists only files they uploaded into their own folder, in supported buckets", async () => {
    const t = await seeded();
    await deleteAccount(t);
    expect((await t.items()).map((i) => `${i.bucket}:${i.path.replace(GONE, "me")}`)).toEqual(
      [
        "group-images:me/group-cover.jpg",
        "post-images:me/car.jpg",
        "message-images:me/chat/pic.jpg",
        "user-media:me/avatar.webp",
      ].sort((a, b) => a.split(":")[1]!.localeCompare(b.split(":")[1]!)),
    );
    expect((await t.job())!.status).toBe("pending");
    // Queue survives the sign-in record going.
    expect((await t.q("SELECT 1 FROM auth.users WHERE id = $1", [GONE])).length).toBe(0);
  });

  test("worker removes their own unused files, keeps shared and others' files", async () => {
    const t = await seeded();
    await deleteAccount(t);
    const { deps } = t.storage();
    const sum = await runCleanup(deps);
    const st = Object.fromEntries(
      (await t.items()).map((i) => [i.path.replace(GONE, "me"), i.status]),
    );
    expect(st).toEqual({
      "me/car.jpg": "done", // their post went with the account
      "me/avatar.webp": "done",
      "me/chat/pic.jpg": "done",
      "me/group-cover.jpg": "kept_shared", // the group passed to Alice still uses it
    });
    expect(await t.exists("group-images", `${GONE}/group-cover.jpg`)).toBe(true);
    expect(await t.exists("post-images", `${ALICE}/alice.jpg`)).toBe(true);
    expect(await t.exists("post-images", `${GONE}/planted.jpg`)).toBe(true);
    expect(await t.exists("post-images", `${ALICE}/odd.jpg`)).toBe(true);
    expect(await t.exists("other-bucket", `${GONE}/x.jpg`)).toBe(true);
    expect((await t.job())!.status).toBe("done");
    expect(sum).toMatchObject({ claimed: 3, removed: 3, failed: 0 });
  });

  test("ownership is re-checked at removal time, not trusted from the queue", async () => {
    const t = await seeded();
    await deleteAccount(t);
    // Someone swaps the file for one they own, or it's referenced again later.
    await t.db.query(
      "UPDATE storage.objects SET owner = $1::uuid, owner_id = $1::text WHERE name = $2",
      [ALICE, `${GONE}/avatar.webp`],
    );
    await t.db.query("INSERT INTO public.stories (user_id, media_url) VALUES ($1, $2)", [
      ALICE,
      `x/${GONE}/chat/pic.jpg`,
    ]);
    // A queue row forced in by hand for Alice's file is still refused.
    await t.db.query(
      "INSERT INTO private.media_cleanup_items (job_id, bucket, path) VALUES (1, 'post-images', $1)",
      [`${ALICE}/alice.jpg`],
    );
    await runCleanup(t.storage().deps);
    const st = Object.fromEntries(
      (await t.items()).map((i) => [i.path.replace(GONE, "me").replace(ALICE, "alice"), i.status]),
    );
    expect(st["me/avatar.webp"]).toBe("not_owned");
    expect(st["me/chat/pic.jpg"]).toBe("kept_shared");
    expect(st["alice/alice.jpg"]).toBe("not_owned");
    expect(await t.exists("post-images", `${ALICE}/alice.jpg`)).toBe(true);
    expect(await t.exists("user-media", `${GONE}/avatar.webp`)).toBe(true);
  });

  test("partial failure is never reported as done; retries then shows failed", async () => {
    const t = await seeded();
    await deleteAccount(t);
    const bad = `${GONE}/avatar.webp`;
    const { deps } = t.storage({ fail: new Set([bad]) });
    await runCleanup(deps);
    let row = (await t.items()).find((i) => i.path === bad)!;
    expect(row.status).toBe("pending");
    expect(row.last_error).toBe("not_removed");
    expect((await t.job())!.status).toBe("pending");
    // Not due again until its wait is over.
    expect((await runCleanup(deps)).claimed).toBe(0);
    for (let n = 0; n < 6; n++) {
      await t.ageRetries();
      await runCleanup(deps);
    }
    row = (await t.items()).find((i) => i.path === bad)!;
    expect(row.status).toBe("failed");
    expect(row.attempts).toBe(6);
    expect((await t.job())!.status).toBe("failed");
  });

  test("storage saying 'removed' when the file is still there counts as a failure", async () => {
    const t = await seeded();
    await deleteAccount(t);
    const liar = `${GONE}/car.jpg`;
    await runCleanup(t.storage({ lie: new Set([liar]) }).deps);
    const row = (await t.items()).find((i) => i.path === liar)!;
    expect(row.status).toBe("pending");
    expect(row.last_error).toBe("still_present");
    expect((await t.job())!.status).toBe("pending");
  });

  test("storage outage: everything stays pending with the error, nothing marked done", async () => {
    const t = await seeded();
    await deleteAccount(t);
    const sum = await runCleanup(t.storage({ throwAll: true }).deps);
    expect(sum.removed).toBe(0);
    expect((await t.items()).filter((i) => i.status === "done").length).toBe(0);
    expect((await t.items()).some((i) => i.last_error === "storage_error")).toBe(true);
    // The raw storage message is never stored.
    expect(JSON.stringify(await t.items())).not.toContain("Storage unavailable");
  });

  test("a crashed worker's files are picked up again after the 10-minute lease", async () => {
    const t = await seeded();
    await deleteAccount(t);
    const first = await t.q<{ item_id: number }>(
      "SELECT item_id FROM public.media_cleanup_claim(50)",
    );
    expect(first.length).toBe(3);
    expect((await t.q("SELECT * FROM public.media_cleanup_claim(50)")).length).toBe(0); // leased
    await t.db.exec(
      "UPDATE private.media_cleanup_items SET lease_until = now() - interval '1 second' WHERE status = 'working'",
    );
    await runCleanup(t.storage().deps);
    expect((await t.job())!.status).toBe("done");
  });

  test("a late report from a worker whose lease ran out and was re-claimed is ignored", async () => {
    const t = await seeded();
    await deleteAccount(t);
    type C = { item_id: number; bucket: string; path: string; lease: string };
    const slow = await t.q<C>(
      "SELECT item_id::int, bucket, path, lease::text FROM public.media_cleanup_claim(50)",
    );
    expect(slow.length).toBe(3);
    // Slow worker stalls past the lease; a second worker claims the same files.
    await t.db.exec(
      "UPDATE private.media_cleanup_items SET lease_until = now() - interval '1 second' WHERE status = 'working'",
    );
    const fresh = await t.q<C>(
      "SELECT item_id::int, bucket, path, lease::text FROM public.media_cleanup_claim(50)",
    );
    expect(fresh.map((c) => c.item_id).sort()).toEqual(slow.map((c) => c.item_id).sort());
    expect(
      fresh.every((c, i) => c.lease !== slow.find((x) => x.item_id === fresh[i]!.item_id)!.lease),
    ).toBe(true);
    // The slow worker now reports failures with its old lease: ignored.
    const ignored = await t.q<{ n: number }>(
      "SELECT public.media_cleanup_report('[]'::jsonb, $1::jsonb) AS n",
      [JSON.stringify(slow.map((c) => ({ id: c.item_id, lease: c.lease, code: "storage_error" })))],
    );
    expect(ignored[0]!.n).toBe(0);
    expect((await t.items()).filter((i) => i.status === "working").length).toBe(3);
    // The current holder's report counts, once.
    for (const c of fresh) await t.apiDelete(c.bucket, c.path);
    const counted = await t.q<{ n: number }>(
      "SELECT public.media_cleanup_report($1::jsonb, '[]'::jsonb) AS n",
      [JSON.stringify(fresh.map((c) => ({ id: c.item_id, lease: c.lease })))],
    );
    expect(counted[0]!.n).toBe(3);
    const again = await t.q<{ n: number }>(
      "SELECT public.media_cleanup_report($1::jsonb, '[]'::jsonb) AS n",
      [JSON.stringify(fresh.map((c) => ({ id: c.item_id, lease: c.lease })))],
    );
    expect(again[0]!.n).toBe(0);
    expect((await t.job())!.status).toBe("done");
  });

  test("error text is redacted: only fixed codes are stored or shown to admins", async () => {
    const t = await seeded();
    await deleteAccount(t);
    const c = await t.q<{ item_id: number; lease: string }>(
      "SELECT item_id::int, lease::text FROM public.media_cleanup_claim(50)",
    );
    await t.db.query("SELECT public.media_cleanup_report('[]'::jsonb, $1::jsonb)", [
      JSON.stringify([
        {
          id: c[0]!.item_id,
          lease: c[0]!.lease,
          code: `denied for ${GONE}/car.jpg key=sk_live_123`,
        },
        { id: c[1]!.item_id, lease: c[1]!.lease, code: "timeout" },
        { id: c[2]!.item_id, lease: c[2]!.lease },
      ]),
    ]);
    const all = JSON.stringify(await t.items());
    expect(all).not.toContain("sk_live");
    expect(all).not.toContain("denied for");
    expect(
      (await t.items())
        .map((i) => i.last_error)
        .filter(Boolean)
        .sort(),
    ).toEqual(["storage_error", "storage_error", "timeout"]);
    // Bad lease / id shapes are ignored, not errors.
    await t.db.query(
      `SELECT public.media_cleanup_report('[{"id":"1; drop","lease":"x"},{"id":1}]'::jsonb, '"nope"'::jsonb)`,
    );
  });

  test("worker sends codes only, never the storage message", async () => {
    const sent: unknown[] = [];
    const { runCleanup: run, errorCode } =
      await import("../supabase/functions/media-cleanup/worker");
    let first = true;
    await run({
      claim: async () => {
        if (!first) return [];
        first = false;
        return [
          { item_id: 1, bucket: "post-images", path: "u/a.jpg", lease: "l1" },
          { item_id: 2, bucket: "weird", path: "u/b.jpg", lease: "l2" },
        ];
      },
      confirm: async (items) => items,
      remove: async () => {
        throw new Error("403 for u/a.jpg token=abc");
      },
      report: async (removed, failed) => {
        sent.push(removed, failed);
      },
    });
    expect(JSON.stringify(sent)).not.toContain("token=abc");
    expect(JSON.stringify(sent)).not.toContain("u/a.jpg");
    expect(sent[1]).toEqual([
      { id: 2, lease: "l2", code: "unsupported_bucket" },
      { id: 1, lease: "l1", code: "storage_error" },
    ]);
    expect(errorCode(new Error("Request timed out"))).toBe("timeout");
  });

  test("idempotent: re-running delete, claim and report changes nothing twice", async () => {
    const t = await seeded();
    await deleteAccount(t);
    await t.db.query(`SELECT private.queue_media_cleanup('${GONE}')`);
    expect((await t.items()).length).toBe(4);
    await runCleanup(t.storage().deps);
    const before = JSON.stringify(await t.items());
    const fake = "00000000-0000-4000-8000-000000000000";
    await t.db.query("SELECT public.media_cleanup_report($1::jsonb, $2::jsonb)", [
      JSON.stringify([1, 2, 3, 4].map((id) => ({ id, lease: fake }))),
      JSON.stringify([{ id: 1, lease: fake, code: "storage_error" }]),
    ]);
    expect(JSON.stringify(await t.items())).toBe(before);
    expect((await runCleanup(t.storage().deps)).claimed).toBe(0);
  });

  test("bounded: claim hands out at most 100; over 5,000 files needs review, never done", async () => {
    const t = await freshDb();
    await t.db.exec(UP);
    await t.db.query(`INSERT INTO storage.objects (bucket_id, name, owner, owner_id)
      SELECT 'post-images', '${GONE}/' || g || '.jpg', '${GONE}', '${GONE}' FROM generate_series(1, 5003) g`);
    await deleteAccount(t);
    expect(await t.job()).toMatchObject({ item_total: 5000, over_limit: true });
    expect((await t.q("SELECT * FROM public.media_cleanup_claim(1000)")).length).toBe(100);
    await t.db.exec("UPDATE private.media_cleanup_items SET status = 'done', lease_until = NULL");
    await t.db.query("SELECT private.media_cleanup_refresh(ARRAY[1]::bigint[])");
    expect((await t.job())!.status).toBe("needs_review");
  });

  test("permissions: only the server key runs the worker; admins see counts only", async () => {
    const t = await seeded();
    await deleteAccount(t);
    const can = async (role: string, fn: string) =>
      (
        await t.q<{ ok: boolean }>(
          `SELECT has_function_privilege('${role}', '${fn}', 'EXECUTE') AS ok`,
        )
      )[0]!.ok;
    for (const role of ["anon", "authenticated"]) {
      expect(await can(role, "public.media_cleanup_claim(integer)")).toBe(false);
      expect(await can(role, "public.media_cleanup_report(jsonb, jsonb)")).toBe(false);
      expect(await can(role, "private.queue_media_cleanup(uuid)")).toBe(false);
      expect(await can(role, "private.media_in_use(text)")).toBe(false);
    }
    expect(await can("service_role", "public.media_cleanup_claim(integer)")).toBe(true);
    expect(await can("anon", "public.admin_media_cleanup_status()")).toBe(false);
    const tables = await t.q<{ ok: boolean }>(
      "SELECT has_table_privilege('authenticated', 'private.media_cleanup_items', 'SELECT') AS ok",
    );
    expect(tables[0]!.ok).toBe(false);

    await t.db.query("SELECT set_config('request.uid', $1, false)", [ALICE]);
    expect(t.q("SELECT public.admin_media_cleanup_status()")).rejects.toThrow("Admins only");
    expect(t.q("SELECT public.admin_retry_media_cleanup()")).rejects.toThrow("Admins only");
    await t.db.query("SELECT set_config('request.uid', $1, false)", [ADMIN]);
    const s = (
      await t.q<{ s: Record<string, unknown> }>("SELECT public.admin_media_cleanup_status() AS s")
    )[0]!.s;
    expect(s["files"]).toEqual({ pending: 4 });
    expect(JSON.stringify(s)).not.toContain(GONE);
  });

  test("admin retry gives failed files another round", async () => {
    const t = await seeded();
    await deleteAccount(t);
    await t.db.exec("UPDATE private.media_cleanup_items SET status = 'failed', attempts = 6");
    await t.db.query("SELECT set_config('request.uid', $1, false)", [ADMIN]);
    expect((await t.q<{ n: number }>("SELECT public.admin_retry_media_cleanup() AS n"))[0]!.n).toBe(
      4,
    );
    await runCleanup(t.storage().deps);
    expect((await t.job())!.status).toBe("done");
  });

  test("rollback restores the 0040 delete function exactly; both directions re-runnable", async () => {
    const t = await freshDb();
    const def = async () =>
      (
        await t.q<{ d: string }>(
          "SELECT pg_get_functiondef('private.delete_account(uuid)'::regprocedure) AS d",
        )
      )[0]!.d;
    const before = await def();
    await t.db.exec(UP);
    await t.db.exec(UP);
    expect(await def()).toContain("queue_media_cleanup");
    await t.db.exec(DOWN);
    await t.db.exec(DOWN);
    expect(await def()).toBe(before);
    expect((await t.q("SELECT 1 FROM pg_proc WHERE proname LIKE 'media_cleanup%'")).length).toBe(0);
  });

  // ---- Pre-removal check, link formats and races (Vale D2 review) ----

  /** One owned file, account deleted, nothing linking to it yet. */
  async function one(name = "11111111-2222-4333-8444-555555555555.jpg") {
    const t = await freshDb();
    await t.db.exec(UP);
    const path = `${GONE}/${name}`;
    await t.put("post-images", path, GONE);
    await deleteAccount(t);
    return { t, path, name };
  }
  const statusOf = async (t: Awaited<ReturnType<typeof freshDb>>, path: string) =>
    (await t.items()).find((i) => i.path === path)?.status;

  for (const [label, link] of [
    ["public URL", (p: string) => `https://h/storage/v1/object/public/post-images/${p}`],
    [
      "signed URL",
      (p: string) => `https://h/storage/v1/object/sign/post-images/${p}?token=eyJx.y.z`,
    ],
    [
      "image-transform URL",
      (p: string) => `https://h/storage/v1/render/image/public/post-images/${p}?width=400`,
    ],
    ["raw path", (p: string) => p],
    ["bucket:path", (p: string) => `post-images:${p}`],
    [
      "percent-encoded URL",
      (p: string) => `https://h/storage/v1/object/public/post-images/${encodeURIComponent(p)}`,
    ],
    [
      "upper-case encoded",
      (p: string) => `https://h/x/${encodeURIComponent(p).replace(/%2f/gi, "%2F").toUpperCase()}`,
    ],
    ["file name only", (p: string) => p.split("/").pop()!],
  ] as const) {
    test(`a ${label} link keeps the file`, async () => {
      const { t, path } = await one();
      await t.db.query("INSERT INTO public.messages (sender_id, image_path) VALUES ($1, $2)", [
        ALICE,
        link(path),
      ]);
      await runCleanup(t.storage().deps);
      expect(await statusOf(t, path)).toBe("kept_shared");
      expect(await t.exists("post-images", path)).toBe(true);
    });
  }

  test("links in columns outside the known list (and in backups) still keep the file; backups are never changed", async () => {
    for (const [table, col] of [
      ["car_faults", "source_url"],
      ["notifications", "action_url"],
      ["business_foundation_backup_20261115", "logo_url"],
    ]) {
      const { t, path } = await one();
      await t.db.query(`INSERT INTO public.${table} (${col}) VALUES ($1)`, [`https://h/p/${path}`]);
      await runCleanup(t.storage().deps);
      expect(await statusOf(t, path)).toBe("kept_shared");
      expect(await t.exists("post-images", path)).toBe(true);
      expect((await t.q(`SELECT 1 FROM public.${table}`)).length).toBe(1);
    }
  });

  test("an unreadable link fails closed: nothing in the batch is removed, job needs review", async () => {
    // Bad escape in a known media column, anyone's row.
    const a = await one();
    await a.t.db.query("INSERT INTO public.posts (user_id, image_url) VALUES ($1, $2)", [
      ALICE,
      "https://h/x/%E0%A4%A",
    ]);
    const s1 = await runCleanup(a.t.storage().deps);
    expect(await statusOf(a.t, a.path)).toBe("needs_review");
    expect(await a.t.exists("post-images", a.path)).toBe(true);
    expect((await a.t.job())!.status).toBe("needs_review");
    expect(s1.removed).toBe(0);
    // Invalid UTF-8 mentioning the member's folder in some other column.
    const b = await one();
    await b.t.db.query("INSERT INTO public.notifications (action_url) VALUES ($1)", [
      `/x/${GONE}/%FF%FE`,
    ]);
    await runCleanup(b.t.storage().deps);
    expect(await statusOf(b.t, b.path)).toBe("needs_review");
    expect(await b.t.exists("post-images", b.path)).toBe(true);
    // An unrelated odd value elsewhere (no storage, bucket or member id) doesn't block.
    const c = await one();
    await c.t.db.query("INSERT INTO public.car_faults (source_url) VALUES ('https://h/100%')");
    await runCleanup(c.t.storage().deps);
    expect(await statusOf(c.t, c.path)).toBe("done");
  });

  test("a link added after claim but before removal is caught by the final check", async () => {
    const { t, path } = await one();
    const base = t.storage().deps;
    const sum = await runCleanup({
      ...base,
      claim: async (n) => {
        const got = await base.claim(n);
        if (got.length)
          await t.db.query("INSERT INTO public.stories (user_id, media_url) VALUES ($1, $2)", [
            ALICE,
            path,
          ]);
        return got;
      },
    });
    expect(sum).toMatchObject({ claimed: 1, removed: 0, kept: 1 });
    expect(await statusOf(t, path)).toBe("kept_shared");
    expect(await t.exists("post-images", path)).toBe(true);
  });

  test("ownership changed after claim: final check keeps it", async () => {
    const { t, path } = await one();
    const base = t.storage().deps;
    await runCleanup({
      ...base,
      claim: async (n) => {
        const got = await base.claim(n);
        if (got.length)
          await t.db.query(
            "UPDATE storage.objects SET owner = $1::uuid, owner_id = $1::text WHERE name = $2",
            [ALICE, path],
          );
        return got;
      },
    });
    expect(await statusOf(t, path)).toBe("not_owned");
    expect(await t.exists("post-images", path)).toBe(true);
  });

  test("while a file is being removed, new links to it are refused; other writes still work", async () => {
    const { t, path, name } = await one();
    let refused = "";
    const base = t.storage().deps;
    await runCleanup({
      ...base,
      remove: async (bucket, paths) => {
        for (const link of [
          path,
          `https://h/storage/v1/object/public/post-images/${encodeURIComponent(path)}`,
          name,
        ]) {
          try {
            await t.db.query("INSERT INTO public.posts (user_id, image_url) VALUES ($1, $2)", [
              ALICE,
              link,
            ]);
          } catch (e) {
            refused += (e as Error).message.includes("MEDIA_REMOVED") ? "x" : "?";
          }
        }
        // Unrelated writes, and rows whose link didn't change, are untouched.
        await t.db.query(
          "INSERT INTO public.posts (user_id, image_url) VALUES ($1, 'https://h/other.jpg')",
          [ALICE],
        );
        await t.db.query("UPDATE public.posts SET user_id = user_id");
        return base.remove(bucket, paths);
      },
    });
    expect(refused).toBe("xxx");
    expect(await statusOf(t, path)).toBe("done");
    expect(await t.exists("post-images", path)).toBe(false);
  });

  test("confirm only returns files the caller still holds", async () => {
    const { t, path } = await one();
    const [c] = await t.storage().deps.claim(10);
    const wrong = await t.q("SELECT * FROM public.media_cleanup_confirm($1::jsonb)", [
      JSON.stringify([
        { id: c!.item_id, lease: "00000000-0000-4000-8000-000000000000" },
        { id: "1; x" },
        7,
      ]),
    ]);
    expect(wrong).toEqual([]);
    await t.db.exec(
      "UPDATE private.media_cleanup_items SET lease_until = now() - interval '1 second'",
    );
    const late = await t.q("SELECT * FROM public.media_cleanup_confirm($1::jsonb)", [
      JSON.stringify([{ id: c!.item_id, lease: c!.lease }]),
    ]);
    expect(late).toEqual([]);
    expect(await t.exists("post-images", path)).toBe(true);
  });

  test("worker never starts a removal long after the final check", async () => {
    const { t, path } = await one();
    let clock = 0;
    const base = t.storage().deps;
    const sum = await runCleanup(
      {
        ...base,
        confirm: async (i) => {
          const r = await base.confirm(i);
          clock += 61_000;
          return r;
        },
      },
      { now: () => clock, maxBatches: 1 },
    );
    expect(sum).toMatchObject({ removed: 0, kept: 1 });
    expect(await t.exists("post-images", path)).toBe(true);
    expect(await statusOf(t, path)).toBe("removing"); // lease runs out, checked again next run
  });

  test("if confirm fails, nothing is removed", async () => {
    const { t, path } = await one();
    const s = t.storage();
    await expect(
      runCleanup({
        ...s.deps,
        confirm: async () => {
          throw new Error("db down");
        },
      }),
    ).rejects.toThrow();
    expect(s.calls).toEqual([]);
    expect(await t.exists("post-images", path)).toBe(true);
  });

  test("scope: unowned files, other buckets and private exports are never queued; SQL can't delete storage rows", async () => {
    const t = await freshDb();
    await t.db.exec(UP);
    await t.put("post-images", `${GONE}/no-owner.jpg`, null);
    await t.put("db-exports", `${GONE}/dump.sql`, GONE);
    await t.put("backups", `${GONE}/b.tar`, GONE);
    await t.put("post-images", `${GONE}/mine.jpg`, GONE);
    await deleteAccount(t);
    expect((await t.items()).map((i) => i.path)).toEqual([`${GONE}/mine.jpg`]);
    await runCleanup(t.storage().deps);
    for (const [b, n] of [
      ["post-images", "no-owner.jpg"],
      ["db-exports", "dump.sql"],
      ["backups", "b.tar"],
    ])
      expect(await t.exists(b!, `${GONE}/${n}`)).toBe(true);
    await expect(t.db.query("DELETE FROM storage.objects")).rejects.toThrow(/Storage API/);
    await expect(
      t.db.query(
        "INSERT INTO private.media_cleanup_items (job_id, bucket, path) VALUES (1, 'db-exports', 'x/y.sql')",
      ),
    ).rejects.toThrow();
  });

  test("live C7 extras and every media/URL column in types.ts are scanned", async () => {
    const t = await freshDb();
    await t.db.exec(UP);
    const re = /(url|photo|image|media|avatar|cover|logo|icon|path|thumb|video|file|attachment)/i;
    for (const c of [
      "source_url",
      "cost_source_url",
      "action_url",
      "url",
      "cta_url",
      "booking_url",
      "coverage_url",
      "logo_url",
      "supplier_url",
      "tracking_url",
      "media_type",
      "image_path",
    ])
      expect(re.test(c) || c === "url").toBe(true);
    expect(UP).toContain(
      "(url|photo|image|media|avatar|cover|logo|icon|path|thumb|video|file|attachment)",
    );
    const got = (
      await t.q<{ tbl: string; col: string }>(
        "SELECT tbl, col FROM private.media_reference_targets()",
      )
    ).map((r) => `${r.tbl}.${r.col}`);
    for (const x of [
      "car_faults.source_url",
      "notifications.action_url",
      "business_foundation_backup_20261115.logo_url",
      "messages.image_path",
      "posts.image_url",
    ])
      expect(got).toContain(x);
    // A listed column that doesn't exist here (like swap_proposals.offered_photo_url live) is skipped, not an error.
    expect(got.some((x) => x.startsWith("swap_proposals."))).toBe(false);
  });

  test("every media-looking column in the app's tables is checked for shared use", () => {
    const types = readFileSync(`${import.meta.dir}/../src/integrations/supabase/types.ts`, "utf8");
    const tables = types.slice(types.indexOf("Tables: {"), types.indexOf("Views: {"));
    const listed = new Set([...UP.matchAll(/\['(\w+)', '(\w+)'\]/g)].map((x) => `${x[1]}.${x[2]}`));
    // URL columns that never hold an uploaded file.
    const notMedia =
      /(cta|booking|coverage|source|cost_source|sponsor|supplier|tracking|action)_url$|^url$/;
    const missing: string[] = [];
    for (const t of tables.matchAll(/\n {6}(\w+): \{\n {8}Row: \{([\s\S]*?)\n {8}\}/g)) {
      if (/backup/.test(t[1]!)) continue;
      for (const c of t[2]!.matchAll(/\n {10}(\w+)\??:/g)) {
        const col = c[1]!;
        if (
          !/image|photo|avatar|media_url|^media$|video|cover_url|icon_url|logo|images|attachment/.test(
            col,
          )
        )
          continue;
        if (notMedia.test(col) && !(t[1] === "business_photos" && col === "url")) continue;
        if (/_id$|_type$|count/.test(col)) continue;
        if (!listed.has(`${t[1]}.${col}`)) missing.push(`${t[1]}.${col}`);
      }
    }
    expect(missing).toEqual([]);
    expect(listed.has("business_photos.url")).toBe(true);
  });
});
