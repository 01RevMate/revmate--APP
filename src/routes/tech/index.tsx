import { createFileRoute } from "@tanstack/react-router";
import { seo } from "@/lib/seo";
import { normaliseResourceMake } from "@/lib/techResources";
import { BuildPlanner } from "@/components/BuildPlanner";
import {parseBuildCode,buildCode} from "@/lib/buildPlanner";
import { RunningCostCalculator } from "@/components/RunningCostCalculator";
import { TechResourcesHome } from "@/components/TechResources";
export const Route=createFileRoute("/tech/")({
  validateSearch:(search:Record<string,unknown>):{make?:string;tool?:"running-costs"|"build-planner";design?:string}=>{const make=normaliseResourceMake(search["make"]);const tool=search["tool"]==="running-costs"||search["tool"]==="build-planner"?search["tool"]:undefined;const design=tool==="build-planner"?parseBuildCode(search["design"]):null;return {...(make?{make}:{}),...(tool?{tool}:{}),...(design?{design:buildCode(design)}:tool==="build-planner"&&search["design"]!==undefined?{design:"invalid"}:{})}},
  head:()=>seo({title:"Tech & resources for car owners — RevMate",description:"Free fuel and charging cost calculator, car build planner, car apps, code projects, retrofit compatibility, EV tools and official vehicle checks.",path:"/tech",image:"/og-tech.png"}),
  component:ResourceIndex,
});

function ResourceIndex(){const {make,tool,design}=Route.useSearch();if(tool==="build-planner")return <BuildPlanner key={(make??"all")+":"+(design??"default")} {...(make?{make}:{})} {...(design?{initialCode:design}:{})}/>;if(tool==="running-costs")return <RunningCostCalculator key={make??"all"} {...(make?{make}:{})}/>;return <TechResourcesHome key={make??"all"} initialMake={make??"all"}/>;}
