import chargerLogo from "@/assets/lendawatt-logo.jpg.asset.json";
import { ChargingVehiclePicker } from "@/components/ChargingVehiclePicker";
import { fetchGarage } from "@/lib/garage";
import { defaultChargingCar, chargingCarLabel, chargeMessage, type ChargingVehicle } from "@/lib/evVehicle";
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { searchRadius, bandWithinRadius, RANGE_SAFETY_MILES } from "@/lib/rangeRadius";
import { fetchChargers, boundsAround, kmBetween, type Charger } from "@/lib/evChargers";
import { LendawattIntro } from "@/components/LendawattIntro";
import { ChargeRadar } from "@/components/ChargeRadar";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { fetchOrCreateConversation, sendMessage } from "@/lib/messages";
import { CompatibilityNote, useChargerCompat } from "@/components/ChargerCompatibility";
import { CommunityChargerLogo } from "@/components/CommunityChargerLogo";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ChevronLeft,
  Loader2,
  Frown,
  ArrowUpDown,
  MapPin,
  Phone,
  ShieldAlert,
  ThumbsDown,
  ThumbsUp,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { useAuthModal } from "@/hooks/useAuthModal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { lookupDistrict } from "@/lib/marketDeals";
import { describeLocationError, getApproximateLocation } from "@/lib/geolocation";
import { getCurrentArea } from "@/lib/locationArea";
import { attachImagesToPost, createPost } from "@/lib/posts";
import { uploadImageBlob } from "@/lib/uploads";
import {
  CONNECTOR_LABEL,
  FITS_LABEL,
  deleteMyHost,
  fetchMyHost,
  fetchCommunityStats,
  fetchMyRequests,
  findNearbyHosts,
  fetchHostReviews,
  leaveHostReview,
  requestCharge,
  respondToRequest,
  saveMyHost,
  type ChargeRequest,
  type ChargerHost,
  type NearbyHost,
} from "@/lib/communityChargers";

const URL = "https://revmate.co.uk/ev-chargers/community";
const TITLE = "EV run out of charge? Find an emergency charge nearby | Lendawatt by RevMate";
const DESC =
  "EV low on range or out of charge in the UK? Lendawatt by RevMate finds EV owners nearby who'll lend their home charger in an emergency, plus the nearest public chargers. Free to join.";

export const Route = createFileRoute("/ev-chargers_/community")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: "Lendawatt by RevMate — EV drivers lending a watt" },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { property: "og:url", content: URL },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: URL }],
    scripts: [{
      type: "application/ld+json",
      children: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "WebPage",
        name: TITLE,
        description: DESC,
        url: URL,
        keywords: "EV run out of charge, emergency EV charge, EV low battery, borrow home EV charger, EV charger near me, stranded electric car UK",
        isPartOf: { "@type": "WebSite", name: "RevMate", url: "https://revmate.co.uk" },
      }),
    }],
  }),
  validateSearch: (s: Record<string, unknown>): { tab?: Tab | undefined; group?: "driver" | "hosting" | undefined } =>
    ({ tab: TABS.includes(s["tab"] as Tab) ? (s["tab"] as Tab) : undefined, group: s["group"] === "hosting" ? "hosting" : s["group"] === "driver" ? "driver" : undefined }),
  component: CommunityChargersPage,
});

type Tab = "need" | "host" | "requests" | "settings";
const TABS: Tab[] = ["need", "host", "requests", "settings"];

const errMsg = (e: unknown) => (e instanceof Error ? e.message : (e as { message?: string })?.message ?? "Something went wrong");

function CommunityChargersPage() {
  const { user } = useAuth();
  const { open: openAuth } = useAuthModal();
  const search = Route.useSearch();
  const [tab, setTab] = useState<Tab>(search.tab ?? "need");
  const [group, setGroup] = useState<"driver" | "hosting">(search.group ?? (search.tab === "host" || search.tab === "settings" ? "hosting" : "driver"));
  useEffect(() => {
    if (search.tab) {
      setTab(search.tab);
      if (search.tab === "host" || search.tab === "settings") setGroup("hosting");
      else if (search.tab === "need") setGroup("driver");
      else if (search.group) setGroup(search.group);
    }
  }, [search.tab, search.group]);

  return (
    <div className="charge-theme lw-edge min-h-screen">
      <LendawattIntro />
    <div className="mx-auto max-w-2xl px-4 py-6 pb-28">
      <Link to="/ev-chargers" className="inline-flex items-center gap-1 text-sm text-muted-foreground">
        <ChevronLeft className="size-4" /> EV chargers
      </Link>
      <header className="mt-8 text-center text-foreground">
        <LendawattBrand />
        <h1 className="mt-5 text-3xl font-extrabold leading-tight">Lendawatt</h1>
        <p className="mx-auto mt-3 max-w-sm text-base leading-relaxed text-muted-foreground">EV drivers helping each other when the range runs low.</p>
        <NetworkStats />
      </header>

      {!user ? (
        <div className="mt-10">
          <section className="space-y-3 text-sm leading-relaxed text-muted-foreground">
            <h2 className="text-lg font-semibold text-foreground">EV run out of charge?</h2>
            <p>If your electric car is low on battery and there's no public charger in range, Lendawatt helps you look for RevMate members nearby who offer their home charger in an emergency.</p>
            <p>Tell us how many miles you have left and your postcode. We'll search for hosts within reach, or nearby public chargers if no hosts are found. Availability isn't guaranteed.</p>
            <p>Hosts approve each request before sharing a temporary meeting place with that driver only. Requests and conversations stay inside RevMate; no phone numbers are shared.</p>
          </section>
          <div className="mt-8">
          <p className="text-base">Sign in to find a member's charger or offer yours. It's for members aged 18 and over.</p>
          <Button className="mt-3" onClick={() => openAuth("Create a free account to join the community charger network.")}>
            Sign in or join
          </Button>
          </div>
        </div>
      ) : (
        <>
          <div className="mt-10 grid grid-cols-2 gap-3">
            {([
              ["driver", "I need a charge", "Find a host nearby", "need"],
              ["hosting", "My charger", "Share yours, manage it", "host"],
            ] as const).map(([g, title, sub, first]) => {
              const active = g === "driver" ? tab === "need" || (tab === "requests" && group === "driver") : tab === "host" || tab === "settings" || (tab === "requests" && group === "hosting");
              return (
                <button
                  key={g}
                  onClick={() => { setGroup(g); setTab(first); }}
                  className={`rounded-2xl border-2 p-4 text-center transition-all ${active ? "border-primary bg-primary text-primary-foreground shadow-[0_0_18px_var(--primary)]" : "border-primary/40 bg-primary/15 hover:border-primary"}`}
                >
                  <span className="block font-semibold">{title}</span>
                  <span className={`mt-0.5 block text-xs ${active ? "text-primary-foreground/80" : "text-muted-foreground"}`}>{sub}</span>
                </button>
              );
            })}
          </div>
          <nav className="-mx-4 mt-6 flex gap-6 overflow-x-auto border-b border-border px-4 text-sm">
            {(group === "driver"
              ? ([["need", "Find a charge"], ["requests", "My requests"]] as const)
              : ([["host", "My charger"], ["requests", "Requests"], ["settings", "Settings"]] as const)
            ).map(([k, label]) => (
              <button
                key={k}
                onClick={() => setTab(k)}
                className={`-mb-px shrink-0 border-b-2 pb-3 font-semibold transition-colors ${tab === k ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`}
              >
                {label}
              </button>
            ))}
          </nav>
          <div className="mt-8">
          {tab === "need" && <NeedCharge onSent={() => setTab("requests")} />}
          {tab === "host" && <HostSetup userId={user.id} onSettings={() => { setGroup("hosting"); setTab("settings"); }} />}
          {tab === "requests" && <Requests group={group} />}
          {tab === "settings" && <SettingsPanel userId={user.id} onHost={() => { setGroup("hosting"); setTab("host"); }} />}
          </div>
        </>
      )}

      <details className="group mt-14 border-t border-border pt-6 text-sm">
        <summary className="flex cursor-pointer list-none items-center gap-2 font-semibold text-muted-foreground"><ShieldAlert className="size-4" /> How it works and staying safe <span className="ml-auto text-xs group-open:hidden">Show</span></summary>
        <ul className="mt-4 list-disc space-y-2 pl-5 text-muted-foreground">
          <li>Any arrangement is between members. RevMate doesn't check chargers or homes, and it isn't part of any deal.</li>
          <li>RevMate never takes or handles money. If a host charges, you agree it with them directly.</li>
          <li>Hosts are responsible for their own charger and cable. Drivers should use their own cable where they can.</li>
          <li>If you're in danger, call 999. For a breakdown, call your breakdown cover first.</li>
          <li>Hosts can see the profile of anyone who asks, and drivers can see the host's profile, so you know who you're meeting.</li>
          <li>Everything is arranged inside RevMate. Phone numbers are never shared.</li>
          <li>Hosts' location is kept to about 1 km. An exact meeting place is only shown to the driver the host approves, and it's deleted after 4 hours.</li>
        </ul>
      </details>
      <StrandedPanel />
    </div>
    </div>
  );
}

