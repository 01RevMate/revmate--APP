import { describe, expect, test } from "bun:test";
import { END_CHOICES, END_REASON_LABEL, endChoicesFor } from "../src/lib/endReasons";

describe("advert end reasons", () => {
  test("swapped only shows for car adverts open to swaps", () => {
    const ids = (l: { type: string; open_to_swaps: boolean }) => endChoicesFor(l).map((c) => c.id);
    expect(ids({ type: "car", open_to_swaps: true })).toContain("swapped");
    expect(ids({ type: "car", open_to_swaps: false })).not.toContain("swapped");
    expect(ids({ type: "part", open_to_swaps: true })).not.toContain("swapped");
  });

  test("keeping-the-car reasons never move the car out of the garage", () => {
    for (const id of ["keeping", "break", "no_interest", "time_wasters"]) {
      const c = END_CHOICES.find((x) => x.id === id)!;
      expect(c.status).toBe("withdrawn");
      expect(c.swapped).toBeFalsy();
    }
  });

  test("sold and swapped keep their old meaning", () => {
    const by = (id: string) => END_CHOICES.find((x) => x.id === id)!;
    expect(by("sold_revmate").status).toBe("sold_revmate");
    expect(by("sold_elsewhere").status).toBe("sold_elsewhere");
    expect(by("swapped")).toMatchObject({ status: "other", swapped: true });
    expect(by("other")).toMatchObject({ status: "other", note: true });
  });

  test("every reason matches the database list and has a label", () => {
    const sqlReasons = [
      "sold_revmate",
      "sold_elsewhere",
      "swapped",
      "keeping",
      "break",
      "no_interest",
      "time_wasters",
      "other",
    ];
    expect(END_CHOICES.map((c) => c.id).sort()).toEqual([...sqlReasons].sort());
    for (const id of sqlReasons) expect(END_REASON_LABEL[id as never]).toBeTruthy();
  });
});
