import { beforeEach, describe, expect, test } from "bun:test";

const store = new Map<string, string>();
(globalThis as { sessionStorage?: unknown }).sessionStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
};

const { googleErrorMessage, googleSignInPending, parseOAuthReturn, rememberAfterGoogle, takeAfterGoogle } =
  await import(
  "../src/lib/googleSignIn"
);

describe("after Google sign-in", () => {
  beforeEach(() => store.clear());
  test("returns to an internal path once", () => {
    rememberAfterGoogle("/sell?swap=true");
    expect(takeAfterGoogle()).toBe("/sell?swap=true");
    expect(takeAfterGoogle()).toBeUndefined();
  });
  test("outside or login links fall back to Home", () => {
    rememberAfterGoogle("https://evil.example");
    expect(takeAfterGoogle()).toBe("/");
    rememberAfterGoogle("//evil.example");
    expect(takeAfterGoogle()).toBe("/");
    rememberAfterGoogle("/login");
    expect(takeAfterGoogle()).toBe("/");
  });
  test("pending only between leaving and coming back", () => {
    expect(googleSignInPending()).toBe(false);
    rememberAfterGoogle(undefined);
    expect(googleSignInPending()).toBe(true);
    takeAfterGoogle();
    expect(googleSignInPending()).toBe(false);
  });
  test("reads what comes back on the address", () => {
    expect(parseOAuthReturn("#access_token=a&refresh_token=r&expires_in=3600", "")).toEqual({
      kind: "tokens",
      access_token: "a",
      refresh_token: "r",
    });
    expect(parseOAuthReturn("", "?error=access_denied&error_description=User+cancelled")).toEqual({
      kind: "error",
      message: "User cancelled",
    });
    expect(parseOAuthReturn("", "?via=fb")).toBeNull();
    expect(parseOAuthReturn("#access_token=a", "")).toBeNull();
  });
  test("friendly errors", () => {
    expect(googleErrorMessage("Sign in was cancelled")).toMatch(/cancelled/);
    expect(googleErrorMessage("Popup was blocked")).toMatch(/pop-ups/);
    expect(googleErrorMessage("provider %27google%27 is not supported")).toMatch(/switched on/);
    expect(googleErrorMessage("whatever")).toMatch(/use your email/);
  });
});
