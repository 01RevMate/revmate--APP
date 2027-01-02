import { createFileRoute, notFound } from "@tanstack/react-router";
import { seo } from "@/lib/seo";
import { findTechResource } from "@/lib/techResources";
import { TechResourceDetail } from "@/components/TechResources";
export const Route=createFileRoute("/tech/$resourceId")({
  loader:({params})=>{ const resource=findTechResource(params.resourceId); if(!resource) throw notFound(); return {resource}; },
  head:({loaderData})=>loaderData?seo({title:loaderData.resource.title+" — RevMate Tech & resources",description:loaderData.resource.summary,path:"/tech/"+loaderData.resource.id,image:"/og-tech.png"}):seo({title:"Resource not found — RevMate",description:"Explore RevMate's technology resources.",noindex:true}),
  component:ResourcePage,
});
function ResourcePage(){ const {resource}=Route.useLoaderData(); return <TechResourceDetail resource={resource}/>; }
