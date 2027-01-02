import {describe,test,expect} from "bun:test";
import {calculateEnergyCost,boundedNumber,LITRES_PER_UK_GALLON} from "../src/lib/runningCosts";
import {techPromoPath,techGroupPost,TECH_PROMO_TARGETS} from "../src/lib/techPromo";
import {linkCampaign,withoutTracking} from "../src/lib/campaignLabel";
import {isPublicPath} from "../src/lib/publicPaths";
describe("free energy cost calculator",()=>{
 test("imperial MPG journey, pence per litre and annual/monthly costs",()=>{
  const result=calculateEnergyCost({power:"fuel",efficiency:"40",unitPrice:"150"},"100","10000")!;
  expect(result.units).toBeCloseTo(100/40*LITRES_PER_UK_GALLON,8);
  expect(result.journey).toBeCloseTo(17.0478375,8);
  expect(result.perMile).toBeCloseTo(0.170478375,8);
  expect(result.annual).toBeCloseTo(1704.78375,8);
  expect(result.monthly).toBeCloseTo(142.0653125,8);
 });
 test("EV uses miles per kWh, not gallons; allow zero cost or mileage",()=>{
  expect(calculateEnergyCost({power:"electric",efficiency:"4",unitPrice:"25"},"100","12000")).toEqual({perMile:0.0625,journey:6.25,annual:750,monthly:62.5,units:25});
  expect(calculateEnergyCost({power:"electric",efficiency:"4",unitPrice:"0"},"100","0")?.annual).toBe(0);
  expect(calculateEnergyCost({power:"fuel",efficiency:"50",unitPrice:"150"},"0","0")?.journey).toBe(0);
 });
 test("no Infinity, bad numbers, negatives, invalid efficiency, units or out-of-range inputs",()=>{
  for(const bad of ["","-1","NaN","Infinity","1e9","0x10","abc","1,000","10001"]) expect(boundedNumber(bad,0,1000)).toBeNull();
  for(const bad of ["0","-1","","301"])expect(calculateEnergyCost({power:"fuel",efficiency:bad,unitPrice:"150"},"100","10000")).toBeNull();
  expect(calculateEnergyCost({power:"electric",efficiency:"0.01",unitPrice:"25"},"100","10000")).toBeNull();
  expect(calculateEnergyCost({power:"electric",efficiency:"25",unitPrice:"25"},"100","10000")).toBeNull();
  expect(calculateEnergyCost({power:"fuel",efficiency:"40",unitPrice:"150"},"100001","10000")).toBeNull();
 });
});
describe("group promotion",()=>{
 const campaign=(href:string)=>{const url=new URL(href,"https://revmate.co.uk");return linkCampaign(url.pathname,url.searchParams)};
 test("make and tool filters are preserved, known bounded campaign names",()=>{
  expect(techPromoPath("hub","bmw")).toBe("/tech?make=BMW");
  expect(techPromoPath("costs","BMW")).toBe("/tech?tool=running-costs&make=BMW");
  expect(techGroupPost("costs","BMW","facebook").url).toBe("https://revmate.co.uk/tech?tool=running-costs&make=BMW&via=fb");
  expect(campaign(techGroupPost("costs","BMW","facebook").url)).toBe("tech-costs-bmw");
  expect(campaign(techGroupPost("hub","Škoda","whatsapp").url)).toBe("tech-skoda");
  expect(campaign(techGroupPost("bimmer-hq","BMW","facebook").url)).toBe("tech-bimmer-hq");
  expect(withoutTracking("/tech?tool=running-costs&make=BMW&via=fb")).toBe("/tech?tool=running-costs&make=BMW");
 });
 test("all targets are known first-party share paths; no tracking of arbitrary names or input",()=>{
  for(const t of TECH_PROMO_TARGETS){const url=new URL(techGroupPost(t.id,"BMW","facebook").url);expect(url.origin).toBe("https://revmate.co.uk");expect(isPublicPath(url.pathname)).toBe(true);expect(campaign(url.href)).toMatch(/^tech(?:-[a-z0-9-]+)?$/);}
  expect(techPromoPath("https://evil.invalid","my private group")).toBe("/tech");
  expect(campaign("/tech?make=private-group&tool=other")).toBe("tech");
  expect(campaign("/tech/private-user-id")).toBe("tech");
  expect(techGroupPost("costs","BMW","instagram").text).not.toContain("https://");
  expect(techGroupPost("costs","BMW","tiktok").text).toContain("Link in bio");
  expect(techGroupPost("nbt-aacp","BMW","facebook").text).toContain("Check the publisher");
 });
});

import {splitJourneyCost} from "../src/lib/runningCosts";
test("equal trip split validates people; no division by zero or non-integer",()=>{
 expect(splitJourneyCost(27.28,"4")).toEqual({totalPence:2728,lowPence:682,highPence:682,lowCount:4,highCount:0});
 expect(splitJourneyCost(12.50,"4")).toEqual({totalPence:1250,lowPence:312,highPence:313,lowCount:2,highCount:2});
 for(let n=1;n<=20;n++){const split=splitJourneyCost(15.15,String(n))!;expect(split.lowCount*split.lowPence+split.highCount*split.highPence).toBe(split.totalPence);expect(split.lowCount+split.highCount).toBe(n);}
 expect(splitJourneyCost(0,"1")?.totalPence).toBe(0);
 for(const v of ["0","21","-1","1.5","NaN",""])expect(splitJourneyCost(10,v)).toBeNull();
 expect(splitJourneyCost(Infinity,"2")).toBeNull();
 expect(splitJourneyCost(-5,"2")).toBeNull();
});