function LendawattBrand() {
  return (
    <div className="text-center">
      <p className="mb-4 text-xs font-bold uppercase text-primary">Lendawatt Community · by RevMate</p>
      <div className="flex items-center justify-center gap-5">
        <img src="/brand/revmate-logo-dark.png" alt="RevMate" className="h-12 w-20 object-contain" />
        <span className="text-xl text-muted-foreground" aria-hidden="true">+</span>
        <CommunityChargerLogo className="size-16" />
      </div>
    </div>
  );
}

function StrandedPanel() {
  return (
    <div className="lw-help mt-8 rounded-lg border border-destructive/60 bg-destructive/10 p-5 text-sm">
      <p className="flex items-center justify-center gap-2 font-semibold"><Phone className="size-4" /> Stranded right now?</p>
      <p className="mt-2 text-center leading-relaxed text-muted-foreground">
        If you're unsafe, call <a className="font-semibold text-foreground underline" href="tel:999">999</a>. On a motorway, National Highways is on{" "}
        <a className="font-semibold text-foreground underline" href="tel:03001235000">0300 123 5000</a>. Many breakdown services can tow an EV to a charger.{" "}
        <Link to="/ev-chargers" className="font-semibold text-foreground underline">See public chargers on the map</Link>.
      </p>
    </div>
  );
}

