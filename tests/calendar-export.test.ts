import {describe,test,expect} from "bun:test";
import {allDayDates,calendarLines,escapeCalendarText} from "../src/lib/calendarText";
import { reminderCalendarFile } from "../src/lib/carCare";
import { meetCalendarFile, type CarMeet } from "../src/lib/meets";
describe("calendar safety and calendar-day correctness",()=>{
 test("CRLF, bare CR, line feeds, separators and control characters cannot inject an event property",()=>{
  const title="car\r\nATTENDEE:evil\rBEGIN:VEVENT\nEND:VEVENT,;\\\u0000";
  const safe=escapeCalendarText(title);
  expect(safe).not.toMatch(/[\r\n\u0000]/);expect(safe).toContain("\\nATTENDEE:evil\\nBEGIN:VEVENT\\nEND:VEVENT\\,\\;\\\\ ");
  const decoded=decodeURIComponent(reminderCalendarFile(title,"2027-03-28")!.split(",").slice(1).join(","));
  expect(decoded).not.toContain("\r\nATTENDEE:");expect(decoded.match(/\r\nBEGIN:VEVENT\r\n/g)).toHaveLength(1);
  expect(decoded).toContain("DTSTART;VALUE=DATE:20270328");expect(decoded).toContain("DTEND;VALUE=DATE:20270329");
 });
 test("all-day dates do not rely on local timezone; leap and month rollover, invalid reject",()=>{
  expect(allDayDates("2028-02-29")).toEqual({day:"20280229",end:"20280301"});
  expect(allDayDates("2027-10-31")).toEqual({day:"20271031",end:"20271101"});
  expect(allDayDates("2026-12-31")).toEqual({day:"20261231",end:"20270101"});
  for(const v of ["2027-02-29","2027-13-01","2027-01-99","2027-1-1","2027-01-01T00:00:00Z",""]){expect(allDayDates(v)).toBeNull();expect(reminderCalendarFile("MOT",v)).toBeNull();}
 });
 test("UTF8 folding is lossless, valid continuation, and rejects unescaped line breaks",()=>{
  const original="DESCRIPTION:"+"🏎️".repeat(50);
  const folded=calendarLines([original]);expect(folded.replace(/\r\n /g,"").replace(/\r\n$/,"")).toBe(original);
  for(const line of folded.split("\r\n"))expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
  expect(()=>calendarLines(["SUMMARY:a\r\nATTENDEE:b"])).toThrow();
 });
 test("meet export preserves description while removing raw line injection and using canonical link",()=>{
  const meet={id:"abc-test",title:"Meet\rATTENDEE:no",location_name:"Public car park",address:"Area\r\nATTENDEE:no",description:"Line 1\nLine 2",starts_at:"2027-03-28T09:00:00Z",ends_at:"2027-03-28T10:00:00Z"} as CarMeet;
  const out=meetCalendarFile(meet);
  expect(out).not.toContain("\r\nATTENDEE:");expect(out).toContain("SUMMARY:Meet\\nATTENDEE:no");expect(out).toContain("URL:https://revmate.co.uk/meets/abc-test");expect(out).toContain("DTSTART:20270328T090000Z");
 });
});
