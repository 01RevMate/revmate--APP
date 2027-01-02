import {test,expect} from "bun:test";
import {BODY_STYLES,PAINTS,WHEELS,FINISHES,DEFAULT_BUILD,parseBuildCode,buildCode,budgetPence,totalBudget,emptyBudget} from "../src/lib/buildPlanner";
import {techGroupPost,techPromoPath} from "../src/lib/techPromo";
import {linkCampaign,withoutTracking} from "../src/lib/campaignLabel";
test("all 216 original design combinations round-trip, no untrusted URLs or owner data",()=>{
 const keys=new Set<string>();
 for(const body of BODY_STYLES)for(const paint of PAINTS)for(const wheels of WHEELS)for(const finish of FINISHES)for(const accent of [false,true]){
  const design={body:body.id,paint:paint.id,wheels:wheels.id,finish:finish.id,accent};const code=buildCode(design);
  expect(parseBuildCode(code)).toEqual(design);keys.add(code);
 }
 expect(keys.size).toBe(BODY_STYLES.length*PAINTS.length*WHEELS.length*FINISHES.length*2);
 for(const bad of [null,undefined,"","v2-hatch-blue-five-silver-plain","https://evil.test","v1-hatch-blue-five-silver-plain-private-data","v1-hatch-evil-five-silver-plain","<script>","x".repeat(65)])expect(parseBuildCode(bad)).toBeNull();
 expect(parseBuildCode(buildCode(DEFAULT_BUILD))).toEqual(DEFAULT_BUILD);
});
test("budget is exact pennies, empty allowed, decimals and invalid input bounded",()=>{
 expect(budgetPence("120.99")).toBe(12099);expect(budgetPence("0.1")).toBe(10);expect(budgetPence("1,200")).toBe(120000);expect(budgetPence("999,999.99")).toBe(99999999);expect(budgetPence("1,200.50")).toBe(120050);expect(budgetPence("")).toBe(0);
 for(const bad of ["-1","1.001","Infinity","1e3","9999999","NaN","0x10","1,00","12,34","1,000,000",",100","1,200.001"])expect(budgetPence(bad)).toBeNull();
 expect(totalBudget({...emptyBudget(),paint:"250.50",wheels:"400.49",labour:"100.01"})).toBe(75100);
 expect(totalBudget({...emptyBudget(),trim:"-20"})).toBeNull();
});
test("promote build planner with no design or personal-cost tracking",()=>{
 expect(techPromoPath("build","BMW")).toBe("/tech?tool=build-planner&make=BMW");
 const post=techGroupPost("build","BMW","facebook");expect(post.text).toContain("No sign-up");expect(post.text).toContain("no fitment claims");
 const url=new URL(post.url);expect(linkCampaign(url.pathname,url.searchParams)).toBe("tech-build-bmw");
 expect(linkCampaign("/tech",new URLSearchParams("tool=build-planner&design=private-data&make=BMW"))).toBe("tech-build-bmw");
 expect(withoutTracking("/tech?tool=build-planner&design="+buildCode(DEFAULT_BUILD)+"&via=fb")).toContain("design="+buildCode(DEFAULT_BUILD));
});
