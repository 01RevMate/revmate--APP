// Shared-device sign-out: the next person never sees or receives anything of
// the last member's; an ended login signs out properly, other errors don't.
import { describe, expect, test } from "bun:test";
import { readFileSync } from "fs";
import { execSync } from "child_process";
import {
  AuthApiError,
  AuthRetryableFetchError,
  AuthSessionMissingError,
} from "@supabase/supabase-js";
import {
  PERSONAL_KEYS,
  PUSH_RETRY_KEY,
  checkLoginAfterRejection,
  forgetPersonalStorage,
  forgetSavedLogin,
  loginEnded,
  stopPushOnThisDevice,
} from "../src/lib/signOut";

const src = (p: string) => readFileSync(`${import.meta.dir}/../${p}`, "utf8");
const mem = (init: Record<string, string> = {}) => {
  const m = new Map(Object.entries(init));
  return {
    m,
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
  };
};
const U = "00000000-0000-4000-8000-0000000000a1";

describe("is the login really over?", () => {
  test("only the auth server rejecting the login counts", () => {
    expect(
      loginEnded(new AuthApiError("Invalid Refresh Token", 400, "refresh_token_not_found")),
    ).toBe(true);
    expect(loginEnded(new AuthApiError("expired", 401, undefined))).toBe(true);
    expect(loginEnded(new AuthSessionMissingError())).toBe(true);
    expect(loginEnded(new AuthRetryableFetchError("Failed to fetch", 0))).toBe(false);
    expect(loginEnded(new AuthApiError("server error", 500, undefined))).toBe(false);
    expect(loginEnded(new Error("offline"))).toBe(false);
  });

  test("a 401 elsewhere: refresh works → stays signed in; rejected → signs out; offline → stays", async () => {
    let signedOut = 0;
    const signOut = async () => {
      signedOut++;
      return { serverConfirmed: false };
    };
    const ok = await checkLoginAfterRejection(null, U, {
      refresh: async () => ({ data: { session: {} }, error: null }),
      signOut,
    });
    expect([ok, signedOut]).toEqual(["valid", 0]);
    const offline = await checkLoginAfterRejection(null, U, {
      refresh: async () => ({
        data: { session: null },
        error: new AuthRetryableFetchError("x", 0),
      }),
      signOut,
    });
    expect([offline, signedOut]).toEqual(["unknown", 0]);
    const thrown = await checkLoginAfterRejection(null, U, {
      refresh: async () => {
        throw new Error("boom");
      },
      signOut,
    });
    expect([thrown, signedOut]).toEqual(["unknown", 0]);
    const ended = await checkLoginAfterRejection(null, U, {
      refresh: async () => ({
        data: { session: null },
        error: new AuthApiError("Invalid Refresh Token", 400, "refresh_token_not_found"),
      }),
      signOut,
    });
    expect([ended, signedOut]).toEqual(["expired", 1]);
  });
});

