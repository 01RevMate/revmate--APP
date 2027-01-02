import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, BookOpen, CheckCircle2, ChevronLeft, ChevronRight, Code2, ExternalLink, Globe2, Info, PlugZap, Search, Share2, Smartphone, Wrench, type LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { FeedbackDialog } from "@/components/FeedbackDialog";
import { filterTechResources, RESOURCE_CATEGORIES, RESOURCE_MAKES, techResourceUrl, type ResourceCategory, type TechResource } from "@/lib/techResources";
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
export function TechResourcesHome({initialMake="all"}:{initialMake?:string}) {
  const [feedbackOpen,setFeedbackOpen]=useState(false);
  const [query,setQuery]=useState("");
  const [category,setCategory]=useState<ResourceCategory|"all">("all");
  const [make,setMake]=useState(initialMake);
  const resources=filterTechResources(query,category,make);
  return <main className="mx-auto max-w-4xl px-4 pb-10 pt-5 sm:px-6">
    <header className="rounded-3xl border border-border bg-card p-4 sm:p-6">
      <div className="flex items-center gap-3"><div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary"><Globe2 className="size-6" aria-hidden /></div><div className="min-w-0"><p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">RevMate • Discover</p><h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Tech & resources</h1></div></div>
      <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground">Car apps, source projects, retrofits and reliable information. Check what fits your car.</p>
      <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground"><CheckCircle2 className="size-4 shrink-0 text-emerald-600" aria-hidden /> Publisher sources checked, not safety audited</p>
    </header>
    <section aria-label="Find a resource" className="mt-5 space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row">
        <label className="flex min-h-12 flex-1 items-center gap-2 rounded-xl border border-input bg-background px-3">
          <Search className="size-5 shrink-0 text-muted-foreground" aria-hidden /><span className="sr-only">Search resources</span>
          <input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search apps, code, brands or tools" className="min-w-0 flex-1 bg-transparent py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring" type="search"/>
        </label>
        <label className="flex min-h-12 items-center gap-2 rounded-xl border border-input bg-background px-3 text-sm"><span className="shrink-0 text-muted-foreground">Make</span><select aria-label="Filter by car make" value={make} onChange={e=>setMake(e.target.value)} className="min-w-0 flex-1 bg-background py-2 font-medium sm:min-w-32">
          <option value="all">All cars</option>{RESOURCE_MAKES.map(m=><option key={m} value={m}>{m}</option>)}</select>
        </label>
      </div>
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0" role="group" aria-label="Resource category">
        {([["all","All resources"],...Object.entries(RESOURCE_CATEGORIES)] as [ResourceCategory|"all",string][]).map(([key,label])=><button key={key} type="button" aria-pressed={category===key} onClick={()=>setCategory(key)} className={`min-h-11 shrink-0 whitespace-nowrap rounded-full border px-3.5 text-sm font-medium transition-colors ${category===key?"border-primary bg-primary text-primary-foreground":"border-border bg-card hover:bg-accent"}`}>{label}</button>)}
      </div>
      <p className="text-xs text-muted-foreground" aria-live="polite">{resources.length} {resources.length===1?"resource":"resources"} · source information, not paid rankings. {make!=="all"&&"General resources are included; fitment is not guaranteed."}</p>
    </section>
    <div className="mt-3 grid gap-3 sm:grid-cols-2">
      {resources.map(resource=><Link to="/tech/$resourceId" params={{resourceId:resource.id}} key={resource.id} className="group flex min-w-0 items-start gap-3 rounded-2xl border border-border bg-card p-4 transition-colors hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <ResourceIcon category={resource.category}/><div className="min-w-0 flex-1">
          <p className="mb-1 text-xs font-medium text-muted-foreground">{RESOURCE_CATEGORIES[resource.category]}</p>
          <h2 className="font-semibold leading-tight">{resource.title}</h2><p className="mt-1 text-sm leading-snug text-muted-foreground">{resource.summary}</p>
          <div className="mt-3"><Status resource={resource}/></div>
        </div><ChevronRight className="mt-1 size-4 shrink-0 text-muted-foreground" aria-hidden/>
      </Link>)}
    </div>
    {resources.length===0&&<div className="mt-8 rounded-2xl border border-border bg-card p-6 text-center"><h2 className="font-semibold">No matching resources</h2><p className="mt-1 text-sm text-muted-foreground">Try a different search or clear the filters.</p><button type="button" className="mt-3 min-h-11 rounded-xl bg-primary px-4 font-medium text-primary-foreground" onClick={()=>{setQuery("");setCategory("all");setMake("all")}}>Clear filters</button></div>}
    <aside className="mt-6 rounded-2xl border border-border bg-card p-5"><h2 className="font-semibold">Real experiences beat guesswork</h2><p className="mt-1 text-sm text-muted-foreground">Know something that works on your car? Share the exact model, year, app or release, what you tried and the result in a relevant owner group. Don't post private vehicle details or unsupported download links.</p><Link to="/groups" className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary">Explore RevMate groups <ChevronRight className="size-4" aria-hidden/></Link><button type="button" onClick={()=>setFeedbackOpen(true)} className="ml-4 inline-flex min-h-11 items-center text-sm font-semibold text-primary">Suggest a resource</button><FeedbackDialog open={feedbackOpen} onOpenChange={setFeedbackOpen}/></aside>
  </main>;
}
export function TechResourceDetail({resource}:{resource:TechResource}) {
  const [feedbackOpen,setFeedbackOpen]=useState(false);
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
    <header className="rounded-3xl border border-border bg-card p-5 sm:p-7">
      <div className="flex items-start gap-3"><ResourceIcon category={resource.category}/><div className="min-w-0 flex-1">
        <p className="text-xs font-medium text-muted-foreground">{RESOURCE_CATEGORIES[resource.category]}</p><h1 className="mt-1 text-2xl font-bold tracking-tight">{resource.title}</h1><p className="mt-1 text-sm text-muted-foreground">{resource.publisher}</p>
      </div><button type="button" onClick={()=>void share()} aria-label="Share resource" title="Share resource" className="flex size-11 shrink-0 items-center justify-center rounded-full border border-border hover:bg-accent"><Share2 className="size-5" aria-hidden/></button></div>
      <p className="mt-4 text-sm leading-relaxed">{resource.summary}</p><div className="mt-3 flex flex-wrap items-center gap-2"><Status resource={resource}/><span className="text-xs text-muted-foreground">Source checked {dateLabel(resource.checked)}</span></div>
    </header>
    <section className="mt-4 space-y-4 rounded-2xl border border-border bg-card p-5">
      <div><h2 className="text-sm font-semibold">Compatibility</h2><p className="mt-1 text-sm text-muted-foreground">{resource.compatibility}</p></div>
      <div><h2 className="text-sm font-semibold">RevMate source review</h2><p className="mt-1 text-sm leading-relaxed">{resource.review}</p></div>
      {resource.licence&&<div><h2 className="text-sm font-semibold">Licence & usage</h2><p className="mt-1 text-sm text-muted-foreground">{resource.licence}</p></div>}
      <div className="rounded-xl bg-muted/70 p-3"><h2 className="flex items-center gap-2 text-sm font-semibold"><Info className="size-4 shrink-0 text-muted-foreground" aria-hidden/> Before you use it</h2><p className="mt-1 text-sm leading-relaxed text-muted-foreground">{resource.caution}</p></div>
      <p className="text-xs leading-relaxed text-muted-foreground">This is an independent editorial reference to the publisher, not a security audit, personal recommendation, verified vehicle test or commercial partnership. Availability can change.</p>
    </section>
    <section className="mt-4 rounded-2xl border border-border bg-card p-5">
      <h2 className="font-semibold">Official source & support</h2><p className="mt-1 text-xs text-muted-foreground">Opens the publisher's website. RevMate does not host or run third-party code.</p>
      <div className="mt-3 divide-y divide-border">{resource.links.map(link=><a key={link.url} href={link.url} target="_blank" rel="noopener noreferrer" className="flex min-h-12 items-center gap-3 py-2 text-sm font-semibold text-primary hover:underline"><ExternalLink className="size-4 shrink-0" aria-hidden/><span className="min-w-0 flex-1">{link.label}<span className="block break-all text-xs font-normal text-muted-foreground">{new URL(link.url).hostname}</span></span><ArrowUpRight className="size-4 shrink-0" aria-hidden/></a>)}</div>
    </section>
    <aside className="mt-4 rounded-2xl border border-border bg-card p-5"><h2 className="font-semibold">Discuss with car owners</h2><p className="mt-1 text-sm text-muted-foreground">Share your own experience, or ask whether it works with your exact vehicle. Member reviews are not available yet.</p><div className="mt-3 flex flex-wrap gap-3"><Link to="/groups" search={groupMake?{q:groupMake}:{}} className="inline-flex min-h-11 items-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground">Find {groupMake?groupMake+" ":""}owner groups</Link><Link to="/businesses" className="inline-flex min-h-11 items-center rounded-xl border border-border px-4 text-sm font-semibold">Find a specialist</Link></div><button type="button" className="mt-3 flex min-h-11 items-center text-sm font-semibold text-primary" onClick={()=>setFeedbackOpen(true)}>Report outdated or incorrect information</button><FeedbackDialog open={feedbackOpen} onOpenChange={setFeedbackOpen}/><p className="mt-3 break-all text-xs text-muted-foreground">{techResourceUrl(resource.id)}</p></aside>
  </main>;
}
