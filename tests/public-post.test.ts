import { describe, expect, it } from "bun:test";
import { isPublicReadablePost } from "../src/lib/publicPost";

describe("shared sale and swap posts", () => {
  const advert = { category: "for_sale", audience: "public", group_id: null, listings: { status: "active" } };
  it("lets visitors read active sale and swap advert posts", () => {
    expect(isPublicReadablePost(advert)).toBe(true);
  });
  it("keeps friends-only advert posts private", () => {
    expect(isPublicReadablePost({ ...advert, audience: "friends" })).toBe(false);
  });
  it("keeps group advert posts behind their existing access checks", () => {
    expect(isPublicReadablePost({ ...advert, group_id: "private-group" })).toBe(false);
  });
  it("does not open removed adverts or missing database rows", () => {
    expect(isPublicReadablePost({ ...advert, listings: { status: "sold" } })).toBe(false);
    expect(isPublicReadablePost({ ...advert, listings: null })).toBe(false);
    expect(isPublicReadablePost(null)).toBe(false);
  });
  it("preserves public fault reading", () => {
    expect(isPublicReadablePost({ audience: "public", group_id: null, issue_status: "resolved" })).toBe(true);
  });
  it("does not open unrelated member discussions", () => {
    expect(isPublicReadablePost({ ...advert, category: "discussion" })).toBe(false);
  });
});