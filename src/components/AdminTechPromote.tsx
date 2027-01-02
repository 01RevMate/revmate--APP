import {useState} from "react";
import {Check,Copy,ExternalLink,Share2,Calculator} from "lucide-react";
import {RESOURCE_MAKES} from "@/lib/techResources";
import {TECH_PROMO_TARGETS,techGroupPost} from "@/lib/techPromo";
import {linkCampaign} from "@/lib/campaignLabel";
import type {PromoChannel} from "@/lib/promoKit";

export function AdminTechPromote({channel,copied,onCopy,onShare}:{channel:PromoChannel;copied:string;onCopy:(id:string,text:string,what:string)=>Promise<void>;onShare:(text:string,url?:string)=>Promise<void>}) {
  const [target,setTarget]=useState<string>("costs");
  const [make,setMake]=useState("");
  const {url,text}=techGroupPost(target,make,channel);
  const u=new URL(url);const campaign=linkCampaign(u.pathname,u.searchParams);
  const bio=channel==="instagram"||channel==="tiktok";
  return <section className="rounded-2xl border border-primary/25 bg-card p-4" aria-label="Promote free owner tools">
    <h3 className="flex items-center gap-2 font-semibold"><Calculator className="size-5 text-primary" aria-hidden/>Tech & free tools for groups</h3>
    <p className="mt-1 text-sm text-muted-foreground">Share something useful first. Pick the tool or editorial resource and the car group you're posting in. No auto-posting.</p>
    <div className="mt-4 grid gap-3 sm:grid-cols-2">
      <label className="min-w-0 space-y-1"><span className="block text-sm font-medium">What to share</span><select value={target} onChange={e=>setTarget(e.target.value)} className="min-h-11 w-full min-w-0 rounded-xl border border-input bg-background px-2 text-base">{TECH_PROMO_TARGETS.map(t=><option key={t.id} value={t.id}>{t.label}</option>)}</select></label>
      {(target==="costs"||target==="hub"||target==="build")&&<label className="min-w-0 space-y-1"><span className="block text-sm font-medium">Car group / make</span><select value={make} onChange={e=>setMake(e.target.value)} className="min-h-11 w-full min-w-0 rounded-xl border border-input bg-background px-2 text-base"><option value="">Any car group</option>{RESOURCE_MAKES.map(m=><option key={m} value={m}>{m}</option>)}</select></label>}
    </div>
    <div className="mt-3 rounded-xl bg-muted/50 p-3"><p className="text-xs font-semibold text-muted-foreground">Tracked link</p><p className="mt-1 break-all text-sm font-medium" data-testid="tech-promo-link">{url}</p><p className="mt-1 text-xs text-muted-foreground">Marketing campaign: <strong>{campaign}</strong> · Visits/sign-ups via existing tracking, not use or engagement.</p><div className="mt-2 flex flex-wrap gap-2"><button type="button" onClick={()=>void onCopy("tech-link-"+url,url,"Link")} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-primary px-3 text-sm font-semibold text-primary-foreground">{copied==="tech-link-"+url?<Check className="size-4" aria-hidden/>:<Copy className="size-4" aria-hidden/>}Copy link</button><a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-background px-3 text-sm font-semibold"><ExternalLink className="size-4" aria-hidden/>Open link</a></div></div>
    <p className="mt-4 text-sm font-semibold">Ready-to-post message</p><p className="mt-2 whitespace-pre-line break-words rounded-xl border border-border p-3 text-sm" data-testid="tech-promo-text">{text}</p>
    {bio&&<p className="mt-2 text-xs text-muted-foreground">Set the tracked link in your bio or story before posting. Captions may not be tappable.</p>}
    <div className="mt-3 flex flex-wrap gap-2"><button type="button" onClick={()=>void onCopy("tech-post-"+url,text,"Post")} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-primary px-3 text-sm font-semibold text-primary-foreground">{copied==="tech-post-"+url?<Check className="size-4" aria-hidden/>:<Copy className="size-4" aria-hidden/>}Copy post</button><button type="button" onClick={()=>void onShare(text)} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-muted px-3 text-sm font-semibold"><Share2 className="size-4" aria-hidden/>Share post</button></div>
    <p className="mt-3 text-xs text-muted-foreground">Respect each group's link rules. Ask a useful question, reply to members and don't claim partnerships or compatibility that hasn't been confirmed.</p>
  </section>;
}
