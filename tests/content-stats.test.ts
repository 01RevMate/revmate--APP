import { describe, expect, test } from "bun:test";
import { compactCount, sharedLinkTarget, totalShares } from "../src/lib/contentStats";

const ID = "0f8fad5b-d9cb-469f-a165-70867728950e";

describe("sharedLinkTarget", () => {
  test("finds adverts and posts", () => {
    expect(sharedLinkTarget(`/marketplace/${ID}`)).toEqual({ kind: "listing", id: ID });
    expect(sharedLinkTarget(`/posts/${ID}/`)).toEqual({ kind: "post", id: ID });
  });
  test("ignores other pages", () => {
    expect(sharedLinkTarget("/marketplace")).toBeNull();
    expect(sharedLinkTarget(`/marketplace/${ID}/edit`)).toBeNull();
    expect(sharedLinkTarget("/posts/not-an-id")).toBeNull();
    expect(sharedLinkTarget("/sell-free")).toBeNull();
  });
});

describe("totalShares", () => {
  test("adds the owner's own shares, null before the SQL", () => {
    expect(totalShares(null)).toBeNull();
    expect(totalShares({})).toBeNull();
    expect(totalShares({ shares: 2, own_shares: 1 })).toBe(3);
  });
});

describe("compactCount", () => {
  test("keeps tiles short", () => {
    expect(compactCount(7)).toBe("7");
    expect(compactCount(1234)).toBe("1,234");
    expect(compactCount(12_300)).toBe("12.3k");
    expect(compactCount(250_000)).toBe("250k");
    expect(compactCount(1_200_000)).toBe("1.2m");
  });
});
