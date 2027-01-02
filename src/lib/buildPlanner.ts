/** Original generic silhouette choices. Share codes contain only these enums, never vehicle or owner details. */
export const BODY_STYLES = [{id:"hatch",label:"Hatchback"},{id:"coupe",label:"Coupé"},{id:"estate",label:"Estate"}] as const;
export const PAINTS = [
  {id:"graphite",label:"Graphite",hex:"#526074"},{id:"white",label:"Ice white",hex:"#e5e7eb"},
  {id:"blue",label:"Deep blue",hex:"#3265b3"},{id:"green",label:"Forest green",hex:"#2d7060"},
  {id:"copper",label:"Copper",hex:"#b86a43"},{id:"red",label:"Ruby red",hex:"#a8354b"},
] as const;
export const WHEELS = [{id:"five",label:"Five-spoke",spokes:5},{id:"mesh",label:"Mesh",spokes:10},{id:"aero",label:"Aero",spokes:3}] as const;
export const FINISHES = [{id:"silver",label:"Silver",hex:"#cbd5e1"},{id:"dark",label:"Dark",hex:"#535a6a"}] as const;
export type BuildDesign={body:typeof BODY_STYLES[number]["id"];paint:typeof PAINTS[number]["id"];wheels:typeof WHEELS[number]["id"];finish:typeof FINISHES[number]["id"];accent:boolean};
export const DEFAULT_BUILD:BuildDesign={body:"hatch",paint:"blue",wheels:"five",finish:"silver",accent:false};
export function buildCode(d:BuildDesign):string {return ["v1",d.body,d.paint,d.wheels,d.finish,d.accent?"stripe":"plain"].join("-");}
export function parseBuildCode(value:unknown):BuildDesign|null {
 if(typeof value!=="string"||value.length>64)return null;
 const a=value.split("-");
 if(a.length!==6||a[0]!=="v1")return null;
 const body=BODY_STYLES.find(x=>x.id===a[1]),paint=PAINTS.find(x=>x.id===a[2]),wheels=WHEELS.find(x=>x.id===a[3]),finish=FINISHES.find(x=>x.id===a[4]);
 if(!body||!paint||!wheels||!finish||!(a[5]==="stripe"||a[5]==="plain"))return null;
 return {body:body.id,paint:paint.id,wheels:wheels.id,finish:finish.id,accent:a[5]==="stripe"};
}
export const BUDGET_ITEMS=[{id:"paint",label:"Paint / wrap"},{id:"wheels",label:"Wheels / tyres"},{id:"trim",label:"Cosmetic trim"},{id:"labour",label:"Fitting / labour"},{id:"other",label:"Other costs"}] as const;
export type BudgetId=typeof BUDGET_ITEMS[number]["id"];
export type BuildBudget=Record<BudgetId,string>;
export const emptyBudget=():BuildBudget=>({paint:"",wheels:"",trim:"",labour:"",other:""});
/** Accept pounds/pence, optional blank cost, exact integer pennies and safe range. */
export function budgetPence(value:string):number|null {
 const v=value.trim();
 if(v==="")return 0;
 if(!/^(?:\d{1,6}|\d{1,3},\d{3})(?:\.\d{1,2})?$/.test(v))return null;
 const [whole,decimal=""]=v.replace(/,/g,"").split(".");
 return Number(whole)*100+Number(decimal.padEnd(2,"0"));
}
export function totalBudget(b:BuildBudget):number|null {
 let total=0;
 for(const item of BUDGET_ITEMS){const p=budgetPence(b[item.id]);if(p===null)return null;total+=p;}
 return total;
}
