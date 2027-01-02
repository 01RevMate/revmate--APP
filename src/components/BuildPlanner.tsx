import {useState,useId} from "react";
import {Link} from "@tanstack/react-router";
import {CarFront,Wallet,Share2,ArrowLeft,ChevronRight,RotateCcw,Info} from "lucide-react";
import {toast} from "sonner";
import {PRIMARY_ORIGIN} from "@/lib/siteDomains";
import {BODY_STYLES, PAINTS,WHEELS,FINISHES,DEFAULT_BUILD,buildCode,parseBuildCode,BUDGET_ITEMS,emptyBudget,totalBudget,budgetPence,type BuildDesign,type BuildBudget} from "@/lib/buildPlanner";

const fmt=(p:number)=>new Intl.NumberFormat("en-GB",{style:"currency",currency:"GBP"}).format(p/100);
const profiles={
 hatch:{body:"M55 164 Q65 145 111 139 L216 125 L269 66 Q292 45 337 45 L558 45 Q588 45 608 77 L637 132 Q653 149 661 172 L663 198 Q657 217 642 220 L622 220 A59 59 0 0 0 506 220 L236 220 A59 59 0 0 0 120 220 L77 220 Q50 218 47 192 Z",glass:"M231 123 L284 78 Q296 63 334 63 L555 63 Q574 63 588 83 L616 125 Z",door:"M337 127 L333 203 M466 128 L482 204",rear:"M632 135 L642 145 L650 165 L637 163",pillars:"M336 65L338 126 M464 65L470 126",handles:"M358 149H384 M480 149H504",bumper:"M55 185H91 M628 182H659",highlight:"M243 189 L501 189 M622 190 L654 180"},
 coupe:{body:"M49 171 Q58 147 108 140 L205 130 L291 65 Q317 48 352 48 L439 48 Q474 48 518 86 L565 127 L651 140 Q694 149 710 178 L709 200 Q704 218 674 220 L622 220 A59 59 0 0 0 506 220 L236 220 A59 59 0 0 0 120 220 L75 220 Q50 216 47 194 Z",glass:"M221 127 L301 79 Q321 65 351 65 L439 65 Q465 65 493 91 L539 125 Z",door:"M228 128 L245 202 M451 128 L469 203",rear:"M560 132 L594 151 L646 155 L650 143",pillars:"M433 65L451 126",handles:"M412 149H438",bumper:"M55 185H91 M671 182H704",highlight:"M243 189 L501 189 M629 190 L692 180"},
 estate:{body:"M50 170 Q63 143 110 140 L207 128 L269 65 Q288 46 331 46 L563 46 Q601 46 621 77 L660 135 Q694 149 707 178 L709 201 Q702 218 674 220 L622 220 A59 59 0 0 0 506 220 L236 220 A59 59 0 0 0 120 220 L74 220 Q49 216 47 194 Z",glass:"M228 125 L282 79 Q297 64 333 64 L556 64 Q585 65 600 88 L627 124 Z",door:"M333 128 L331 204 M463 127 L474 204 M558 128 L581 158",rear:"M647 133 L659 152 L682 156 L682 143",pillars:"M336 65L338 126 M464 65L470 126 M554 65L564 126",handles:"M358 149H384 M480 149H504",bumper:"M55 185H91 M671 182H704",highlight:"M243 189 L501 189 M629 190 L692 180"},
} as const;
function CarPreview({design}:{design:BuildDesign}) {
 const id=useId().replace(/:/g,"");
 const paint=PAINTS.find(p=>p.id===design.paint)!;
 const wheel=WHEELS.find(w=>w.id===design.wheels)!;
 const finish=FINISHES.find(f=>f.id===design.finish)!;
 const profile=profiles[design.body];const body=BODY_STYLES.find(x=>x.id===design.body)!;
 return <svg viewBox="0 0 760 300" role="img" aria-label={`Illustrative ${body.label}, ${paint.label} paint, ${wheel.label} ${finish.label} wheels${design.accent?", side stripe":""}. Not a real vehicle or fitment guide.`} className="w-full" xmlns="http://www.w3.org/2000/svg">
  <defs><linearGradient id={id+"paint"} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={paint.hex}/><stop offset="0.48" stopColor={paint.hex}/><stop offset="1" stopColor={paint.hex} stopOpacity=".72"/></linearGradient><linearGradient id={id+"glass"} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#a9c5d8"/><stop offset=".95" stopColor="#28384d"/></linearGradient></defs>
  <rect width="760" height="300" rx="22" fill="#141d2a"/>
  <path d="M24 248H736" stroke="#64748b" strokeOpacity=".25" strokeWidth="2"/>
  <ellipse cx="380" cy="242" rx="334" ry="15" fill="#000" opacity=".4"/>
  <path d={profile.body} fill={`url(#${id}paint)`} stroke="#0b101b" strokeWidth="4" strokeLinejoin="round"/>
  <path d={profile.glass} fill={`url(#${id}glass)`} stroke="#1a2735" strokeWidth="5" strokeLinejoin="round"/>
  <path d={profile.pillars} stroke="#182335" strokeWidth="5"/>
  <path d={"M238 135 Q415 143 565 132 M79 177 L114 169 "+profile.highlight} fill="none" stroke="#fff" strokeOpacity=".18" strokeWidth="3"/>
  <path d={profile.door} fill="none" stroke="#182334" strokeOpacity=".8" strokeWidth="2"/>
  <path d={profile.handles} data-testid="door-handles" stroke="#dce4ed" strokeOpacity=".8" strokeWidth="4" strokeLinecap="round"/>
  <path d="M73 151 L122 144 L137 154 L103 165 L63 166Z" fill="#d9f4ff" stroke="#a6c4d2" strokeWidth="1.5"/>
  <path d={profile.rear+" Z"} fill="#ed4d50" stroke="#962b40" strokeWidth="2"/>
  <path d={profile.bumper} stroke="#202b39" strokeWidth="8" strokeLinecap="round"/>
  {design.accent&&<path d="M244 169 L514 160 L528 172 L245 181Z" fill={design.paint==="white"?"#334155":"#f8fafc"} opacity=".9" data-testid="side-stripe"/>}
  {[178,564].map(cx=><g key={cx} transform={`translate(${cx} 216)`}><circle r="55" fill="#0b111b" stroke="#000" strokeWidth="4"/><circle r="44" fill={finish.hex} stroke="#0b111b" strokeWidth="3"/><circle r="35" fill="#283140"/>
   {Array.from({length:wheel.spokes},(_,i)=><path key={i} d={wheel.id==="aero"?"M-9 -6 L-22 -32 L-8 -40 L9 -8Z":"M-6 -4 L-10 -37 L4 -41 L8 -3Z"} fill={finish.hex} stroke="#141d2a" strokeWidth="1.5" transform={`rotate(${i*360/wheel.spokes})`}/>)}
   <circle r="10" fill={finish.hex} stroke="#141d2a" strokeWidth="2"/><circle r="3" fill="#141d2a"/></g>)}
  <text x="380" y="284" textAnchor="middle" fill="#cbd5e1" fontSize="18" fontFamily="sans-serif">ORIGINAL GENERIC CONCEPT · NOT FITMENT ADVICE</text>
 </svg>;
}
function Options<T extends string>({label,values,value,set}:{label:string;values:readonly {id:T;label:string;hex?:string}[];value:T;set:(value:T)=>void}) {
 return <fieldset className="mt-4 min-w-0"><legend className="text-sm font-semibold">{label}</legend><div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">{values.map(v=><button key={v.id} type="button" aria-pressed={v.id===value} onClick={()=>set(v.id)} className={`flex min-h-11 min-w-0 items-center justify-center gap-2 rounded-lg border px-2 py-2 text-xs font-semibold focus-visible:ring-2 focus-visible:ring-primary ${value===v.id?"border-primary bg-primary/10":"border-border bg-background"}`}>{v.hex&&<span aria-hidden className="size-4 shrink-0 rounded-full border border-border" style={{backgroundColor:v.hex}}/>}{v.label}</button>)}</div></fieldset>;
}
export function BuildPlanner({initialCode,make}:{initialCode?:string;make?:string}) {
 const [design,setDesign]=useState<BuildDesign>(()=>parseBuildCode(initialCode)??DEFAULT_BUILD);
 const [invalidLink,setInvalidLink]=useState(Boolean(initialCode&&!parseBuildCode(initialCode)));
 const [budget,setBudget]=useState<BuildBudget>(emptyBudget);
 const [limit,setLimit]=useState("");
 const [panel,setPanel]=useState<"body"|"paint"|"wheels"|"details">("body");
 const total=totalBudget(budget),cap=budgetPence(limit);
 const hasLimit=limit.trim()!==""&&cap!==null;
 const description=[BODY_STYLES.find(x=>x.id===design.body)!.label,PAINTS.find(x=>x.id===design.paint)!.label,WHEELS.find(x=>x.id===design.wheels)!.label+" wheels",FINISHES.find(x=>x.id===design.finish)!.label+(design.accent?", side stripe":"")].join(" · ");
 const shareUrl=PRIMARY_ORIGIN+"/tech?tool=build-planner&design="+buildCode(design);
 async function copy(value:string,label:string){try{await navigator.clipboard.writeText(value);toast.success(label+" copied")}catch{toast.error("Couldn't copy. The design link is shown below.")}}
 function copyBudget(){if(total===null||cap===null)return;const rows=BUDGET_ITEMS.filter(x=>budget[x.id].trim()!=="").map(x=>x.label+": "+fmt(budgetPence(budget[x.id])!));void copy(["My RevMate concept: "+description,...rows,"My estimated cost: "+fmt(total)+(hasLimit?" / budget "+fmt(cap):""),"Illustrative concept, not vehicle fitment or price advice.",shareUrl].join("\n"),"Build summary")}
 return <main className="mx-auto max-w-4xl px-4 pb-12 pt-4 sm:px-6">
  <Link to="/tech" search={make?{make}:{}} className="mb-3 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary"><ArrowLeft className="size-4" aria-hidden/>Tech & resources</Link>
  <header className="flex items-start gap-3"><span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary"><CarFront className="size-6" aria-hidden/></span><div className="min-w-0"><p className="text-xs font-semibold uppercase tracking-wide text-primary">Free owner tool</p><h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Build planner</h1><p className="mt-1 text-sm text-muted-foreground">Try out a look, plan your spending and share your concept. No account needed.</p></div></header>
  <section className="mt-4 overflow-hidden rounded-2xl border border-border bg-card p-3 sm:p-4">{invalidLink&&<p role="status" className="mb-2 rounded-lg bg-muted p-2 text-sm">That design link is unavailable. The default concept is shown instead. <button type="button" className="font-semibold underline" onClick={()=>setInvalidLink(false)}>Dismiss</button></p>}<CarPreview design={design}/><div className="mt-2 flex items-start justify-between gap-2"><p className="text-xs leading-relaxed text-muted-foreground" aria-live="polite">{description}</p><button type="button" onClick={()=>{setDesign(DEFAULT_BUILD);setInvalidLink(false)}} className="inline-flex min-h-11 shrink-0 items-center gap-1 text-xs font-semibold text-primary"><RotateCcw className="size-4" aria-hidden/>Reset look</button></div>
    <p className="mt-1 flex items-start gap-2 rounded-lg bg-muted/60 p-2 text-xs leading-relaxed text-muted-foreground"><Info className="mt-0.5 size-4 shrink-0" aria-hidden/>An original 2D concept, not an exact car model, fitment, safety or road legality advice. Check actual parts, insurer requirements and professional advice before modifying a real vehicle.</p>
    <div role="group" aria-label="Customise your concept" className="mt-3 grid grid-cols-4 gap-1 rounded-xl bg-muted p-1">{(["body","paint","wheels","details"] as const).map(tab=><button key={tab} type="button" aria-label={tab[0]!.toUpperCase()+tab.slice(1)} aria-pressed={panel===tab} onClick={()=>setPanel(tab)} className={`min-h-11 rounded-lg px-1 text-xs font-semibold capitalize ${panel===tab?"bg-background shadow-sm":"text-muted-foreground"}`}>{tab}</button>)}</div>
    {panel==="body"&&<Options label="Body style" values={BODY_STYLES} value={design.body} set={body=>setDesign({...design,body})}/>}
    {panel==="paint"&&<Options label="Paint colour" values={PAINTS} value={design.paint} set={paint=>setDesign({...design,paint})}/>}
    {panel==="wheels"&&<Options label="Wheel design" values={WHEELS} value={design.wheels} set={wheels=>setDesign({...design,wheels})}/>}
    {panel==="details"&&<><Options label="Wheel finish" values={FINISHES} value={design.finish} set={finish=>setDesign({...design,finish})}/><label className="mt-3 flex min-h-11 items-center gap-3 text-sm font-medium"><input type="checkbox" checked={design.accent} onChange={e=>setDesign({...design,accent:e.target.checked})} className="size-5 accent-primary"/>Add a side stripe</label></>}
    <button type="button" onClick={()=>void copy(shareUrl,"Design link")} className="mt-2 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground"><Share2 className="size-4" aria-hidden/>Copy design link</button><p className="mt-2 break-all text-xs text-muted-foreground">The link restores your look only; no budget, account or vehicle info: {shareUrl}</p>
  </section>
  <section className="mt-4 rounded-2xl border border-border bg-card p-4" aria-label="Modification budget"><h2 className="flex items-center gap-2 font-semibold"><Wallet className="size-5 text-primary" aria-hidden/>Plan your budget</h2><p className="mt-1 text-xs text-muted-foreground">Your own estimates in pounds. Leave empty if not planned. No live quotes.</p><div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
    {BUDGET_ITEMS.map(item=><label key={item.id} className="min-w-0 space-y-1"><span className="block text-sm font-medium">{item.label}</span><div className="flex min-h-11 items-center gap-2 rounded-xl border border-input bg-background px-3"><span className="text-muted-foreground">£</span><input type="text" inputMode="decimal" maxLength={10} value={budget[item.id]} placeholder="0.00" onChange={e=>setBudget({...budget,[item.id]:e.target.value})} className="min-w-0 flex-1 bg-transparent py-2 text-base tabular-nums outline-none" aria-invalid={budgetPence(budget[item.id])===null}/></div></label>)}
    <label className="space-y-1"><span className="block text-sm font-medium">Your target budget (optional)</span><div className="flex min-h-11 items-center gap-2 rounded-xl border border-input bg-background px-3"><span className="text-muted-foreground">£</span><input type="text" inputMode="decimal" maxLength={10} value={limit} placeholder="0.00" onChange={e=>setLimit(e.target.value)} className="min-w-0 flex-1 bg-transparent py-2 text-base outline-none" aria-invalid={cap===null}/></div></label>
  </div>
  <div className="mt-4 rounded-xl bg-muted/70 p-3" aria-live="polite">{total===null||cap===null?<p className="text-sm text-destructive">Enter non-negative pounds, e.g. 1,200.50, with up to two decimal places.</p>:<><p className="text-xs text-muted-foreground">Estimated build total</p><p className="text-2xl font-bold tabular-nums">{fmt(total)}</p>{hasLimit&&<p className="mt-1 text-sm font-medium">{total<=cap?fmt(cap-total)+" left in budget":fmt(total-cap)+" over budget"}</p>}</>}</div>
  <div className="mt-3 flex flex-wrap gap-2"><button type="button" disabled={total===null||cap===null} onClick={copyBudget} className="min-h-11 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-40">Copy build summary</button><button type="button" onClick={()=>{setBudget(emptyBudget());setLimit("")}} className="min-h-11 rounded-xl border border-border px-4 text-sm font-semibold">Clear costs</button></div><p className="mt-2 text-xs text-muted-foreground">Costs stay on this screen unless you choose to copy them. This is not a saved garage build.</p></section>
  <div className="mt-4 divide-y divide-border rounded-2xl border border-border bg-card px-4"><Link to="/garage" className="flex min-h-12 items-center justify-between gap-2 text-sm font-semibold">Log real mods in My Garage <ChevronRight className="size-4 text-muted-foreground" aria-hidden/></Link><Link to="/groups" search={make?{q:make}:{}} className="flex min-h-12 items-center justify-between gap-2 text-sm font-semibold">Discuss your idea with {make?make+" ":""}owners <ChevronRight className="size-4 text-muted-foreground" aria-hidden/></Link></div>
 </main>;
}
