// Pins how the installed Supabase auth client really behaves on sign-out and
// refresh failures, using the real GoTrueClient against a fake server (no
// network, no real accounts). src/lib/authSession.ts and signOut.ts depend on
// these facts (and avoid the SDK's own signOut/getUser because of the ones in
// tests/auth-late-results.test.ts); if an SDK upgrade changes one, this fails
// and the sign-out code must be rechecked.
import { describe, expect, test } from "bun:test";
import { readFileSync } from "fs";
import { AuthClient } from "@supabase/auth-js";

const URL_ = "https://auth.example.invalid/auth/v1";
const KEY = "sb-test-auth-token";
const nowS = () => Math.floor(Date.now() / 1000);
const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
const user = (id: string) => ({
  id,
  aud: "authenticated",
  role: "authenticated",
  app_metadata: {},
  user_metadata: {},
  created_at: "2026-01-01T00:00:00Z",
});
const session = (id: string, expiresIn: number) => ({
  access_token: `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ sub: id, exp: nowS() + expiresIn })}.c2ln`,
  refresh_token: `r-${id}`,
  token_type: "bearer",
  expires_in: expiresIn,
  expires_at: nowS() + expiresIn,
  user: user(id),
});
type Reply = Response | "network" | "hang";
function client(seed: object | null, route: (path: string) => Reply) {
  const store = new Map<string, string>();
  if (seed) store.set(KEY, JSON.stringify(seed));
  const calls: string[] = [];
  const fetchFn = (async (input: RequestInfo | URL) => {
    const path = new URL(String(input)).pathname.replace("/auth/v1", "");
    calls.push(path);
    const r = route(path);
    if (r === "network") throw new TypeError("Failed to fetch");
    if (r === "hang") return new Promise<Response>(() => {});
    return r;
  }) as typeof fetch;
  const events: string[] = [];
  const c = new AuthClient({
    url: URL_,
    storageKey: KEY,
    storage: {
      getItem: (k) => store.get(k) ?? null,
      setItem: (k, v) => void store.set(k, v),
      removeItem: (k) => void store.delete(k),
    },
    fetch: fetchFn,
    autoRefreshToken: false,
    persistSession: true,
    detectSessionInUrl: false,
  });
  c.onAuthStateChange((e) => void events.push(e));
  return { c, store, calls, events };
}
const json = (status: number, body: object) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const race = <T>(p: Promise<T>, ms: number) =>
  Promise.race([
    p.then(() => "settled" as const),
    new Promise<"pending">((r) => setTimeout(() => r("pending"), ms)),
  ]);

test("installed versions are the ones these facts were checked on", () => {
  const v = (p: string) =>
    JSON.parse(readFileSync(`${import.meta.dir}/../node_modules/${p}/package.json`, "utf8"))
      .version;
  expect(v("@supabase/auth-js")).toBe("2.116.0");
  expect(v("@supabase/supabase-js")).toBe("2.116.0");
});

describe("signOut()", () => {
  test("network error: login removed on this device, error returned", async () => {
    const { c, store, events } = client(session("A", 3600), () => "network");
    await c.initialize();
    const r = await c.signOut();
    expect(r.error).not.toBeNull();
    expect(store.has(KEY)).toBe(false);
    expect(events).toContain("SIGNED_OUT");
  });

  test("server 500: login removed on this device, error returned", async () => {
    const { c, store } = client(session("A", 3600), () => json(500, { msg: "boom" }));
    await c.initialize();
    const r = await c.signOut();
    expect(r.error).not.toBeNull();
    expect(store.has(KEY)).toBe(false);
  });

  test("401/403/404 (already ended): removed, no error", async () => {
    for (const status of [401, 403, 404]) {
      const { c, store } = client(session("A", 3600), () => json(status, { msg: "x" }));
      await c.initialize();
      expect((await c.signOut()).error).toBeNull();
      expect(store.has(KEY)).toBe(false);
    }
  });

  test("server never answers: signOut never settles and the login stays saved", async () => {
    const { c, store } = client(session("A", 3600), () => "hang");
    await c.initialize();
    expect(await race(c.signOut(), 300)).toBe("pending");
    expect(store.has(KEY)).toBe(true);
    // scope "local" still calls the server first, so it hangs too.
    expect(await race(c.signOut({ scope: "local" }), 300)).toBe("pending");
    expect(store.has(KEY)).toBe(true);
  });

  test("no lock: a hung signOut doesn't block another call (lockless client)", async () => {
    const { c } = client(session("A", 3600), (p) =>
      p === "/logout" ? "hang" : json(200, user("A")),
    );
    await c.initialize();
    void c.signOut();
    expect(await race(c.getSession(), 300)).toBe("settled");
  });
});

