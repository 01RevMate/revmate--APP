import { createFileRoute } from "@tanstack/react-router";
import { seo } from "@/lib/seo";
import { normaliseResourceMake } from "@/lib/techResources";
import { TechResourcesHome } from "@/components/TechResources";
export const Route=createFileRoute("/tech/")({
  validateSearch:(search:Record<string,unknown>):{make?:string}=>{const make=normaliseResourceMake(search["make"]);return make?{make}:{}},
  head:()=>seo({title:"Tech & resources for car owners — RevMate",description:"Discover car apps, developer repositories, retrofit compatibility, EV resources and official vehicle information. Find original sources, support and limitations.",path:"/tech"}),
  component:ResourceIndex,
});

function ResourceIndex(){const {make}=Route.useSearch();return <TechResourcesHome key={make??"all"} initialMake={make??"all"}/>;}
