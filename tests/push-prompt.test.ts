import { describe, expect, test } from "bun:test";
import { pushPromptDismissalKey, shouldOfferPush } from "../src/lib/pushPrompt";

const eligible = {
  signedIn: true, onboarded: true, available: true, supported: true,
  needsInstall: false, enabled: false, dismissed: false, permission: "default" as const,
};

describe("notification invitation", () => {
  test("offers notifications after signed-in onboarding", () => {
    expect(shouldOfferPush(eligible)).toBe(true);
    expect(shouldOfferPush({ ...eligible, signedIn: false })).toBe(false);
    expect(shouldOfferPush({ ...eligible, onboarded: false })).toBe(false);
  });
  test("does not nag enabled, dismissed or blocked devices", () => {
    expect(shouldOfferPush({ ...eligible, enabled: true })).toBe(false);
    expect(shouldOfferPush({ ...eligible, dismissed: true })).toBe(false);
    expect(shouldOfferPush({ ...eligible, permission: "denied" })).toBe(false);
  });
  test("offers home-screen setup on iPhone but hides unsupported browsers", () => {
    expect(shouldOfferPush({ ...eligible, supported: false, needsInstall: true })).toBe(true);
    expect(shouldOfferPush({ ...eligible, supported: false })).toBe(false);
    expect(shouldOfferPush({ ...eligible, available: false })).toBe(false);
  });
  test("keeps dismissal scoped to each member", () => {
    expect(pushPromptDismissalKey("alice")).not.toBe(pushPromptDismissalKey("bob"));
  });
});