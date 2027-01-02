import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, BookOpen, CheckCircle2, ChevronLeft, ChevronRight, Code2, ExternalLink, Globe2, Info, PlugZap, Search, Share2, Smartphone, Wrench, Scale, Handshake, Stethoscope, ListChecks, CarFront, Calculator, Fuel, X, type LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { FeedbackDialog } from "@/components/FeedbackDialog";
import { filterTechResources, RESOURCE_CATEGORIES, RESOURCE_MAKES, TECH_RESOURCES, techResourceUrl, getFitmentChecklist, toggleComparison, type ResourceCategory, type TechResource } from "@/lib/techResources";
const icons: Record<ResourceCategory, LucideIcon> = {
  repositories:Code2, apps:Smartphone, retrofits:Wrench, ownership:BookOpen, ev:PlugZap,
};
const TONES: Record<ResourceCategory,string> = {
  repositories:"bg-violet-500/12 text-violet-600 dark:text-violet-300",
  apps:"bg-sky-500/12 text-sky-600 dark:text-sky-300",
  retrofits:"bg-orange-500/12 text-orange-600 dark:text-orange-300",
  ownership:"bg-emerald-500/12 text-emerald-700 dark:text-emerald-300",
  ev:"bg-teal-500/12 text-teal-600 dark:text-teal-300",
};
const dateLabel=(date:string)=>new Intl.DateTimeFormat("en-GB",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"}).format(new Date(date+"T00:00:00Z"));
function ResourceIcon({category}:{category:ResourceCategory}) {
  const Icon=icons[category];
  return <span className={`flex size-12 shrink-0 items-center justify-center rounded-2xl ${TONES[category]}`}><Icon className="size-6" aria-hidden /></span>;
}
function Status({resource}:{resource:TechResource}) {
  return <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${resource.status==="Experimental"?"bg-amber-500/10 text-amber-800 dark:text-amber-300":"bg-muted text-muted-foreground"}`}>
    {resource.status==="Experimental"?<Info className="size-3.5" aria-hidden />:<CheckCircle2 className="size-3.5" aria-hidden />}{resource.status}
  </span>;
}
const CATEGORY_LABELS: Record<ResourceCategory,string> = {
  repositories:"Code projects", apps:"Apps & coding", retrofits:"Retrofits",
  ownership:"Vehicle checks", ev:"EV & hybrid"
};
const CATEGORY_HINTS: Record<ResourceCategory,string> = {
  repositories:"Source & releases", apps:"Diagnostics", retrofits:"CarPlay & iDrive",
  ownership:"MOT & recalls", ev:"Battery & charging"
};
type FeedbackPurpose = "resource" | "collaboration" | "correction";
function Collaboration({onClick}:{onClick:()=>void}) {
  return <section className="mt-4 rounded-xl border border-border bg-card p-3">
    <button type="button" onClick={onClick} aria-label="Work with RevMate" className="flex min-h-11 w-full items-center gap-3 text-left"><span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><Handshake className="size-5" aria-hidden/></span><span className="min-w-0 flex-1"><span className="block text-sm font-semibold">Work with RevMate</span><span className="block text-xs leading-snug text-muted-foreground">Developers & creators · listings, guides & joint features</span></span><ChevronRight className="size-5 shrink-0 text-primary" aria-hidden/></button>
  </section>;
}
function Comparison({ids,onRemove,onClear}:{ids:readonly string[];onRemove:(id:string)=>void;onClear:()=>void}) {
  const selected=ids.map(id=>TECH_RESOURCES.find(r=>r.id===id)).filter((r):r is TechResource=>!!r);
  if (!selected.length) return null;
  return <section aria-label="Resource comparison" className="mt-4 rounded-2xl border border-primary/30 bg-card p-4">
    <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="flex items-center gap-2 font-semibold"><Scale className="size-4 text-primary" aria-hidden/>Compare resources ({selected.length}/3)</h2><button className="min-h-11 px-2 text-sm font-semibold text-primary" onClick={onClear} type="button">Clear comparison</button></div>
    <p className="text-xs text-muted-foreground">{selected.length<2?"Select another listing to compare.":"Compare documented requirements and limitations, not a fitment result or ranking."}</p>
    <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {selected.map(r=><article key={r.id} className="min-w-0 rounded-xl border border-border p-3">
        <div className="flex items-center justify-between gap-2"><h3 className="min-w-0 text-sm font-semibold">{r.title}</h3><button type="button" aria-label={"Remove "+r.title+" from comparison"} onClick={()=>onRemove(r.id)} className="flex size-11 shrink-0 items-center justify-center rounded-lg hover:bg-muted"><X className="size-4" aria-hidden/></button></div>
        <Status resource={r}/><dl className="mt-3 space-y-2 text-xs leading-relaxed"><dt className="font-semibold">Requirements</dt><dd className="text-muted-foreground">{r.compatibility}</dd><dt className="font-semibold">Limitations</dt><dd className="text-muted-foreground">{r.caution}</dd></dl>
        <Link to="/tech/$resourceId" params={{resourceId:r.id}} className="mt-2 inline-flex min-h-11 items-center text-sm font-semibold text-primary">View full review <ChevronRight className="size-4" aria-hidden/></Link>
      </article>)}
    </div>
  </section>
}
export function TechResourcesHome({initialMake="all"}:{initialMake?:string}) {
  const [feedback,setFeedback]=useState<FeedbackPurpose|null>(null);
  const [query,setQuery]=useState("");
  const [category,setCategory]=useState<ResourceCategory|"all">("all");
  const [make,setMake]=useState(initialMake);
  const [compare,setCompare]=useState<string[]>([]);
  const [showCompare,setShowCompare]=useState(false);
  const resources=filterTechResources(query,category,make);
  const comparing=compare.length>0;
  function chooseCategory(value:ResourceCategory|"all") {setCategory(value);setQuery("");}
  return <main className="mx-auto max-w-5xl px-4 pb-10 pt-4 sm:px-6">
    <header className="flex items-center justify-between gap-3">
      <div className="min-w-0"><p className="text-xs font-semibold uppercase tracking-wider text-primary">RevMate • Discover</p><h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Tech & resources</h1><p className="mt-1 text-sm text-muted-foreground">Find the right tech for your car.</p></div>
      <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary"><Globe2 className="size-6" aria-hidden/></span>
    </header>
    <Link to="/tech" search={{tool:"running-costs",...(make!=="all"?{make}:{})}} className="mt-4 flex min-h-16 items-center gap-3 rounded-xl border border-primary/25 bg-primary/5 p-3"><span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><Calculator className="size-5" aria-hidden/></span><span className="min-w-0 flex-1"><span className="block font-semibold">Free fuel & charging cost calculator</span><span className="block text-xs text-muted-foreground">Compare two cars · per journey, month and year</span></span><ChevronRight className="size-5 shrink-0 text-primary" aria-hidden/></Link>
    <Link to="/tech" search={{tool:"build-planner",...(make!=="all"?{make}:{})}} className="mt-2 flex min-h-16 items-center gap-3 rounded-xl border border-border bg-card p-3"><span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><CarFront className="size-5" aria-hidden/></span><span className="min-w-0 flex-1"><span className="block font-semibold">Free car build planner</span><span className="block text-xs text-muted-foreground">Visualise a generic look, plan your budget</span></span><ChevronRight className="size-5 shrink-0 text-primary" aria-hidden/></Link>
    <section aria-label="Find a resource" className="mt-4">
      <div className="flex gap-2">
        <label className="flex min-h-12 min-w-0 flex-1 items-center gap-2 rounded-xl border border-input bg-card px-3">
          <Search className="size-5 shrink-0 text-muted-foreground" aria-hidden/><span className="sr-only">Search resources</span>
          <input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search tech…" className="min-w-0 flex-1 bg-transparent py-2 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring" type="search"/>
        </label>
        <label className="flex min-h-12 max-w-[42%] items-center gap-1 rounded-xl border border-input bg-card px-2 text-sm"><CarFront className="size-4 shrink-0 text-muted-foreground" aria-hidden/><select aria-label="Filter by car make" value={make} onChange={e=>setMake(e.target.value)} className="min-w-0 max-w-full bg-card py-2 font-medium text-base"><option value="all">All cars</option>{RESOURCE_MAKES.map(m=><option key={m} value={m}>{m}</option>)}</select></label>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6" role="group" aria-label="Resource category">
        <button type="button" aria-pressed={category==="all"} onClick={()=>chooseCategory("all")} className={`flex min-h-[64px] min-w-0 items-center gap-2 rounded-xl border p-2.5 text-left transition-colors sm:flex-col sm:items-start ${category==="all"?"border-primary bg-primary/10":"border-border bg-card hover:bg-accent/40"}`}><Globe2 className="size-5 shrink-0 text-primary" aria-hidden/><span className="min-w-0"><span className="block text-sm font-semibold">All resources</span><span className="block text-[11px] leading-snug text-muted-foreground">{TECH_RESOURCES.length} listings</span></span></button>
        {(Object.entries(RESOURCE_CATEGORIES) as [ResourceCategory,string][]).map(([key,label])=>{const Icon=icons[key];return <button key={key} type="button" aria-label={label} aria-pressed={category===key} onClick={()=>chooseCategory(key)} className={`flex min-h-[64px] min-w-0 items-center gap-2 rounded-xl border p-2.5 text-left transition-colors sm:flex-col sm:items-start ${category===key?"border-primary bg-primary/10":"border-border bg-card hover:bg-accent/40"}`}><Icon className="size-5 shrink-0 text-primary" aria-hidden/><span className="min-w-0"><span className="block text-sm font-semibold leading-tight">{CATEGORY_LABELS[key]}</span><span className="mt-0.5 block text-[11px] leading-snug text-muted-foreground">{CATEGORY_HINTS[key]}</span></span></button>})}
      </div>
    </section>
    <section aria-label="RevMate tools" className="mt-5"><div className="flex items-center justify-between gap-2"><h2 className="text-sm font-bold">Built-in tools</h2><span className="text-xs text-muted-foreground">Use RevMate</span></div>
      <div className="mt-2 grid grid-cols-2 gap-px overflow-hidden bg-border sm:grid-cols-4 rounded-xl border border-border bg-card">
        <Link to="/diagnose" className="flex min-h-14 min-w-0 flex-col items-center justify-center gap-1 px-1 py-2 text-center text-xs font-semibold bg-card hover:bg-accent/40"><Stethoscope className="size-5 text-primary" aria-hidden/>Fault Finder</Link>
        <Link to="/fuel-prices" className="flex min-h-14 min-w-0 flex-col items-center justify-center gap-1 px-1 py-2 text-center text-xs font-semibold bg-card hover:bg-accent/40"><Fuel className="size-5 text-primary" aria-hidden/>Fuel prices</Link>
        <Link to="/ev-chargers" className="flex min-h-14 min-w-0 flex-col items-center justify-center gap-1 px-1 py-2 text-center text-xs font-semibold bg-card hover:bg-accent/40"><PlugZap className="size-5 text-primary" aria-hidden/>EV chargers</Link>
        <Link to="/businesses" className="flex min-h-14 min-w-0 flex-col items-center justify-center gap-1 px-1 py-2 text-center text-xs font-semibold bg-card hover:bg-accent/40"><Wrench className="size-5 text-primary" aria-hidden/>Specialists</Link>
      </div>
    </section>
    <Link to="/tech/$resourceId" params={{resourceId:"mot-history"}} className="mt-2 flex min-h-11 items-center justify-between gap-2 rounded-xl border border-border bg-card px-3 text-sm font-semibold"><span className="flex min-w-0 items-center gap-2"><BookOpen className="size-4 shrink-0 text-primary" aria-hidden/>Official MOT & recall checks</span><ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden/></Link>
    <Collaboration onClick={()=>setFeedback("collaboration")}/>
    {comparing&&<div className="mt-4 flex items-center justify-between gap-2 rounded-xl border border-primary/30 bg-card px-3 py-1"><span className="text-sm font-semibold">{compare.length}/3 selected</span><button aria-expanded={showCompare} type="button" className="min-h-11 text-sm font-semibold text-primary" onClick={()=>setShowCompare(v=>!v)}>{showCompare?"Hide comparison":"View comparison"}</button></div>}
    {showCompare&&<div id="tech-comparison" className="scroll-mt-24"><Comparison ids={compare} onRemove={id=>setCompare(prev=>prev.filter(x=>x!==id))} onClear={()=>{setCompare([]);setShowCompare(false)}}/></div>}
    <section aria-label="Resource listings" className="mt-5">
      <div className="flex items-center justify-between gap-2"><h2 className="text-lg font-bold tracking-tight">{category==="all"?"Explore resources":RESOURCE_CATEGORIES[category]}</h2><span aria-live="polite" className="shrink-0 text-xs font-medium text-muted-foreground">{resources.length} {resources.length===1?"resource":"resources"}</span></div>
      <p className="mt-1 flex items-start gap-1.5 text-xs leading-snug text-muted-foreground"><CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-emerald-600" aria-hidden/>Publisher sources checked, not safety audited. {make!=="all"?"General resources included; fitment not guaranteed.":"No paid rankings."}</p>
      <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
        {resources.map(resource=>{const selected=compare.includes(resource.id);return <article key={resource.id} className="min-w-0 overflow-hidden rounded-2xl border border-border bg-card">
          <Link to="/tech/$resourceId" params={{resourceId:resource.id}} className="flex min-w-0 items-start gap-3 p-3.5 transition-colors hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring">
            <ResourceIcon category={resource.category}/><div className="min-w-0 flex-1"><p className="text-[11px] font-medium text-muted-foreground">{resource.publisher}</p><h3 className="mt-0.5 font-semibold leading-tight">{resource.title}</h3><p className="mt-1 text-sm leading-snug text-muted-foreground">{resource.summary}</p><div className="mt-2"><Status resource={resource}/></div></div><ChevronRight className="mt-1 size-4 shrink-0 text-muted-foreground" aria-hidden/>
          </Link><div className="flex items-center justify-between gap-2 border-t border-border px-3">
            <span className="min-w-0 truncate text-xs text-muted-foreground">{RESOURCE_CATEGORIES[resource.category]}</span>{selected&&<button type="button" className="min-h-11 shrink-0 text-xs font-semibold text-primary" onClick={()=>{setShowCompare(true);requestAnimationFrame(()=>document.getElementById("tech-comparison")?.scrollIntoView({block:"start"}))}}>View comparison</button>}<button type="button" aria-label={(selected?"Remove ":"Compare ")+resource.title} aria-pressed={selected} disabled={!selected&&compare.length>=3} onClick={()=>setCompare(prev=>toggleComparison(prev,resource.id))} className={`inline-flex min-h-11 shrink-0 items-center gap-1.5 text-xs font-semibold disabled:opacity-40 ${selected?"text-primary":"text-muted-foreground"}`}><Scale className="size-4" aria-hidden/>{selected?"Selected":"Compare"}</button>
          </div>
        </article>})}
      </div>
      {resources.length===0&&<div className="mt-4 rounded-2xl border border-border bg-card p-6 text-center"><h3 className="font-semibold">No matching resources</h3><p className="mt-1 text-sm text-muted-foreground">Try a different search or clear the filters.</p><button type="button" className="mt-3 min-h-11 rounded-xl bg-primary px-4 font-medium text-primary-foreground" onClick={()=>{setQuery("");setCategory("all");setMake("all")}}>Clear filters</button></div>}
      {comparing&&<p className="mt-2 text-xs text-muted-foreground">Your comparison stays on this screen only.</p>}
    </section>
    <aside className="mt-6 rounded-2xl border border-border bg-card p-4"><h2 className="font-semibold">Real experiences beat guesswork</h2><p className="mt-1 text-sm text-muted-foreground">Share the exact car, app or release, what you tried and the result in your owner group. Keep private details private.</p><div className="mt-2 flex flex-wrap gap-x-4"><Link to="/groups" search={make==="all"?{}:{q:make}} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary">Explore {make==="all"?"RevMate":make} groups <ChevronRight className="size-4" aria-hidden/></Link><button type="button" onClick={()=>setFeedback("resource")} className="inline-flex min-h-11 items-center text-sm font-semibold text-primary">Suggest a resource</button></div></aside>
    {feedback&&<FeedbackDialog key={feedback} open onOpenChange={open=>{if(!open)setFeedback(null)}} purpose={feedback}/>}
  </main>;
}
function FitmentChecklist({resource}:{resource:TechResource}) {
  const items=getFitmentChecklist(resource.category);
  const [checked,setChecked]=useState<string[]>([]);
  return <section className="mt-4 rounded-2xl border border-border bg-card p-4"><div className="flex items-center justify-between gap-2"><h2 className="flex items-center gap-2 font-semibold"><ListChecks className="size-5 text-primary" aria-hidden/>Things to check first</h2><span className="shrink-0 text-xs tabular-nums text-muted-foreground" aria-live="polite">{checked.length}/{items.length}</span></div>
    <p className="mt-1 text-xs text-muted-foreground">Personal checklist only. Ticking items does not verify compatibility.</p>
    <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden><div className="h-full rounded-full bg-primary transition-all" style={{width:(checked.length/items.length*100)+"%"}}/></div>
    <div className="mt-2 divide-y divide-border">{items.map(item=><label key={item} className="flex min-h-11 cursor-pointer items-center gap-3 py-2 text-sm"><input type="checkbox" checked={checked.includes(item)} onChange={e=>setChecked(prev=>e.target.checked?[...prev,item]:prev.filter(x=>x!==item))} className="size-5 shrink-0 accent-primary"/><span>{item}</span></label>)}</div>
    {checked.length===items.length&&<p className="mt-2 text-xs text-muted-foreground">Checklist complete. Confirm the exact fit with the publisher or specialist before proceeding.</p>}
  </section>
}
export function TechResourceDetail({resource}:{resource:TechResource}) {
  const [feedback,setFeedback]=useState<FeedbackPurpose|null>(null);
  const groupMake=resource.makes.length===1?resource.makes[0]:undefined;
  async function share() {
    const url=techResourceUrl(resource.id);
    if (typeof navigator!=="undefined" && typeof navigator.share==="function") {
      try { await navigator.share({title:resource.title+" on RevMate",url}); return; }
      catch (err) { if (err instanceof Error && err.name==="AbortError") return; }
    }
    try { await navigator.clipboard.writeText(url); toast.success("Resource link copied"); }
    catch { toast.error("Couldn't copy the link. Use the address shown below."); }
  }
  return <main className="mx-auto max-w-2xl px-4 pb-10 pt-5 sm:px-6">
    <Link to="/tech" className="app-own-back mb-4 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary"><ChevronLeft className="size-5" aria-hidden/> All resources</Link>
    <header className="rounded-2xl border border-border bg-card p-4 sm:p-6">
      <div className="flex items-start gap-3"><ResourceIcon category={resource.category}/><div className="min-w-0 flex-1">
        <p className="text-xs font-medium text-muted-foreground">{RESOURCE_CATEGORIES[resource.category]}</p><h1 className="mt-1 text-2xl font-bold tracking-tight">{resource.title}</h1><p className="mt-1 text-sm text-muted-foreground">{resource.publisher}</p>
      </div><button type="button" onClick={()=>void share()} aria-label="Share resource" title="Share resource" className="flex size-11 shrink-0 items-center justify-center rounded-full border border-border hover:bg-accent"><Share2 className="size-5" aria-hidden/></button></div>
      <p className="mt-4 text-sm leading-relaxed">{resource.summary}</p><div className="mt-3 flex flex-wrap items-center gap-2"><Status resource={resource}/><span className="text-xs text-muted-foreground">Source checked {dateLabel(resource.checked)}</span></div>
    </header>
    <section className="mt-4 space-y-4 rounded-2xl border border-border bg-card p-4">
      <div><h2 className="text-sm font-semibold">Compatibility</h2><p className="mt-1 text-sm text-muted-foreground">{resource.compatibility}</p></div>
      <div><h2 className="text-sm font-semibold">RevMate source review</h2><p className="mt-1 text-sm leading-relaxed">{resource.review}</p></div>
      {resource.licence&&<div><h2 className="text-sm font-semibold">Licence & usage</h2><p className="mt-1 text-sm text-muted-foreground">{resource.licence}</p></div>}
      <div className="rounded-xl bg-muted/70 p-3"><h2 className="flex items-center gap-2 text-sm font-semibold"><Info className="size-4 shrink-0 text-muted-foreground" aria-hidden/> Before you use it</h2><p className="mt-1 text-sm leading-relaxed text-muted-foreground">{resource.caution}</p></div>
      <p className="text-xs leading-relaxed text-muted-foreground">This is an independent editorial reference to the publisher, not a security audit, personal recommendation, verified vehicle test or commercial partnership. Availability can change.</p>
    </section>
    <FitmentChecklist key={resource.id} resource={resource}/>
    <section className="mt-4 rounded-2xl border border-border bg-card p-4">
      <h2 className="font-semibold">Official source & support</h2><p className="mt-1 text-xs text-muted-foreground">Opens the publisher's website. RevMate does not host or run third-party code.</p>
      <div className="mt-3 divide-y divide-border">{resource.links.map(link=><a key={link.url} href={link.url} target="_blank" rel="noopener noreferrer" className="flex min-h-12 items-center gap-3 py-2 text-sm font-semibold text-primary hover:underline"><ExternalLink className="size-4 shrink-0" aria-hidden/><span className="min-w-0 flex-1">{link.label}<span className="block break-all text-xs font-normal text-muted-foreground">{new URL(link.url).hostname}</span></span><ArrowUpRight className="size-4 shrink-0" aria-hidden/></a>)}</div>
    </section>
    <aside className="mt-4 rounded-2xl border border-border bg-card p-5"><h2 className="font-semibold">Discuss with car owners</h2><p className="mt-1 text-sm text-muted-foreground">Share your own experience, or ask whether it works with your exact vehicle. Member reviews are not available yet.</p><div className="mt-3 flex flex-wrap gap-3"><Link to="/groups" search={groupMake?{q:groupMake}:{}} className="inline-flex min-h-11 items-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground">Find {groupMake?groupMake+" ":""}owner groups</Link><Link to="/businesses" className="inline-flex min-h-11 items-center rounded-xl border border-border px-4 text-sm font-semibold">Find a specialist</Link></div><button type="button" className="mt-3 flex min-h-11 items-center text-sm font-semibold text-primary" onClick={()=>setFeedback("correction")}>Report outdated or incorrect information</button><p className="mt-3 break-all text-xs text-muted-foreground">{techResourceUrl(resource.id)}</p></aside>
    <Collaboration onClick={()=>setFeedback("collaboration")}/>
    {feedback&&<FeedbackDialog key={feedback+resource.id} open onOpenChange={open=>{if(!open)setFeedback(null)}} purpose={feedback} resourceTitle={resource.title}/>}
  </main>;
}
