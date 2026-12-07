import { expect, test } from "bun:test";
import { COMMUNITY_URL, COMMUNITY_WRITE_URL, parseHomeSearch } from "../src/lib/communityHome";

test("the public Community link does not change standard home defaults", () => {
  expect(parseHomeSearch({})).toEqual({});
  expect(parseHomeSearch({ view: "essentials", compose: true })).toEqual({});
  expect(parseHomeSearch({ view: "community" })).toEqual({ view: "community" });
  expect(COMMUNITY_URL).toBe("/?view=community");
});

test("only explicit write intent inside Community is recognised", () => {
  expect(parseHomeSearch({ view: "community", compose: true })).toEqual({ view: "community", compose: true });
  expect(parseHomeSearch({ view: "community", compose: "true" })).toEqual({ view: "community", compose: true });
  expect(parseHomeSearch({ view: "community", compose: "false" })).toEqual({ view: "community" });
  expect(parseHomeSearch({ view: "community", compose: "/login" })).toEqual({ view: "community" });
  expect(COMMUNITY_WRITE_URL).toBe("/?view=community&compose=true");
});
