import { describe, expect, it } from "bun:test";
import { shouldShowGuestBanner, shouldShowGuestWelcome } from "../src/lib/guestWelcome";

describe("welcome for people without an account", () => {
  it("greets a visitor who hasn't chosen yet", () => {
    expect(shouldShowGuestWelcome({ signedIn: false, dismissed: false, hasViewParam: false })).toBe(
      true,
    );
  });
  it("stays away once a visitor chose to have a look", () => {
    expect(shouldShowGuestWelcome({ signedIn: false, dismissed: true, hasViewParam: false })).toBe(
      false,
    );
  });
  it("is never shown to members", () => {
    expect(shouldShowGuestWelcome({ signedIn: true, dismissed: false, hasViewParam: false })).toBe(
      false,
    );
  });
  it("lets a link to a named Home view open that view", () => {
    expect(shouldShowGuestWelcome({ signedIn: false, dismissed: false, hasViewParam: true })).toBe(
      false,
    );
  });
});

describe("guest banner on shared links", () => {
  const guest = {
    signedIn: false,
    authLoading: false,
    welcomeDismissed: false,
    bannerClosed: false,
  };
  it("shows on a shared advert, post or car", () => {
    expect(shouldShowGuestBanner({ ...guest, pathname: "/marketplace/abc" })).toBe(true);
    expect(shouldShowGuestBanner({ ...guest, pathname: "/posts/abc" })).toBe(true);
    expect(shouldShowGuestBanner({ ...guest, pathname: "/cars/bmw" })).toBe(true);
  });
  it("is never shown to members or while sign-in is still being checked", () => {
    expect(shouldShowGuestBanner({ ...guest, signedIn: true, pathname: "/swaps" })).toBe(false);
    expect(shouldShowGuestBanner({ ...guest, authLoading: true, pathname: "/swaps" })).toBe(false);
  });
  it("stays closed once hidden", () => {
    expect(shouldShowGuestBanner({ ...guest, bannerClosed: true, pathname: "/swaps" })).toBe(false);
  });
  it("doesn't sit on top of the welcome or the sign-in pages", () => {
    expect(shouldShowGuestBanner({ ...guest, pathname: "/" })).toBe(false);
    expect(shouldShowGuestBanner({ ...guest, pathname: "/signup" })).toBe(false);
    expect(shouldShowGuestBanner({ ...guest, pathname: "/login" })).toBe(false);
    expect(shouldShowGuestBanner({ ...guest, pathname: "/legal/privacy" })).toBe(false);
  });
  it("keeps a way to join on Home after the welcome is dismissed", () => {
    expect(shouldShowGuestBanner({ ...guest, welcomeDismissed: true, pathname: "/" })).toBe(true);
  });
});
