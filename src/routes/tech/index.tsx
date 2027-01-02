import { createFileRoute } from "@tanstack/react-router";
import { seo } from "@/lib/seo";
import { normaliseResourceMake } from "@/lib/techResources";
import { RunningCostCalculator } from "@/components/RunningCostCalculator";
import { TechResourcesHome } from "@/components/TechResources";
export const Route=createFileRoute("/tech/")({
  validateSearch:(search:Record<string,unknown>):{make?:string;tool?:"running-costs"}=>{const make=normaliseResourceMake(search["make"]);return {...(make?{make}:{}),...(search["tool"]==="running-costs"?{tool:"running-costs" as const}:{})}},
  head:()=>seo({title:"Tech & resources for car owners — RevMate",description:"Free fuel and charging cost calculator, car apps, code projects, retrofit compatibility, EV tools and official vehicle checks.",path:"/tech",image:"/og-tech.png"}),
  component:ResourceIndex,
});

function ResourceIndex(){const {make,tool}=Route.useSearch();if(tool==="running-costs")return <RunningCostCalculator key={make??"all"} {...(make?{make}:{})}/>;return <TechResourcesHome key={make??"all"} initialMake={make??"all"}/>;}
