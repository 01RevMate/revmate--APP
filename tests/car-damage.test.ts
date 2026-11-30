import { expect, test } from "bun:test";
import { MAX_DAMAGE_MARKS, newDamageMark, readDamageMarks } from "../src/lib/carDamage";

test("damage dots stay inside the car diagram", () => {
  const mark = newDamageMark("left", -20, 140);
  expect(mark.x).toBe(3);
  expect(mark.y).toBe(97);
});

test("an advert keeps no more than 30 valid damage marks", () => {
  const marks = Array.from({ length: 31 }, (_, i) => ({ id: String(i), view: "top", x: 50, y: 50, kind: "Dent", note: "" }));
  expect(readDamageMarks(marks)).toHaveLength(MAX_DAMAGE_MARKS);
});

test("invalid damage marks are ignored", () => {
  expect(readDamageMarks([{ id: "x", view: "roof", x: 50, y: 50, kind: "Dent" }])).toEqual([]);
});