describe("refreshSession()", () => {
  test("network error: keeps retrying (doesn't settle quickly), login kept", async () => {
    const { c, store } = client(session("A", -10), () => "network");
    expect(await race(c.refreshSession(), 1000)).toBe("pending");
    expect(store.has(KEY)).toBe(true);
  });

  test("rejected and access token expired: AuthApiError 400, login removed, SIGNED_OUT", async () => {
    const { c, store, events } = client(session("A", -10), () =>
      json(400, { code: 400, error_code: "refresh_token_not_found", msg: "Invalid Refresh Token" }),
    );
    const r = await c.refreshSession();
    expect(r.error?.name).toBe("AuthApiError");
    expect((r.error as { status?: number }).status).toBe(400);
    expect(store.has(KEY)).toBe(false);
    expect(events).toContain("SIGNED_OUT");
  });

  test("rejected but access token still looks valid: error returned, login KEPT", async () => {
    for (const code of ["refresh_token_not_found", "session_not_found"]) {
      const { c, store, events } = client(session("A", 3600), () =>
        json(400, { code: 400, error_code: code, msg: "x" }),
      );
      await c.initialize();
      const r = await c.refreshSession();
      expect(r.error).not.toBeNull();
      expect(store.has(KEY)).toBe(true);
      expect(events).not.toContain("SIGNED_OUT");
    }
  });

  test("a late rejected refresh of A keeps B's login saved meanwhile", async () => {
    let release!: (r: Response) => void;
    let first = true;
    const { c, store } = client(session("A", -10), (p) => {
      if (p === "/token" && first) {
        first = false;
        return new Promise<Response>((r) => (release = r)) as unknown as Reply;
      }
      return json(200, user("B"));
    });
    const late = c.refreshSession();
    await new Promise((r) => setTimeout(r, 20));
    const b = await c.setSession({
      access_token: session("B", 3600).access_token,
      refresh_token: "r-B",
    });
    expect(b.error).toBeNull();
    expect(JSON.parse(store.get(KEY) ?? "null")?.refresh_token).toBe("r-B");
    release(json(400, { code: 400, error_code: "refresh_token_not_found", msg: "x" }));
    await late;
    // The SDK re-reads what's saved now (B, still valid) before removing anything.
    expect(JSON.parse(store.get(KEY) ?? "null")?.refresh_token).toBe("r-B");
  });
});

describe("getUser() (what the app's login check uses)", () => {
  test("valid login: returns the user, no refresh", async () => {
    const { c, calls } = client(session("A", 3600), () => json(200, user("A")));
    await c.initialize();
    const r = await c.getUser();
    expect(r.data.user?.id).toBe("A");
    expect(calls).toEqual(["/user"]);
  });

  test("session ended on the server: SDK removes the login and signals SIGNED_OUT", async () => {
    const { c, store, events } = client(session("A", 3600), () =>
      json(403, { code: 403, error_code: "session_not_found", msg: "x" }),
    );
    await c.initialize();
    const r = await c.getUser();
    expect(r.error?.name).toBe("AuthSessionMissingError");
    expect(store.has(KEY)).toBe(false);
    expect(events).toContain("SIGNED_OUT");
  });

  test("token rejected (bad_jwt 403): AuthApiError, login KEPT, so the app signs out itself", async () => {
    const { c, store } = client(session("A", 3600), () =>
      json(403, { code: 403, error_code: "bad_jwt", msg: "invalid JWT" }),
    );
    await c.initialize();
    const r = await c.getUser();
    expect(r.error?.name).toBe("AuthApiError");
    expect((r.error as { status?: number }).status).toBe(403);
    expect(store.has(KEY)).toBe(true);
  });

  test("network error: retryable error quickly, login kept", async () => {
    const { c, store } = client(session("A", 3600), () => "network");
    await c.initialize();
    const r = await c.getUser();
    expect(r.error?.name).toBe("AuthRetryableFetchError");
    expect(store.has(KEY)).toBe(true);
  });

  test("server 500: AuthApiError 500 (not 'ended'), login kept", async () => {
    const { c, store } = client(session("A", 3600), () => json(500, { msg: "boom" }));
    await c.initialize();
    const r = await c.getUser();
    expect((r.error as { status?: number }).status).toBe(500);
    expect(store.has(KEY)).toBe(true);
  });
});