describe("phone notifications stop on this device", () => {
  const sub = (result: boolean | "throw" | "hang") => ({
    endpoint: "https://push.example.invalid/abc",
    unsubscribe: () =>
      result === "throw"
        ? Promise.reject(new Error("offline"))
        : result === "hang"
          ? new Promise<boolean>(() => {})
          : Promise.resolve(result),
  });

  test("row deleted while signed in, then the browser unsubscribed", async () => {
    const s = mem({ [PUSH_RETRY_KEY]: "1" });
    const deleted: string[] = [];
    const r = await stopPushOnThisDevice({
      getSub: async () => sub(true),
      deleteRow: async (e) => void deleted.push(e),
      s,
    });
    expect(r).toBe("removed");
    expect(deleted).toEqual(["https://push.example.invalid/abc"]);
    expect(s.m.has(PUSH_RETRY_KEY)).toBe(false);
  });

  test("server unreachable: still unsubscribes (send-push then deletes the dead row)", async () => {
    const r = await stopPushOnThisDevice({
      getSub: async () => sub(true),
      deleteRow: () => Promise.reject(new Error("offline")),
      s: mem(),
    });
    expect(r).toBe("removed");
  });

  test("can't unsubscribe (offline/hung): marked to retry, never blocks sign-out", async () => {
    for (const how of ["throw", "hang", false] as const) {
      const s = mem();
      const t0 = Date.now();
      const r = await stopPushOnThisDevice({
        getSub: async () => sub(how),
        deleteRow: () => new Promise(() => {}),
        s,
        timeoutMs: 50,
      });
      expect(r).toBe("pending");
      expect(s.m.get(PUSH_RETRY_KEY)).toBe("1");
      expect(Date.now() - t0).toBeLessThan(1000);
    }
  });

  test("no subscription: nothing to do", async () => {
    expect(await stopPushOnThisDevice({ getSub: async () => null, s: mem() })).toBe("none");
  });

  test("turning on for a new member replaces someone else's subscription, never takes it over", () => {
    const p = src("src/lib/push.ts");
    expect(p).toMatch(
      /if \(existing && !\(await ownsSubscription\(userId, existing\.endpoint\)\)\) \{\s*await existing\.unsubscribe\(\);/,
    );
    expect(p).toContain('.eq("user_id", userId)');
    expect(src("src/components/PushNotificationToggle.tsx")).toContain(
      "isPushEnabledOnThisDevice(userId)",
    );
    expect(src("src/components/PushNotificationPrompt.tsx")).toContain(
      "isPushEnabledOnThisDevice(userId)",
    );
  });
});

describe("personal things on this device", () => {
  test("cleared on sign-out; device settings, safety blocks and consents stay", () => {
    const keep = {
      "revmate:theme": "dark",
      "revmate:age-blocked-until": "2027",
      "revmate:ads-consent": "no",
      [`revmate:consent:${U}:ai-diagnose`]: "1",
      "revmate:knownMember": "1",
    };
    const gone = Object.fromEntries(PERSONAL_KEYS.map((k) => [k, "x"]));
    const s = mem({ ...keep, ...gone, [`revmate:business-draft:${U}`]: "{}" });
    forgetPersonalStorage(U, s);
    expect(Object.fromEntries(s.m)).toEqual(keep);
    expect(PERSONAL_KEYS).toContain("revmate:marketPlace");
    expect(PERSONAL_KEYS).toContain("revmate-pending-advert");
  });
});

describe("a server that never answers", () => {
  test("the saved login is removed so the reload starts signed out", () => {
    const s = mem({
      "sb-x-auth-token": "t",
      "sb-x-auth-token-code-verifier": "v",
      "revmate:theme": "dark",
    });
    forgetSavedLogin("sb-x-auth-token", s);
    expect(Object.fromEntries(s.m)).toEqual({ "revmate:theme": "dark" });
  });
});

describe("every sign-out goes through one place", () => {
  test("no direct supabase.auth.signOut() outside signOut.ts", () => {
    const hits = execSync(`grep -rln "auth.signOut(" src || true`, {
      cwd: `${import.meta.dir}/..`,
    })
      .toString()
      .trim()
      .split("\n")
      .filter(Boolean);
    expect(hits).toEqual(["src/lib/signOut.ts"]);
  });

  test("server sign-out has a time limit and always ends the login on this device", () => {
    const s = src("src/lib/signOut.ts");
    expect(s).toContain("within(supabase.auth.signOut(), SERVER_TIMEOUT_MS)");
    expect(s).toContain("forgetSavedLogin();");
  });

  test("any sign-out or account change drops cached pages (after cancelling requests)", () => {
    const r = src("src/routes/__root.tsx");
    expect(r).toContain("void queryClient.cancelQueries().then(() => queryClient.clear());");
    expect(r).toContain("void retryPendingPushRemoval(uid);");
  });

  test("Fix a problem checks the login after a 401 instead of guessing", () => {
    const d = src("src/routes/diagnose.tsx");
    expect(d).toMatch(
      /forgetPrivate\(\);\s*const login = await checkLoginAfterRejection\(queryClient, uid\);/,
    );
  });
});
