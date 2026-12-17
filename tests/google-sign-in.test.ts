import { beforeEach, describe, expect, test } from "bun:test";

const store = new Map<string, string>();
(globalThis as { sessionStorage?: unknown }).sessionStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
};

const { googleErrorMessage, rememberAfterGoogle, takeAfterGoogle } = await import(
  "../src/lib/googleSignIn"
);

describe("after Google sign-in", () => {
  beforeEach(() => store.clear());
  test("returns to an internal path once", () => {
    rememberAfterGoogle("/sell?swap=true");
    expect(takeAfterGoogle()).toBe("/sell?swap=true");
    expect(takeAfterGoogle()).toBeUndefined();
  });
  test("ignores outside or login links", () => {
    rememberAfterGoogle("https://evil.example");
    expect(takeAfterGoogle()).toBeUndefined();
    rememberAfterGoogle("//evil.example");
    expect(takeAfterGoogle()).toBeUndefined();
    rememberAfterGoogle("/login");
    expect(takeAfterGoogle()).toBeUndefined();
  });
  test("friendly errors", () => {
    expect(googleErrorMessage("Sign in was cancelled")).toMatch(/cancelled/);
    expect(googleErrorMessage("Popup was blocked")).toMatch(/pop-ups/);
    expect(googleErrorMessage("whatever")).toMatch(/use your email/);
  });
});
