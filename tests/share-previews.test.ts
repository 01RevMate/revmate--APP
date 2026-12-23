import { describe, expect, test } from "bun:test";
import { existsSync } from "node:fs";
import { PROMO_LINKS, promoUrl } from "@/lib/promoKit";
import { CAMPAIGNS, campaignImage } from "@/lib/campaigns";

const inPublic = (p: string) => existsSync(`public${p}`);

describe("every promotion link has its own preview card", () => {
  test("Promote quick links point at a card that exists", () => {
    for (const link of PROMO_LINKS) expect(inPublic(link.image)).toBe(true);
  });
  test("every /go campaign has a card, and unknown ones get the app card", () => {
    for (const c of CAMPAIGNS) expect(inPublic(campaignImage(c.slug))).toBe(true);
    expect(campaignImage("tiktok")).toBe("/og-app.png");
  });
  test("links carry the channel code once and keep filters", () => {
    expect(promoUrl("/marketplace?type=car&swaps=true", "facebook")).toBe(
      "https://revmate.co.uk/marketplace?type=car&swaps=true&via=fb",
    );
    expect(promoUrl("/swap-free", "tiktok")).toBe("https://revmate.co.uk/swap-free?via=tt");
  });
});

import {
  CHALLENGE_IDEAS,
  challengeImage,
  challengeCampaign,
  cleanChallengeTag,
} from "@/lib/challengeLinks";
import { linkCampaign } from "@/lib/campaignLabel";
import { parseHomeSearch } from "@/lib/communityHome";
import { isPublicPath } from "@/lib/publicPaths";

describe("challenge links", () => {
  test("every ready-made challenge has its own card; others get the general one", () => {
    for (const c of CHALLENGE_IDEAS) {
      expect(cleanChallengeTag(c.tag)).toBe(c.tag);
      expect(inPublic(challengeImage(c.tag))).toBe(true);
    }
    expect(challengeImage("mynewone")).toBe("/og-challenge.png");
    expect(inPublic("/og-challenge.png")).toBe(true);
  });
  test("guests can open them and they count as ch-<tag>", () => {
    expect(isPublicPath("/c/stancesunday")).toBe(true);
    expect(linkCampaign("/c/stancesunday", new URLSearchParams("via=fb"))).toBe("ch-stancesunday");
    expect(challengeCampaign("stancesunday")).toBe("ch-stancesunday");
  });
  test("Post your car opens the post box with the hashtag, bad tags are dropped", () => {
    expect(parseHomeSearch({ view: "community", compose: "true", tag: "StanceSunday" })).toEqual({
      view: "community",
      compose: true,
      tag: "stancesunday",
    });
    expect(parseHomeSearch({ view: "community", compose: "true", tag: "<x>" })).toEqual({
      view: "community",
      compose: true,
    });
    expect(cleanChallengeTag("#Night Shots")).toBe(null);
  });
});

import { isInvitePath } from "@/lib/invitePages";

test("invite links hide the app menus for guests; normal pages keep them", () => {
  for (const p of ["/c/stancesunday", "/go/parts", "/i/someone", "/swap-free", "/sell-free/"])
    expect(isInvitePath(p)).toBe(true);
  for (const p of ["/", "/marketplace", "/go", "/c/a/b", "/swaps"])
    expect(isInvitePath(p)).toBe(false);
});
