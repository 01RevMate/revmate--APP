import {describe,test,expect} from "bun:test";
import {getFitmentChecklist,toggleComparison,RESOURCE_CATEGORIES,type ResourceCategory} from "../src/lib/techResources";
describe("tech hub tools",()=>{
 test("comparison is unique, bounded and only allows known source IDs",()=>{
  const a=toggleComparison([],"bimmercode");
  expect(a).toEqual(["bimmercode"]);expect(toggleComparison(a,"bimmercode")).toEqual([]);
  const b=toggleComparison(a,"car-scanner");const c=toggleComparison(b,"obdeleven");
  expect(c).toHaveLength(3);expect(toggleComparison(c,"nbt-aacp")).toEqual(c);
  expect(toggleComparison(c,"car-scanner")).toEqual(["bimmercode","obdeleven"]);
  expect(toggleComparison(["invalid","bimmercode","bimmercode"],"../messages")).toEqual(["bimmercode"]);
  expect(a).toEqual(["bimmercode"]);
 });
 test("each category has meaningful unique local checklist items",()=>{
  for(const category of Object.keys(RESOURCE_CATEGORIES) as ResourceCategory[]){
   const items=getFitmentChecklist(category);
   expect(items.length).toBeGreaterThanOrEqual(3);expect(new Set(items).size).toBe(items.length);
   expect(items.every(item=>item.length>10)).toBeTrue();
  }
  expect(getFitmentChecklist("retrofits").some(s=>s.includes("head unit"))).toBeTrue();
  expect(getFitmentChecklist("apps").some(s=>s.includes("adapter"))).toBeTrue();
 });
});
