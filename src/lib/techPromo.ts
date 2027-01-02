import {findTechResource,normaliseResourceMake,TECH_RESOURCES} from "@/lib/techResources";
import {promoUrl,type PromoChannel} from "@/lib/promoKit";
/** Fixed catalogue only. Never turn arbitrary group names, URLs or registrations into tracking labels. */
export const TECH_PROMO_TARGETS = [
  {id:"costs",label:"Free fuel & charging calculator"},
  {id:"hub",label:"Tech & resources"},
  {id:"build",label:"Free car build planner"},
  ...TECH_RESOURCES.map(r=>({id:r.id,label:r.title})),
] as const;
export function techPromoPath(target:string,makeValue:unknown):string {
  const make=normaliseResourceMake(makeValue);
  const search=new URLSearchParams();
  if(target==="costs")search.set("tool","running-costs");
  if(target==="build")search.set("tool","build-planner");
  if((target==="hub"||target==="costs"||target==="build")&&make)search.set("make",make);
  if(target!=="hub"&&target!=="costs"&&target!=="build"&&findTechResource(target))return "/tech/"+target;
  return "/tech"+(search.size?"?"+search.toString():"");
}
export function techGroupPost(target:string,makeValue:unknown,channel:PromoChannel) {
  const make=normaliseResourceMake(makeValue);
  const resource=findTechResource(target);
  const url=promoUrl(techPromoPath(target,make),channel);
  const link=channel==="instagram"||channel==="tiktok"?"Link in bio (or the story link)":url;
  const body=target==="build"?`Thinking about the next build? RevMate has a free 2D car concept and budget planner. Try colours and wheel looks on a generic shape, enter your own costs and share the design for ideas. No sign-up and no fitment claims. What look would you go for?`
    :target==="costs"
    ?`For anyone comparing ${make?make+" ":""}cars or wondering what a journey costs: RevMate has a free fuel and charging cost calculator. Enter your real MPG or miles/kWh, price and mileage; compare two cars and see the monthly and annual energy cost, or split a road-trip cost between people. No sign-up needed. What MPG or efficiency are you actually getting?`
    :resource
      ?`For anyone looking into ${resource.title}: we've put the original source, documented compatibility and limitations together on RevMate. Free to read. Has anyone tried it on their exact model and year? Share what worked (or didn't). Check the publisher before buying or installing.`
      :`Handy for ${make?make+" owners":"car owners"}: RevMate has free vehicle tech resources, app and source-project reviews, compatibility checklists, plus a free fuel and charging calculator. No sign-up needed to browse. What other tools have actually helped with your car?`;
  return {url,text:body+"\n\n"+link};
}
