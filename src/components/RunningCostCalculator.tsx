import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, Calculator, Fuel, PlugZap, Info, ChevronRight, Copy } from "lucide-react";
import { toast } from "sonner";
import { calculateEnergyCost, splitJourneyCost, type CostInputs, type CostPower, type EnergyEstimate, type JourneySplit } from "@/lib/runningCosts";

const pounds = new Intl.NumberFormat("en-GB",{style:"currency",currency:"GBP"});
const shareLabel=(split:JourneySplit)=>split.highCount?`${pounds.format(split.lowPence/100)}–${pounds.format(split.highPence/100)} per person`:`${pounds.format(split.lowPence/100)} per person`;
const shareBreakdown=(split:JourneySplit)=>split.highCount?`${split.lowCount} × ${pounds.format(split.lowPence/100)} + ${split.highCount} × ${pounds.format(split.highPence/100)}`:"";
const example = (power:CostPower):CostInputs => power==="fuel"?{power,efficiency:"40",unitPrice:"150"}:{power,efficiency:"3.5",unitPrice:"25"};
function Field({label,value,onChange,min,max,step="any"}:{label:string;value:string;onChange:(value:string)=>void;min:number;max:number;step?:string}) {
  return <label className="min-w-0 space-y-1.5"><span className="block text-sm font-medium">{label}</span><input type="number" inputMode="decimal" min={min} max={max} step={step} value={value} onChange={e=>onChange(e.target.value)} className="min-h-12 w-full min-w-0 rounded-xl border border-input bg-background px-3 text-base tabular-nums"/></label>;
}
function EstimateCard({title,input,setInput,estimate,people}:{title:string;input:CostInputs;setInput:(value:CostInputs)=>void;estimate:EnergyEstimate|null;people:string}) {
  const electric=input.power==="electric";
  const split=estimate?splitJourneyCost(estimate.journey,people):null;
  return <section className="min-w-0 rounded-2xl border border-border bg-card p-4" aria-label={title}>
    <h2 className="flex items-center gap-2 font-semibold">{electric?<PlugZap className="size-5 text-primary" aria-hidden/>:<Fuel className="size-5 text-primary" aria-hidden/>}{title}</h2>
    <div role="group" aria-label={title+" power type"} className="mt-3 grid grid-cols-2 gap-1 rounded-xl bg-muted p-1">
      {(["fuel","electric"] as const).map(power=><button key={power} type="button" aria-pressed={power===input.power} onClick={()=>{if(power!==input.power)setInput(example(power))}} className={`min-h-11 rounded-lg px-2 text-sm font-semibold ${input.power===power?"bg-background shadow-sm":"text-muted-foreground"}`}>{power==="fuel"?"Petrol / diesel":"Electric"}</button>)}
    </div>
    <div className="mt-3 grid grid-cols-2 gap-3">
      <Field label={electric?"Miles per kWh":"UK MPG"} value={input.efficiency} onChange={efficiency=>setInput({...input,efficiency})} min={electric?0.1:1} max={electric?20:300}/>
      <Field label={electric?"Price (p/kWh)":"Price (p/litre)"} value={input.unitPrice} onChange={unitPrice=>setInput({...input,unitPrice})} min={0} max={1000}/>
    </div>
    {estimate?<div className="mt-4 rounded-xl bg-primary/5 p-3" aria-live="polite">
      <p className="text-xs text-muted-foreground">Journey estimate</p><p className="mt-0.5 text-2xl font-bold tracking-tight tabular-nums">{pounds.format(split?split.totalPence/100:estimate.journey)}</p>
      {split!==null&&Number(people)>1&&<div className="mt-1"><p className="text-sm font-semibold tabular-nums">{shareLabel(split)}</p>{split.highCount>0&&<p className="text-xs text-muted-foreground">{shareBreakdown(split)} · rounded to match total</p>}</div>}
      <p className="text-xs text-muted-foreground">{estimate.units.toFixed(1)} {electric?"kWh":"litres"} · {(estimate.perMile*100).toFixed(1)}p/mile</p>
      <dl className="mt-3 grid grid-cols-2 gap-2 border-t border-border pt-3 text-sm"><div><dt className="text-xs text-muted-foreground">Per month</dt><dd className="font-semibold tabular-nums">{pounds.format(estimate.monthly)}</dd></div><div><dt className="text-xs text-muted-foreground">Per year</dt><dd className="font-semibold tabular-nums">{pounds.format(estimate.annual)}</dd></div></dl>
    </div>:<p role="status" className="mt-4 rounded-xl bg-muted p-3 text-sm text-muted-foreground">Enter values in the stated ranges to calculate a cost.</p>}
  </section>;
}
export function RunningCostCalculator({make}:{make?:string}) {
  const [distance,setDistance]=useState("100");
  const [annual,setAnnual]=useState("10000");
  const [people,setPeople]=useState("1");
  const [first,setFirst]=useState(example("fuel"));
  const [second,setSecond]=useState(example("electric"));
  const [compare,setCompare]=useState(true);
  const a=calculateEnergyCost(first,distance,annual);
  const b=compare?calculateEnergyCost(second,distance,annual):null;
  const difference=a&&b?a.annual-b.annual:null;
  const validPeople=splitJourneyCost(0,people)!==null;
  async function copyEstimate() {
    if(!a||(compare&&!b)||!validPeople)return;
    const line=(name:string,input:CostInputs,result:EnergyEstimate)=>{const split=splitJourneyCost(result.journey,people)!;return `${name}: ${input.efficiency} ${input.power==="fuel"?"UK MPG":"mi/kWh"}, ${input.unitPrice}${input.power==="fuel"?"p/litre":"p/kWh"}; ${pounds.format(split.totalPence/100)} per journey, ${pounds.format(result.annual)} per year.${Number(people)>1?` Split between ${people} people: ${shareLabel(split)}${split.highCount?" ("+shareBreakdown(split)+")":""}.`:""}`;};
    const summary=[`Estimated fuel/charging cost for ${distance} miles and ${annual} miles per year.`,line("Car A",first,a),...(compare&&b?[line("Car B",second,b)]:[]),"Energy only; not total running costs. Estimate with your own figures: https://revmate.co.uk/tech?tool=running-costs"].join("\n");
    try {await navigator.clipboard.writeText(summary);toast.success("Estimate copied");}catch{toast.error("Couldn't copy the estimate.")}
  }
  return <main className="mx-auto max-w-4xl px-4 pb-12 pt-4 sm:px-6">
    <Link to="/tech" search={make?{make}:{}} className="mb-3 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary"><ArrowLeft className="size-4" aria-hidden/>Tech & resources</Link>
    <header className="flex items-start gap-3"><span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary"><Calculator className="size-6" aria-hidden/></span><div className="min-w-0"><p className="text-xs font-semibold uppercase tracking-wide text-primary">Free owner tool</p><h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Fuel & charging costs</h1><p className="mt-1 text-sm text-muted-foreground">Compare the energy cost of two cars for the same journey or year. No account needed.</p></div></header>
    <section className="mt-4 rounded-2xl border border-border bg-card p-4"><h2 className="font-semibold">Your mileage</h2><p className="mt-1 text-xs text-muted-foreground">Example figures to start with. Replace them with your own mileage, efficiency and prices.</p><div className="mt-3 grid grid-cols-2 gap-3"><Field label="Journey miles" value={distance} onChange={setDistance} min={0} max={100000}/><Field label="Annual miles" value={annual} onChange={setAnnual} min={0} max={200000}/><div className="col-span-2"><Field label="People sharing journey cost" value={people} onChange={setPeople} min={1} max={20} step="1"/><p className="mt-1 text-xs text-muted-foreground">Enter 1 for your own cost; include the driver if paying. Use total miles including the return trip if needed.</p>{!validPeople&&<p role="status" className="mt-1 text-xs text-destructive">Enter a whole number from 1 to 20.</p>}</div></div><div className="mt-3 flex items-center justify-between gap-2"><button type="button" aria-pressed={compare} onClick={()=>setCompare(!compare)} className="min-h-11 rounded-xl border border-border px-3 text-sm font-semibold">{compare?"Compare two cars ✓":"Compare two cars"}</button><button type="button" onClick={()=>{setDistance("100");setAnnual("10000");setPeople("1");setFirst(example("fuel"));setSecond(example("electric"));setCompare(true)}} className="min-h-11 px-2 text-sm font-semibold text-primary">Reset examples</button></div></section>
    <div className={`mt-3 grid gap-3 ${compare?"sm:grid-cols-2":""}`}><EstimateCard title="Car A" input={first} setInput={setFirst} estimate={a} people={people}/>{compare&&<EstimateCard title="Car B" input={second} setInput={setSecond} estimate={b} people={people}/>}</div>
    {difference!==null&&<section className="mt-3 rounded-2xl border border-primary/30 bg-card p-4" aria-live="polite"><h2 className="font-semibold">Annual energy difference</h2><p className="mt-1 text-xl font-bold tabular-nums">{Math.abs(difference)<0.005?"Same estimated cost":pounds.format(Math.abs(difference))+" less for Car "+(difference>0?"B":"A")}</p><p className="mt-1 text-xs text-muted-foreground">Energy only; not total ownership cost or a buying recommendation.</p></section>}
    <button type="button" disabled={!a||(compare&&!b)||!validPeople} onClick={()=>void copyEstimate()} className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-semibold disabled:opacity-40"><Copy className="size-4" aria-hidden/>Copy estimate for your group</button>
    <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-muted-foreground"><Info className="mt-0.5 size-4 shrink-0" aria-hidden/>Uses UK imperial gallons (4.54609 litres). EV estimates exclude charging losses unless reflected in your efficiency. No insurance, servicing, tax, depreciation or charger fees included. Figures are estimates from your inputs, not live price quotes. Entries stay on this screen; no account or number plate required.</p>
    <div className="mt-5 divide-y divide-border rounded-2xl border border-border bg-card px-4">
      <Link to="/fuel-prices" className="flex min-h-12 items-center justify-between gap-2 text-sm font-semibold">Check local fuel prices <ChevronRight className="size-4 text-muted-foreground" aria-hidden/></Link>
      <Link to="/ev-chargers" className="flex min-h-12 items-center justify-between gap-2 text-sm font-semibold">Find EV chargers <ChevronRight className="size-4 text-muted-foreground" aria-hidden/></Link>
      <Link to="/groups" search={make?{q:make}:{}} className="flex min-h-12 items-center justify-between gap-2 text-sm font-semibold">Discuss real running costs with {make?make+" ":""}owners <ChevronRight className="size-4 text-muted-foreground" aria-hidden/></Link>
    </div>
  </main>;
}