function NeedCharge({ onSent }: { onSent: () => void }) {
  const { user } = useAuth();
  const { data: cars = [], isLoading: carsLoading, error: carsError } = useQuery({ queryKey: ["garage", user?.id], enabled: !!user, queryFn: () => user ? fetchGarage(user.id) : Promise.resolve([]) });
  const [selectedId, setSelectedId] = useState("");
  const [otherCar, setOtherCar] = useState<ChargingVehicle | null>(null);
  const [connector, setConnector] = useState("not_sure");
  const automatic = defaultChargingCar(cars);
  const carId = selectedId || automatic?.id || (carsLoading ? "" : "other");
  const vehicle = carId === "other" ? otherCar : cars.find((car) => car.id === carId) ?? null;
  const carLabel = chargingCarLabel(vehicle);
  const ready = !!vehicle?.make.trim() && !!vehicle.model.trim();
  const [postcode, setPostcode] = useState("");
  const [emergency, setEmergency] = useState(true);
  const [milesLeft, setMilesLeft] = useState("");
  const radius = searchRadius(milesLeft ? Number(milesLeft) : null);
  const [busy, setBusy] = useState(false);
  const [hosts, setHosts] = useState<NearbyHost[] | null>(null);
  const [picked, setPicked] = useState<NearbyHost | null>(null);
  const compat = useChargerCompat(picked ? [picked] : null, carId !== "other" ? carId : undefined, vehicle, connector);
  const [asking, setAsking] = useState<NearbyHost | null>(null);

  const [publicNear, setPublicNear] = useState<{ c: Charger; miles: number }[] | null>(null);
  async function search(lat: number, lng: number) {
    setPublicNear(null);
    const found = (await findNearbyHosts(lat, lng, emergency)).filter((h) => bandWithinRadius(h.band_order, radius));
    if (found.length === 0) {
      const km = Math.min(15, Math.max(5, (radius || 3) * 1.609));
      try {
        const ctrl = new AbortController();
        const list = await Promise.race([
          fetchChargers(boundsAround(lat, lng, km), ctrl.signal),
          new Promise<never>((_, rej) => setTimeout(() => { ctrl.abort(); rej(new Error("timeout")); }, 12000)),
        ]);
        setPublicNear(
          list
            .filter((c) => c.working !== false)
            .map((c) => ({ c, miles: kmBetween(lat, lng, c.lat, c.lng) / 1.609 }))
            .filter((x) => x.miles <= Math.max(3, radius || 3))
            .sort((a, b) => a.miles - b.miles)
            .slice(0, 6),
        );
      } catch {
        setPublicNear([]);
      }
    }
    setHosts(found);
  }
  async function byPostcode() {
    setBusy(true);
    try {
      const p = await lookupDistrict(postcode);
      await search(p.lat, p.lng);
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  }
  async function byGps() {
    setBusy(true);
    try {
      const pos = await getApproximateLocation();
      await search(Math.round(pos.lat * 100) / 100, Math.round(pos.lng * 100) / 100);
    } catch (e) {
      const problem = describeLocationError(e);
      toast.error(problem.title, { description: problem.help, duration: 10000 });
    } finally {
      setBusy(false);
    }
  }

  const [step, setStep] = useState(0);
  const miles = milesLeft ? Number(milesLeft) : 0;
  const goResults = async (fn: () => Promise<void> | void) => {
    await fn();
  };
  useEffect(() => {
    if (hosts) setStep(2);
  }, [hosts]);
  const STEPS = ["Range", "Location", "Hosts", "Charge"];

  const [open, setOpen] = useState(false);
  const [sub, setSub] = useState(0);
  const wizardRef = useRef<HTMLDivElement>(null);
  useEffect(() => { wizardRef.current?.scrollTo({ top: 0 }); }, [step, sub]);
  function close(o: boolean) {
    setOpen(o);
    if (!o) { setStep(0); setHosts(null); setPicked(null); setPublicNear(null); }
  }

  return (
    <>
    <div className="lw-box lw-magic space-y-4 bg-card p-6 text-center sm:p-8">
      <p className="text-lg font-semibold">Low on range?</p>
      <p className="text-sm text-muted-foreground">Find a Lendawatt host or public charger within reach.</p>
      <Button className="h-14 w-full text-base shadow-[0_0_18px_var(--primary)]" onClick={() => setOpen(true)}>Find a charge</Button>
    </div>
    <Dialog open={open} onOpenChange={close}>
    <DialogContent ref={wizardRef} className="charge-theme lw-wizard lw-magic max-h-[85dvh] max-sm:top-[calc(env(safe-area-inset-top)+1rem)] max-sm:translate-y-0 max-sm:max-h-[calc(100dvh-env(safe-area-inset-top)-2rem)] w-[calc(100%-1.5rem)] overflow-y-auto rounded-lg p-5 sm:max-w-xl sm:p-8">
    <div className="pb-2 pt-2">
      <div className="flex items-center justify-center gap-3"><img src="/brand/revmate-logo-dark.png" alt="RevMate" className="h-8 w-14 object-contain" /><CommunityChargerLogo className="size-10" /></div>
      <DialogTitle className="mt-3 text-center text-xl">Find a charge</DialogTitle>
      <DialogDescription className="sr-only">Find a host using your car and remaining range.</DialogDescription>
    </div>
    <div className="space-y-7">
      <div className="flex items-center justify-between text-xs">
        <span className="text-muted-foreground">Step {step + 1} of {STEPS.length}</span>
        <span className="font-semibold tabular-nums text-primary">{Math.round(((step + 1) / STEPS.length) * 100)}%</span>
      </div>
      <ol className="-mt-4 flex gap-2" aria-label="Steps">
        {STEPS.map((s, i) => (
          <li key={s} className="flex-1">
            <button
              type="button"
              disabled={i > step}
              onClick={() => { setStep(i); if (i < 3) setPicked(null); }}
              className={`h-1.5 w-full rounded-full transition-colors ${i <= step ? "bg-primary" : "bg-muted"}`}
              aria-label={`Step ${i + 1}: ${s}`}
            />
            <span className={`mt-1.5 block text-xs ${i === step ? "font-semibold text-foreground" : "text-muted-foreground"}`}>{s}</span>
          </li>
        ))}
      </ol>

      <div key={step} className="animate-in fade-in slide-in-from-right-6 duration-300">
        {step === 0 && (
          <div className="space-y-6">
            <ChargingVehiclePicker cars={cars} selectedId={carId} vehicle={vehicle} connector={connector} onSelect={(id) => { setSelectedId(id); setConnector("not_sure"); }} onVehicle={setOtherCar} onConnector={setConnector} />
            {carsLoading && <p className="text-sm text-muted-foreground">Loading your garage…</p>}
            {carsError && <p role="alert" className="text-sm text-destructive">Couldn't load your garage. You can enter another car.</p>}
            <div>
              <p className="text-center text-xl font-semibold leading-snug">How many miles have you got left?</p>
              <p className="mt-2 text-center text-sm leading-relaxed text-muted-foreground">We keep {RANGE_SAFETY_MILES} miles spare in case your range is optimistic.</p>
            </div>
            <label className="lw-miles-wrap flex items-baseline justify-center gap-2 py-4">
              <input
                inputMode="numeric"
                enterKeyHint="done"
                onFocus={(e) => { const el = e.currentTarget; setTimeout(() => el.scrollIntoView({ block: "center", behavior: "smooth" }), 300); }}
                value={milesLeft}
                onChange={(e) => setMilesLeft(e.target.value.replace(/\D/g, "").slice(0, 3))}
                placeholder="0"
                aria-label="Miles left"
                className="lw-miles w-56 bg-transparent text-center text-8xl font-bold tabular-nums text-primary outline-none placeholder:text-primary/30"
              />
              <span className="text-lg font-medium text-muted-foreground">miles</span>
            </label>
            {milesLeft && (
              <p className="text-center text-sm text-muted-foreground">
                {radius > 0 ? `We'll look within ${radius} miles.` : "That's very low — we'll show only the closest hosts. Call your breakdown cover too."}
              </p>
            )}
            <div>
              <p className="text-center text-sm font-semibold">Is this an emergency?</p>
              <div className="mt-3 grid grid-cols-2 gap-3" role="radiogroup" aria-label="Is this an emergency?">
                {([[true, "Yes", "I can't reach a public charger"], [false, "No", "Planning ahead"]] as const).map(([v, t, sub]) => (
                  <Button
                    variant="outline"
                    key={String(v)}
                    type="button"
                    role="radio"
                    aria-checked={emergency === v}
                    onClick={() => setEmergency(v)}
                    className={`h-auto min-h-24 flex-col gap-1 whitespace-normal lw-glow rounded-2xl border-0 p-3 text-center transition-all ${emergency === v ? "lw-glow-on bg-primary/25 text-foreground" : "bg-card text-foreground"}`}
                  >
                    <span className="block font-semibold">{t}</span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">{sub}</span>
                  </Button>
                ))}
              </div>
            </div>
            <Button className="h-12 w-full" disabled={!milesLeft || !ready} onClick={() => setStep(1)}>Next</Button>
          </div>
        )}

        {step === 1 && busy && <ChargeRadar label="Searching for chargers near you…" />}
        {step === 1 && !busy && (
          <div className="space-y-5">
            <div>
              <p className="text-lg font-semibold">Where are you?</p>
              <p className="mt-1 text-sm text-muted-foreground">Rounded to about 1 km, used for this search only and not saved.</p>
            </div>
            <Input className="h-12" value={postcode} onChange={(e) => setPostcode(e.target.value)} onKeyDown={(e) => e.key === "Enter" && postcode.trim() && goResults(byPostcode)} placeholder="Postcode or area, e.g. LS6" />
            <Button className="h-12 w-full" onClick={() => goResults(byPostcode)} disabled={busy || !postcode.trim()}>
              {busy ? <Loader2 className="size-4 animate-spin" /> : "Next"}
            </Button>
            <Button variant="outline" className="h-12 w-full" onClick={byGps} disabled={busy}>
              <MapPin className="size-4" /> Use where I am
            </Button>
            <Button variant="ghost" className="w-full" onClick={() => setStep(0)}>Back</Button>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <div className="flex items-end justify-between">
              <p className="text-lg font-semibold">Hosts near you</p>
              <button type="button" className="text-sm text-primary underline" onClick={() => { setHosts(null); setStep(1); }}>Change area</button>
            </div>
            {hosts && hosts.length === 0 && publicNear === null && <ChargeRadar label="Checking public chargers nearby…" />}
            {hosts && hosts.length === 0 && publicNear && publicNear.length > 0 && (
              <div className="space-y-3">
                <p className="text-sm text-muted-foreground">No Lendawatt hosts in range yet, so here are public chargers you can reach.</p>
                {publicNear.map(({ c, miles: m }, i) => (
                  <a
                    key={c.id}
                    href={`https://www.google.com/maps/dir/?api=1&destination=${c.lat},${c.lng}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ animationDelay: `${i * 60}ms` }}
                    className="block animate-in fade-in slide-in-from-bottom-2 fill-mode-both rounded-lg border border-border bg-card p-5 transition hover:border-primary"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold">{c.name}</span>
                      <span className="shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">{m.toFixed(1)} mi</span>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {[c.operator, c.maxKw ? `${c.maxKw} kW` : null, c.fee === "free" ? "Free" : null].filter(Boolean).join(" · ") || "Public charger"} · Tap for directions
                    </p>
                  </a>
                ))}
              </div>
            )}
            {hosts && hosts.length === 0 && publicNear && publicNear.length === 0 && (
              <div className="animate-in fade-in zoom-in-95 rounded-lg border border-border bg-card p-8 text-center">
                <Frown className="mx-auto size-14 text-primary" aria-hidden />
                <p className="mt-3 text-lg font-semibold">We're really sorry</p>
                <p className="mt-1 text-sm text-muted-foreground">We couldn't find a Lendawatt host or a public charger within reach. Here's who can help right now.</p>
                <div className="mt-5 grid gap-2">
                  <Button asChild className="h-12"><a href="tel:999">Unsafe? Call 999</a></Button>
                  <Button asChild variant="outline" className="h-auto min-h-12 whitespace-normal"><a href="tel:03001235000">Motorway: National Highways 0300 123 5000</a></Button>
                </div>
                <p className="mt-3 text-xs text-muted-foreground">Many breakdown services can tow an EV to a charger, so call your breakdown cover too.</p>
              </div>
            )}
            {hosts?.map((h, i) => (
              <button
                key={h.host_id}
                type="button"
                onClick={() => { setPicked(h); setSub(0); setStep(3); }}
                style={{ animationDelay: `${i * 80}ms` }}
                className="flex w-full animate-in fade-in slide-in-from-bottom-2 fill-mode-both items-center gap-4 lw-magic p-4 text-left"
              >
                <HostAvatar name={h.username} src={h.avatar_url} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{h.username}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{h.kw} kW · {h.cost === "free" ? "Free" : "Small fee"}</p>
                </div>
                <span className="shrink-0 text-sm font-semibold text-primary">{h.band}</span>
              </button>
            ))}
            <Button variant="ghost" className="w-full" onClick={() => { setHosts(null); setStep(1); }}>Back</Button>
          </div>
        )}

        {step === 3 && picked && (
          <div className="space-y-6">
            <div className="flex justify-center gap-1.5" aria-hidden>
              {[0, 1].map((i) => <span key={i} className={`h-1.5 rounded-full transition-all duration-500 ${i === sub ? "w-8 bg-primary" : "w-1.5 bg-muted"}`} />)}
            </div>

            {sub === 0 && (
              <div key="s0" className="animate-in fade-in slide-in-from-right-6 duration-500 space-y-6">
                <div className="flex items-center justify-center gap-3">
                  <HostAvatar name={picked.username} src={picked.avatar_url} />
                  <div>
                    <p className="font-bold">{picked.username}</p>
                    <p className="text-sm font-semibold text-primary">{picked.band}</p>
                  </div>
                </div>
                <div className="rounded-lg bg-card p-4 text-center">
                  <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Your car</p>
                  <p className="mt-2 text-lg font-semibold">{carLabel || "Which car needs a charge?"}</p>
                  <p className="mt-2 text-sm text-muted-foreground">{CONNECTOR_LABEL[connector]}</p>
                  {milesLeft && <p className="text-sm text-muted-foreground">{milesLeft} miles left</p>}
                  <Button variant="ghost" className="mt-3" onClick={() => { setPicked(null); setStep(0); }}>Change car</Button>
                </div>
                <ArrowUpDown className="mx-auto size-5 text-primary" aria-hidden />
                <div className="rounded-lg bg-card p-4 text-center">
                  <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{picked.username}'s charger</p>
                  <p className="mt-2 text-lg font-semibold">{CONNECTOR_LABEL[picked.connector]}</p>
                  <p className="text-sm text-muted-foreground">{picked.kw} kW · {FITS_LABEL[picked.fits]} · {picked.cost === "free" ? "Free" : picked.price_note || "Small fee"}</p>
                </div>
                <CompatibilityNote state={compat} hostId={picked.host_id} />
                <Button disabled={!ready} className="mx-auto flex h-12 w-full max-w-xs rounded-full" onClick={() => setSub(1)}>Message {picked.username}</Button>
                <Button variant="ghost" className="mx-auto flex" onClick={() => { setPicked(null); setStep(2); }}>Back</Button>
              </div>
            )}

            {sub === 1 && (
              <div key="s1" className="animate-in fade-in zoom-in-95 duration-500">
                <AskForm host={picked} emergency={emergency} initialRange={milesLeft} initialCar={carLabel} connector={connector} onClose={() => setSub(0)} onSent={() => { close(false); onSent(); }} />
              </div>
            )}
          </div>
        )}
      </div>
      {asking && <AskForm host={asking} emergency={emergency} initialRange={milesLeft} onClose={() => setAsking(null)} onSent={() => { close(false); onSent(); }} />}
    </div>
    </DialogContent>
    </Dialog>
    </>
  );
}

function HostAvatar({ name, src, size = "md" }: { name: string; src: string | null; size?: "md" | "lg" }) {
  const cls = size === "lg" ? "size-20 text-2xl" : "size-12 text-base";
  return src ? (
    <img src={src} alt="" className={`${cls} shrink-0 rounded-full object-cover ring-2 ring-primary`} />
  ) : (
    <span className={`${cls} flex shrink-0 items-center justify-center rounded-full bg-primary/15 font-bold text-primary ring-2 ring-primary`}>
      {name.replace("@", "").charAt(0).toUpperCase()}
    </span>
  );
}

function Tag({ children }: { children: React.ReactNode }) {
  return <span className="rounded-full bg-muted px-2 py-0.5">{children}</span>;
}

const QUICK_QUESTIONS = [
  "Is now a good time?",
  "How long could I charge for?",
  "Is there room on your drive?",
  "Do I need my own cable?",
  "Where should I park?",
  "Is there anything I should know?",
];

const presetText = (kind: "topup" | "emergency" | "planned", name: string, miles: string) =>
  ({
    topup: `Hi ${name}, I'm running a bit low${miles ? ` (about ${miles} miles left)` : ""} and wondered if I could use your charger for a short top-up, just enough to get me on my way. Thank you so much.`,
    emergency: `Hi ${name}, sorry to bother you. I'm nearly out of charge${miles ? ` (about ${miles} miles left)` : ""} and can't reach a public charger. Would you be able to help with a quick charge? I'd really appreciate it.`,
    planned: `Hi ${name}, I'll be passing through your area soon and wondered if I could arrange a charge at a time that suits you. Happy to fit around you. Thanks!`,
  })[kind];

function AskForm({ host, emergency, initialRange = "", initialCar = "", connector = "not_sure", onClose, onSent }: { host: NearbyHost; emergency: boolean; initialRange?: string; initialCar?: string; connector?: string; onClose: () => void; onSent: () => void }) {
  const qc = useQueryClient();
  const car = initialCar;
  const [range] = useState(initialRange);
  const name = host.username.replace(/^@/, "");
  const [preset, setPreset] = useState<"topup" | "emergency" | "planned">(emergency ? "emergency" : "topup");
  const [intro, setIntro] = useState(presetText(emergency ? "emergency" : "topup", name, initialRange));
  const [qs, setQs] = useState<string[]>([]);
  const message = chargeMessage(intro, qs);
  const toggleQ = (q: string) => setQs((cur) => (cur.includes(q) ? cur.filter((x) => x !== q) : [...cur, q]));
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  async function send() {
    if (message.length > 500) { toast.error("Please keep your message and questions within 500 characters."); return; }
    setBusy(true);
    try {
      await requestCharge({ host: host.host_id, car, connector, range: range ? Number(range) : null, emergency: preset === "planned" ? false : emergency, message });
      let inboxSent = false;
      try {
        const { data: me } = await supabase.auth.getUser();
        if (me.user) {
          const convo = await fetchOrCreateConversation(me.user.id, host.host_id);
          await sendMessage(
            convo,
            me.user.id,
            `Lendawatt request${preset !== "planned" && emergency ? " (emergency)" : ""}\nCar: ${car}\nConnection: ${CONNECTOR_LABEL[connector]}${range ? ` · ${range} miles left` : ""}\n\n${message}\n\nApprove or decline in Lendawatt: /ev-chargers/community?tab=requests&group=hosting`,
          );
          inboxSent = true;
        }
      } catch {
        /* the request itself was sent; the inbox copy is optional */
      }
      toast.success(`Request sent to ${host.username}${inboxSent ? " and copied to Messages" : " — they'll find it in Lendawatt and Notifications"}`);
      qc.invalidateQueries({ queryKey: ["charge-requests"] });
      qc.invalidateQueries({ queryKey: ["conversations"] });
      onSent();
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="space-y-6 text-center">
      <div className="flex items-center justify-center gap-3">
        <HostAvatar name={host.username} src={host.avatar_url} />
        <p className="text-lg font-bold">Message {host.username}</p>
      </div>
      <div className="flex flex-wrap justify-center gap-2" role="radiogroup" aria-label="Message type">
        {([["topup", "Quick top-up"], ["emergency", "Emergency"], ["planned", "Planned visit"]] as const).filter(([k]) => k !== "planned" || host.mode === "any").map(([k, l]) => (
          <button key={k} type="button" role="radio" aria-checked={preset === k}
            onClick={() => { setPreset(k); setIntro(presetText(k, name, initialRange)); }}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition ${preset === k ? "bg-primary text-primary-foreground" : "bg-card text-foreground"}`}>{l}</button>
        ))}
      </div>
      <div className="lw-field rounded-2xl p-4 text-left">
        <Textarea value={intro} onChange={(e) => setIntro(e.target.value)} maxLength={400} rows={5} className="min-h-0 resize-none bg-transparent p-0 text-base leading-relaxed" aria-label="Your message" />
        {qs.length > 0 && (
          <ul className="mt-3 space-y-1.5 border-t border-primary/20 pt-3 text-sm">
            {qs.map((q) => <li key={q} className="flex items-center justify-between gap-2"><span>{q}</span><button type="button" onClick={() => toggleQ(q)} className="text-xs text-muted-foreground" aria-label={`Remove ${q}`}>Remove</button></li>)}
          </ul>
        )}
      </div>
      <div>
        <p className="text-sm font-semibold">Add a question</p>
        <div className="mt-2 flex flex-wrap justify-center gap-2">
          {QUICK_QUESTIONS.map((q) => (
            <button key={q} type="button" aria-pressed={qs.includes(q)} onClick={() => toggleQ(q)}
              className={`rounded-full px-3.5 py-2 text-xs font-medium transition ${qs.includes(q) ? "bg-primary text-primary-foreground" : "bg-card text-foreground"}`}>{q}</button>
          ))}
        </div>
      </div>
      <p className="text-sm font-semibold">{car} · {CONNECTOR_LABEL[connector]}</p>
      <p className="text-xs text-muted-foreground">{message.length}/500</p>
      <p className="text-xs leading-relaxed text-muted-foreground">Please wait in your car if you can, and only take what you need.</p>
      <label className="flex items-start justify-center gap-2 text-left text-xs text-muted-foreground">
        <Checkbox checked={agree} onCheckedChange={(v) => setAgree(v === true)} className="mt-0.5" />
        I'll confirm the connector and cable with the host before travelling. RevMate doesn't handle payments.
      </label>
      <Button className="mx-auto flex h-12 w-full max-w-xs rounded-full shadow-[0_0_18px_var(--primary)]" onClick={send} disabled={busy || !agree || !car.trim() || !message.trim() || message.length > 500}>
        {busy ? <Loader2 className="size-4 animate-spin" /> : "Send message"}
      </Button>
      <Button variant="ghost" className="mx-auto flex" onClick={onClose}>Back</Button>
    </div>
  );
}

const BLANK = (userId: string): ChargerHost => ({
  user_id: userId, mode: "emergency", cost: "free", price_note: null, connector: "type2_socket",
  kw: 7, fits: "large", notes: null, district: "", lat: 0, lng: 0, discoverable: true, paused: false,
});

function HostSetup({ userId, onSettings }: { userId: string; onSettings: () => void }) {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["my-charger-host", userId], queryFn: () => fetchMyHost(userId) });
  const [form, setForm] = useState<ChargerHost | null>(null);
  const [postcode, setPostcode] = useState("");
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState(0);
  const [joined, setJoined] = useState(false);
  const [thanks, setThanks] = useState(false);
  const [editing, setEditing] = useState(false);
  if (isLoading) return <Loader2 className="mx-auto mt-6 size-5 animate-spin" />;
  if (thanks) return <ThankYou onPost={() => { setThanks(false); setJoined(true); }} onDone={() => setThanks(false)} />;
  if (joined) return <ShareStep userId={userId} onDone={() => setJoined(false)} />;
  const f = form ?? data ?? BLANK(userId);
  const set = (patch: Partial<ChargerHost>) => setForm({ ...f, ...patch });
  const wizard = !data;

  async function save() {
    setBusy(true);
    try {
      let next = f;
      if (postcode.trim() || !f.district) {
        const p = await lookupDistrict(postcode);
        next = { ...f, district: p.district, lat: p.lat, lng: p.lng };
      }
      await saveMyHost(next);
      setForm(null);
      setPostcode("");
      qc.invalidateQueries({ queryKey: ["my-charger-host", userId] });
      qc.invalidateQueries({ queryKey: ["badges", userId] });
      if (wizard) setThanks(true);
      else {
        setEditing(false);
        toast.success("Saved");
      }
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  }
  async function useCurrentArea() {
    setBusy(true);
    try {
      const place = await getCurrentArea();
      set({ district: place.district, lat: place.lat, lng: place.lng });
      setPostcode(place.district);
      toast.success(`Charger area set to ${place.district}`);
    } catch (e) {
      const problem = describeLocationError(e);
      toast.error(problem.title, { description: problem.help, duration: 10000 });
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!confirm("Stop hosting and delete your charger details?")) return;
    await deleteMyHost(userId);
    setForm(null);
    setStep(0);
    qc.invalidateQueries({ queryKey: ["my-charger-host", userId] });
    toast.success("Removed. Your charger details are deleted.");
  }

  const select = "h-9 w-full rounded-md border bg-background px-2 text-sm";
  const intro = (
    <div className="space-y-3">
      <span className="mx-auto flex size-24 items-center justify-center rounded-2xl bg-foreground text-background"><CommunityChargerLogo className="size-full" /></span>
      <h2 className="text-center text-lg font-bold">Become a Community Charger</h2>
      <ul className="space-y-2 text-muted-foreground">
        <li>⚡ Help a stranded EV driver with your home charger, for free or for a small fee.</li>
        <li>🔒 Nobody sees where you live. Drivers only see a rough distance until you approve them.</li>
        <li>✋ You say yes or no to every request, and you can pause any time.</li>
      </ul>
      <label className="flex items-start gap-2 text-xs text-muted-foreground">
        <Checkbox checked={agree} onCheckedChange={(v) => setAgree(v === true)} className="mt-0.5" />
        I'm 18 or over, it's my charger to share, and I understand any arrangement is between me and the driver. RevMate isn't responsible and doesn't handle money.
      </label>
    </div>
  );
  const charger = (
    <div className="space-y-3">
      <Field label="What charger do you have?">
        <select className={select} value={f.connector} onChange={(e) => set({ connector: e.target.value as ChargerHost["connector"] })}>
          <option value="type2_socket">Type 2 socket (driver brings a cable)</option>
          <option value="type2_tethered">Tethered Type 2 cable</option>
          <option value="three_pin">3-pin outdoor plug only</option>
        </select>
      </Field>
      <Field label="Speed">
        <select className={select} value={f.kw} onChange={(e) => set({ kw: Number(e.target.value) })}>
          {[2.3, 3.6, 7, 11, 22].map((k) => <option key={k} value={k}>{k} kW</option>)}
        </select>
      </Field>
      <Field label="Driveway">
        <select className={select} value={f.fits} onChange={(e) => set({ fits: e.target.value as ChargerHost["fits"] })}>
          {Object.entries(FITS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </Field>
    </div>
  );
  const terms = (
    <div className="space-y-3">
      <Field label="Who can ask">
        <select className={select} value={f.mode} onChange={(e) => set({ mode: e.target.value as ChargerHost["mode"] })}>
          <option value="emergency">Emergencies only</option>
          <option value="any">Emergencies and planned visits</option>
        </select>
      </Field>
      <Field label="Cost">
        <select className={select} value={f.cost} onChange={(e) => set({ cost: e.target.value as ChargerHost["cost"] })}>
          <option value="free">Free — happy to help</option>
          <option value="paid">I'd like something towards the electricity</option>
        </select>
        {f.cost === "paid" && (
          <Input className="mt-2" maxLength={80} value={f.price_note ?? ""} onChange={(e) => set({ price_note: e.target.value })} placeholder="e.g. £10 cash or 30p per kWh" />
        )}
        <p className="mt-1 text-xs text-muted-foreground">You sort any payment out with the driver. RevMate never takes a cut.</p>
      </Field>
      <Field label="Notes (optional)">
        <Textarea maxLength={300} value={f.notes ?? ""} onChange={(e) => set({ notes: e.target.value })} placeholder="e.g. Message first, usually home evenings" />
      </Field>
    </div>
  );
  const area = (
    <div className="space-y-3">
      <Field label={f.district ? `Your area: ${f.district} (enter a postcode to change it)` : "Your postcode"}>
        <Input value={postcode} onChange={(e) => setPostcode(e.target.value)} placeholder="Only the area is kept, e.g. LS6" />
        <Button type="button" variant="outline" className="mt-2 w-full" onClick={() => void useCurrentArea()} disabled={busy}>
          <MapPin className="size-4" /> Use my location
        </Button>
        <p className="mt-1 text-xs text-muted-foreground">Your browser will ask permission. We keep the first half of your postcode and a point rounded to about 1 km. Drivers only see a distance like "2–5 mi".</p>
      </Field>
      <label className="flex items-center justify-between gap-3 font-medium">
        Show me to drivers searching nearby
        <Switch checked={f.discoverable} onCheckedChange={(v) => set({ discoverable: v })} />
      </label>
      <p className="-mt-2 text-xs text-muted-foreground">Turn this off to only appear when someone is in an emergency.</p>
    </div>
  );

  if (wizard) {
    const steps = [intro, charger, terms, area];
    const titles = ["Welcome", "Your charger", "Your terms", "Your area"];
    const last = step === steps.length - 1;
    const canNext = step === 0 ? agree : last ? !!postcode.trim() : true;
    return (
      <div className="space-y-6 text-sm">
        <div className="mb-3 flex items-center gap-1.5">
          {titles.map((t, i) => (
            <div key={t} className={`h-1.5 flex-1 rounded-full ${i <= step ? "bg-primary" : "bg-muted"}`} />
          ))}
        </div>
        <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Step {step + 1} of {steps.length} · {titles[step]}
        </p>
        {steps[step]}
        <div className="mt-4 flex gap-2">
          {step > 0 && <Button variant="outline" onClick={() => setStep(step - 1)}>Back</Button>}
          <Button className="flex-1" disabled={busy || !canNext} onClick={() => (last ? save() : setStep(step + 1))}>
            {busy && <Loader2 className="size-4 animate-spin" />}
            {last ? "Become a Community Charger" : "Next"}
          </Button>
        </div>
      </div>
    );
  }

  if (!editing)
    return (
      <div className="space-y-6 text-sm">
        <div className="flex items-center gap-3">
          <span className="flex size-12 items-center justify-center rounded-xl bg-foreground text-background"><CommunityChargerLogo className="size-full" /></span>
          <div>
            <p className="font-bold">You're a Community Charger ⚡</p>
            <p className="text-xs text-muted-foreground">{f.paused ? "Paused — nobody can find you" : "Hosting is on"} · Area {f.district}</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <Info label="Charger" value={CONNECTOR_LABEL[f.connector] ?? ""} />
          <Info label="Speed" value={`${f.kw} kW`} />
          <Info label="Driveway" value={FITS_LABEL[f.fits] ?? ""} />
          <Info label="Cost" value={f.cost === "free" ? "Free" : f.price_note || "Small fee"} />
          <Info label="Who can ask" value={f.mode === "any" ? "Emergencies and planned visits" : "Emergencies only"} />
          <Info label="Nearby searches" value={f.discoverable ? "Shown" : "Emergencies only"} />
        </div>
        <p className="text-xs text-muted-foreground">Drivers only see a rough distance. Your address is only shared with a driver you approve, and it's removed after 4 hours.</p>
        <div className="flex flex-wrap gap-2">
          <Button onClick={onSettings}>Settings</Button>
          <Button variant="outline" onClick={() => setEditing(true)}>Edit details</Button>
          <Button variant="outline" onClick={() => setJoined(true)}>Post about it</Button>
          <Button variant="ghost" className="text-destructive" onClick={remove}>Opt out</Button>
        </div>
      </div>
    );

  return (
    <div className="space-y-6 text-sm">
      <div className="flex items-center gap-3">
        <span className="flex size-12 items-center justify-center rounded-xl bg-foreground text-background"><CommunityChargerLogo className="size-full" /></span>
        <div>
          <p className="font-bold">Edit your charger</p>
          <p className="text-xs text-muted-foreground">Area {f.district} · {f.cost === "free" ? "Free" : f.price_note || "Small fee"}</p>
        </div>
      </div>
      <label className="flex items-center justify-between gap-3 rounded-md bg-muted p-3 font-medium">
        {f.paused ? "Paused — nobody can find you" : "Hosting is on"}
        <Switch checked={!f.paused} onCheckedChange={(v) => set({ paused: !v })} />
      </label>
      {charger}
      {terms}
      {area}
      <div className="flex flex-wrap gap-2">
        <Button onClick={save} disabled={busy}>
          {busy && <Loader2 className="size-4 animate-spin" />} Save changes
        </Button>
        <Button variant="ghost" onClick={() => { setForm(null); setEditing(false); }}>Cancel</Button>
      </div>
    </div>
  );
}

const DEFAULT_POST =
  "⚡ I've joined RevMate's Community Chargers! If you're an EV driver who's stuck with low range near me, you can ask to use my home charger in an emergency. Nobody sees where I live unless I say yes. Fancy joining? Find it under EV chargers → Community chargers. #CommunityCharger #EV";

function ShareStep({ userId, onDone }: { userId: string; onDone: () => void }) {
  const qc = useQueryClient();
  const [body, setBody] = useState(DEFAULT_POST);
  const [withLogo, setWithLogo] = useState(true);
  const [busy, setBusy] = useState(false);
  async function post() {
    setBusy(true);
    try {
      const id = await createPost({ userId, body: body.trim() });
      if (withLogo) {
        const blob = await (await fetch(chargerLogo.url)).blob();
        const url = await uploadImageBlob("post-images", userId, blob);
        await attachImagesToPost(id, [url]);
      }
      qc.invalidateQueries();
      toast.success("Posted to the feed");
      onDone();
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="space-y-5 text-sm">
      <p className="text-center text-3xl">⚡</p>
      <h2 className="text-center text-lg font-bold">You've earned the Community Charger badge</h2>
      <p className="text-center text-muted-foreground">Want to tell people? It helps the network grow. This is optional, so skip it if you'd rather keep it quiet.</p>
      <Textarea value={body} onChange={(e) => setBody(e.target.value)} rows={6} maxLength={2000} />
      <label className="flex items-center justify-between gap-3 font-medium">
        Add the Community Charger logo
        <Switch checked={withLogo} onCheckedChange={setWithLogo} />
      </label>
      {withLogo && <img src={chargerLogo.url} alt="Lendawatt Community Charger logo" width={1088} height={1088} className="mx-auto w-40 rounded-xl" />}
      <div className="flex gap-2">
        <Button className="flex-1" disabled={busy || !body.trim()} onClick={post}>
          {busy && <Loader2 className="size-4 animate-spin" />} Post to the feed
        </Button>
        <Button variant="ghost" onClick={onDone}>No thanks</Button>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-1 font-medium">{label}</p>
      {children}
    </div>
  );
}

const STATUS: Record<string, string> = {
  pending: "Waiting for a reply", approved: "Approved", declined: "Declined",
  done: "Finished", expired: "Expired", cancelled: "Cancelled",
};

function Requests({ group }: { group: "driver" | "hosting" }) {
  const { user } = useAuth();
  const { data: all = [], isLoading, error, refetch } = useQuery({ queryKey: ["charge-requests", user?.id], queryFn: fetchMyRequests, refetchInterval: 15_000 });
  const data = all.filter((r) => group === "hosting" ? r.role === "host" : r.role === "driver");
  if (isLoading) return <Loader2 className="mx-auto mt-6 size-5 animate-spin" />;
  if (error) return <div role="alert">Couldn't load requests.<Button variant="ghost" onClick={() => void refetch()}>Try again</Button></div>;
  if (!data.length) return <p className="py-6 text-center text-sm text-muted-foreground">No requests yet.</p>;
  return <div className="mt-4 space-y-3">{data.map((r) => <RequestCard key={r.id} r={r} />)}</div>;
}

function RequestCard({ r }: { r: ChargeRequest }) {
  const qc = useQueryClient();
  const [location, setLocation] = useState("");
  const [busy, setBusy] = useState(false);
  async function act(fn: () => Promise<void>, ok: string) {
    setBusy(true);
    try {
      await fn();
      toast.success(ok);
      qc.invalidateQueries({ queryKey: ["charge-requests"] });
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  }
  const handle = r.other_username.replace(/^@/, "");
  return (
    <div className="border-t border-border pt-5 text-sm">
      <div className="flex items-center justify-between gap-2">
        <span className="font-semibold">
          {r.role === "host" ? `${r.other_username} asked to charge` : `You asked ${r.other_username}`}
        </span>
        <span className="flex items-center gap-1 text-xs">
          {r.emergency && <span className="rounded-full bg-destructive/10 px-2 py-0.5 font-semibold text-destructive">Emergency</span>}
          <span className="rounded-full bg-muted px-2 py-0.5">{STATUS[r.status] ?? r.status}</span>
        </span>
      </div>
      <p className="mt-1 text-muted-foreground">
        <Zap className="mr-1 inline size-3.5" />{r.car} · {CONNECTOR_LABEL[r.connector]}{r.range_miles != null ? ` · ${r.range_miles} mi left` : ""}
      </p>
      {r.message && <p className="mt-1 whitespace-pre-line">{r.message}</p>}
      {r.role === "driver" && (r.status === "done" || r.status === "expired") && r.expires_at && r.rating == null && (
        <ReviewForm id={r.id} name={r.other_username} />
      )}

      {r.shared_location && r.status === "approved" && r.expires_at && new Date(r.expires_at).getTime() > Date.now() && (
        <div className="mt-2 rounded-md bg-primary/10 p-2">
          <p className="font-semibold"><MapPin className="mr-1 inline size-4" />{r.role === "host" ? "You shared" : "Meet here"}: {r.shared_location}</p>
          {r.role === "driver" && r.status === "approved" && (
            <div className="my-2 flex flex-wrap gap-2">
              {[
                ["Google Maps", `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(r.shared_location)}`],
                ["Apple Maps", `https://maps.apple.com/?daddr=${encodeURIComponent(r.shared_location)}`],
                ["Waze", `https://waze.com/ul?q=${encodeURIComponent(r.shared_location)}&navigate=yes`],
              ].map(([label, href]) => (
                <Button key={label} size="sm" asChild>
                  <a href={href} target="_blank" rel="noopener noreferrer"><MapPin className="size-4" /> {label}</a>
                </Button>
              ))}
            </div>
          )}
          <p className="text-xs text-muted-foreground">Only you two can see this. It disappears {r.expires_at ? new Date(r.expires_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "soon"}.</p>
        </div>
      )}

      <div className="mt-2 flex flex-wrap gap-2">
        <Button size="sm" variant="outline" asChild>
          <Link to="/u/$username" params={{ username: r.other_username }}>View profile</Link>
        </Button>
        <Button size="sm" variant="outline" asChild>
          <Link to="/messages/$username" params={{ username: handle }}>Message</Link>
        </Button>
        {r.role === "host" && r.status === "pending" && (
          <>
            <Input aria-label="Private meeting address" value={location} onChange={(e) => setLocation(e.target.value)} maxLength={300} placeholder="Private meeting address or map-ready place" className="basis-full" />
            <Button size="sm" disabled={busy || location.trim().length < 3} onClick={() => act(() => respondToRequest(r.id, "approve", location), "Approved — only they can see the location")}>
              Approve and share location
            </Button>
            <Button size="sm" variant="ghost" disabled={busy} onClick={() => act(() => respondToRequest(r.id, "decline"), "Declined")}>Can't help</Button>
          </>
        )}
        {r.role === "driver" && r.status === "pending" && (
          <Button size="sm" variant="ghost" disabled={busy} onClick={() => act(() => respondToRequest(r.id, "cancel"), "Cancelled")}>Cancel</Button>
        )}
        {r.status === "approved" && (
          <Button size="sm" disabled={busy} onClick={() => act(() => respondToRequest(r.id, "done"), "Marked as done — location removed")}>All done</Button>
        )}
      </div>
    </div>
  );
}

function NetworkStats() {
  const { data } = useQuery({ queryKey: ["community-charger-stats"], queryFn: fetchCommunityStats, staleTime: 60_000 });
  if (!data) return null;
  const items: [number, string][] = [
    [data.hosts, data.hosts === 1 ? "Community Charger" : "Community Chargers"],
    [data.ev_drivers, "EV drivers on RevMate"],
    [data.helped, data.helped === 1 ? "driver helped" : "drivers helped"],
  ];
  return (
    <div className="relative mt-8 grid grid-cols-3 divide-x divide-border text-center">
      {items.map(([n, label]) => (
        <div key={label} className="px-2">
          <p className="text-2xl font-extrabold text-primary">{n}</p>
          <p className="text-[11px] leading-tight text-muted-foreground">{label}</p>
        </div>
      ))}
    </div>
  );
}

function SettingsPanel({ userId, onHost }: { userId: string; onHost: () => void }) {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["my-charger-host", userId], queryFn: () => fetchMyHost(userId) });
  const [busy, setBusy] = useState(false);
  if (isLoading) return <Loader2 className="mx-auto mt-6 size-5 animate-spin" />;
  async function update(patch: Partial<ChargerHost>) {
    if (!data) return;
    setBusy(true);
    try {
      await saveMyHost({ ...data, ...patch });
      qc.invalidateQueries({ queryKey: ["my-charger-host", userId] });
      toast.success("Saved");
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  }
  async function leave() {
    if (!confirm("Leave Community Chargers? Your charger details and area will be deleted.")) return;
    setBusy(true);
    try {
      await deleteMyHost(userId);
      qc.invalidateQueries({ queryKey: ["my-charger-host", userId] });
      qc.invalidateQueries({ queryKey: ["community-charger-stats"] });
      toast.success("You've left. Your charger details are deleted.");
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="space-y-6 text-sm">
      <div className="flex items-center gap-3">
        <span className="flex size-12 items-center justify-center rounded-xl bg-foreground text-background"><CommunityChargerLogo className="size-full" /></span>
        <div>
          <p className="font-bold">Your Community Charger settings</p>
          <p className="text-xs text-muted-foreground">You're in control. Change or leave any time.</p>
        </div>
      </div>
      <div className="rounded-md bg-muted p-3">
        <p className="font-semibold">Your location</p>
        <p className="mt-1 text-muted-foreground">
          Joining never shows where you live. Drivers only see a rough distance like "2–5 mi". Your address is only shared when you approve a request and type it in, and only that driver sees it. It's removed after 4 hours or when you tap All done.
        </p>
        {data && <p className="mt-1 text-xs text-muted-foreground">Saved area: {data.district} (rounded to about 1 km)</p>}
      </div>
      {data ? (
        <>
          <label className="flex items-center justify-between gap-3 font-medium">
            Hosting is on
            <Switch checked={!data.paused} disabled={busy} onCheckedChange={(v) => update({ paused: !v })} />
          </label>
          <label className="flex items-center justify-between gap-3 font-medium">
            Show me to drivers searching nearby
            <Switch checked={data.discoverable} disabled={busy} onCheckedChange={(v) => update({ discoverable: v })} />
          </label>
          <p className="-mt-2 text-xs text-muted-foreground">Off means you only appear for emergencies.</p>
          <label className="flex items-center justify-between gap-3 font-medium">
            Planned visits as well as emergencies
            <Switch checked={data.mode === "any"} disabled={busy} onCheckedChange={(v) => update({ mode: v ? "any" : "emergency" })} />
          </label>
          <div className="flex flex-wrap gap-2 border-t pt-3">
            <Button variant="outline" onClick={onHost}>Edit charger, price or area</Button>
            <Button variant="ghost" className="text-destructive" disabled={busy} onClick={leave}>Opt out of Community Chargers</Button>
          </div>
        </>
      ) : (
        <div>
          <p className="text-muted-foreground">You're not hosting. You can still ask members for a charge.</p>
          <Button className="mt-2" onClick={onHost}>Offer my charger</Button>
        </div>
      )}
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-muted p-2">
      <p className="text-muted-foreground">{label}</p>
      <p className="font-semibold">{value}</p>
    </div>
  );
}

function ThankYou({ onPost, onDone }: { onPost: () => void; onDone: () => void }) {
  return (
    <div className="mt-4 overflow-hidden rounded-2xl border border-primary/40 bg-card p-6 text-center text-foreground">
      <div className="relative mx-auto flex size-28 items-center justify-center">
        <span className="absolute inset-0 rounded-full border-2 border-primary" style={{ animation: "cc-ring 1.6s ease-out infinite" }} />
        <span className="absolute inset-0 rounded-full border-2 border-primary" style={{ animation: "cc-ring 1.6s ease-out 0.8s infinite" }} />
        <span className="flex size-24 items-center justify-center rounded-full bg-primary text-primary-foreground" style={{ animation: "cc-pop 0.7s ease-out both" }}>
          <CommunityChargerLogo className="size-full rounded-full" />
        </span>
      </div>
      <h2 className="mt-5 text-2xl font-extrabold" style={{ animation: "cc-pop 0.7s ease-out 0.2s both" }}>Thank you! ⚡</h2>
      <p className="mt-2 text-sm text-muted-foreground">
        You're now a Community Charger and you've earned the badge. You've just made the road a little less lonely for EV drivers near you.
      </p>
      <div className="mt-5 flex flex-col gap-2">
        <Button onClick={onDone}>Done</Button>
        <Button variant="ghost" onClick={onPost}>Tell people on the feed</Button>
      </div>
    </div>
  );
}

function HostReviews({ hostId }: { hostId: string }) {
  const [open, setOpen] = useState(false);
  const { data = [], isLoading } = useQuery({ queryKey: ["host-reviews", hostId], queryFn: () => fetchHostReviews(hostId), enabled: open });
  if (!open) return <button className="mt-2 text-xs font-semibold text-primary" onClick={() => setOpen(true)}>Read reviews</button>;
  if (isLoading) return <Loader2 className="mt-2 size-4 animate-spin text-muted-foreground" />;
  if (!data.length) return <p className="mt-2 text-xs text-muted-foreground">No reviews yet.</p>;
  return (
    <div className="mt-2 space-y-1.5">
      {data.map((v) => (
        <div key={v.id} className="rounded-md bg-muted p-2 text-xs">
          <p className="font-semibold">{v.rating > 0 ? "👍" : "👎"} {v.reviewer_username}</p>
          {v.review && <p className="mt-0.5 text-muted-foreground">{v.review}</p>}
        </div>
      ))}
    </div>
  );
}

function ReviewForm({ id, name }: { id: string; name: string }) {
  const qc = useQueryClient();
  const [rating, setRating] = useState<1 | -1 | null>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  async function send() {
    if (!rating) return;
    setBusy(true);
    try {
      await leaveHostReview(id, rating, text);
      toast.success("Thanks — your review helps others trust the network");
      qc.invalidateQueries({ queryKey: ["charge-requests"] });
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="mt-2 space-y-2 rounded-md border p-2">
      <p className="text-xs font-semibold">How was charging with {name}?</p>
      <div className="flex gap-2">
        <Button size="sm" variant={rating === 1 ? "default" : "outline"} onClick={() => setRating(1)}><ThumbsUp className="size-4" /> Great</Button>
        <Button size="sm" variant={rating === -1 ? "default" : "outline"} onClick={() => setRating(-1)}><ThumbsDown className="size-4" /> Not good</Button>
      </div>
      <Textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={500} rows={2} placeholder="Say a few words for other drivers (optional)" />
      <Button size="sm" disabled={busy || !rating} onClick={send}>Post review</Button>
    </div>
  );
}
