import { describe, expect, test } from "bun:test";
import { allowedActions, cashLabel, parseCash } from "../src/lib/swapDeals";

const base = { owner_id: "o", proposer_id: "p", owner_agreed_at: null, proposer_agreed_at: null, owner_done_at: null, proposer_done_at: null, meet_date: null };

describe("swap deal rules", () => {
  test("owner answers a new proposal; proposer can only withdraw", () => {
    expect(allowedActions({ ...base, status: "pending" }, "o")).toEqual(["accept", "counter", "decline", "withdraw"]);
    expect(allowedActions({ ...base, status: "pending" }, "p")).toEqual(["withdraw"]);
  });
  test("after a counter it is the proposer's turn", () => {
    expect(allowedActions({ ...base, status: "countered" }, "p")).toContain("accept");
    expect(allowedActions({ ...base, status: "countered" }, "o")).not.toContain("accept");
  });
  test("terms can only be agreed once a handover date is set", () => {
    expect(allowedActions({ ...base, status: "accepted" }, "o")).not.toContain("agree");
    expect(allowedActions({ ...base, status: "accepted", meet_date: "2026-12-05" }, "o")).toContain("agree");
  });
  test("outsiders get no actions and finished swaps are locked", () => {
    expect(allowedActions({ ...base, status: "pending" }, "x")).toEqual([]);
    expect(allowedActions({ ...base, status: "completed" }, "o")).toEqual([]);
  });
  test("cash reads from the right side", () => {
    expect(cashLabel(1500, "Sam", "Jo")).toBe("Sam adds £1,500");
    expect(cashLabel(-500, "Sam", "Jo")).toBe("Jo adds £500");
    expect(cashLabel(0, "Sam", "Jo")).toBe("Straight swap, no cash");
  });
  test("cash input parsing", () => {
    expect(parseCash("£1,500")).toBe(1500);
    expect(parseCash("")).toBe(0);
    expect(parseCash("abc")).toBeNull();
    expect(parseCash("2000000")).toBeNull();
  });
});
