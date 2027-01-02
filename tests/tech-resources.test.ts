import {describe,test,expect} from "bun:test";
import {TECH_RESOURCES, RESOURCE_CATEGORIES, filterTechResources,normaliseResourceMake,findTechResource, techResourceUrl} from "../src/lib/techResources";
import {isPublicPath} from "../src/lib/publicPaths";
import {pageArea} from "../src/lib/siteAnalytics";
import {areaName} from "../src/lib/adminAnalytics";
describe("curated tech resources",()=>{
 test("each card has unique safe URL and real check date, evidence, limits and licence for repositories",()=>{
  expect(TECH_RESOURCES.length).toBeGreaterThanOrEqual(12);
  expect(new Set(TECH_RESOURCES.map(r=>r.id)).size).toBe(TECH_RESOURCES.length);
  for (const r of TECH_RESOURCES) {
   expect(r.id).toMatch(/^[a-z0-9-]+$/);
   expect(r.checked).toMatch(/^2027-01-02$/);
   expect(r.review.length).toBeGreaterThan(20);expect(r.caution.length).toBeGreaterThan(20);expect(r.compatibility.length).toBeGreaterThan(15);
   expect(r.category in RESOURCE_CATEGORIES).toBe(true);expect(r.links.length).toBeGreaterThan(0);
   if (r.category==="repositories"){expect(r.status).toBe("Experimental");expect(r.licence).toBeTruthy()}
   for(const l of r.links){const u=new URL(l.url);expect(u.protocol).toBe("https:");expect(u.username+u.password).toBe("");expect(u.search).toBe("");expect(u.pathname).not.toMatch(/\.(zip|exe|dmg|bin|apk)$/i);}
   expect(techResourceUrl(r.id)).toBe("https://revmate.co.uk/tech/"+r.id);expect(isPublicPath("/tech/"+r.id)).toBe(true);
  }
 });
 test("filters by keyword, category, make and no results",()=>{
  expect(filterTechResources(" bmw  carplay ","repositories","BMW").map(r=>r.id)).toContain("nbt-aacp");
  expect(filterTechResources("","repositories","Volvo").map(r=>r.id)).toEqual(["ovms"]);
  expect(filterTechResources("battery","ev","all").map(r=>r.id)).toEqual(["clearwatt","aviloo"]);
  expect(filterTechResources("unknownbogus","all","all")).toEqual([]);
  expect(filterTechResources("","all","all")).toHaveLength(TECH_RESOURCES.length);
  expect(normaliseResourceMake("bmw")).toBe("BMW");expect(normaliseResourceMake(" VOLVO ")).toBe("Volvo");expect(normaliseResourceMake("https://evil.invalid")).toBeUndefined();
 });
 test("does not turn invalid resource IDs into links or broaden private routes",()=>{
  for(const value of [null,undefined,"__proto__","../messages","https://evil.invalid"]){expect(findTechResource(value)).toBeUndefined()}
  expect(techResourceUrl("../messages")).toBe("https://revmate.co.uk/tech");
  expect(isPublicPath("/tech/")).toBe(true);expect(isPublicPath("/tech/mot-history/edit")).toBe(false);
  expect(isPublicPath("/messages/private")).toBe(false);expect(isPublicPath("/groups/private")).toBe(false);
  expect(pageArea("/tech/nbt-aacp")).toBe("tech");expect(areaName("tech")).toBe("Tech & resources");
 });
});
