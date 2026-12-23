import chargerLogo from "@/assets/lendawatt-logo.jpg.asset.json";
import { fetchGarage } from "@/lib/garage";
import { defaultChargingCar, chargingCarLabel, chargeMessage, type ChargingVehicle } from "@/lib/evVehicle";
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { searchRadius, bandWithinRadius, RANGE_SAFETY_MILES } from "@/lib/rangeRadius";
import { fetchChargers, boundsAround, kmBetween, type Charger } from "@/lib/evChargers";
import { ChargeRadar } from "@/components/ChargeRadar";
import { fetchOrCreateConversation, sendMessage } from "@/lib/messages";
import { CommunityChargerLogo } from "@/components/CommunityChargerLogo";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  LocateFixed,
  Minus,
  Plus,
  X,
  Loader2,
  Frown,
  MapPin,
  Phone,
  ShieldAlert,
  ThumbsDown,
  ThumbsUp,
  Hand,
  Lock,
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
      { property: "og:image", content: "https://revmate.co.uk/og-ev.png" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { name: "twitter:image", content: "https://revmate.co.uk/og-ev.png" },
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

  // Open straight onto whatever needs attention, so a host tapping a push
  // notification (which may only carry the bare page link) lands on the request.
  const { data: requests = [] } = useChargeRequests();
  const hostWaiting = requests.filter((r) => r.role === "host" && r.status === "pending").length;
  const driverLive = requests.filter((r) => r.role === "driver" && isLive(r));
  const driverApproved = driverLive.filter((r) => r.status === "approved").length;
  const autoRouted = useRef(false);
  useEffect(() => {
    if (autoRouted.current || !requests.length) return;
    if (search.tab && search.tab !== "requests") return;
    if (search.tab === "requests" && search.group) return;
    autoRouted.current = true;
    if (hostWaiting > 0) {
      setGroup("hosting");
      setTab("requests");
    } else if (driverLive.length > 0 || search.tab === "requests") {
      const hasHost = requests.some((r) => r.role === "host" && isLive(r));
      setGroup(driverLive.length > 0 || !hasHost ? "driver" : "hosting");
      setTab("requests");
    }
  }, [requests, hostWaiting, driverLive.length, search.tab, search.group]);
  function openRequests(g: "driver" | "hosting") {
    setGroup(g);
    setTab("requests");
  }
  const onHostRequests = group === "hosting" && tab === "requests";
  const onDriverRequests = group === "driver" && tab === "requests";

  const subTabs =
    group === "driver"
      ? ([["need", "Find a charge"], ["requests", "My requests"]] as const)
      : ([["host", "My charger"], ["requests", "Requests"], ["settings", "Settings"]] as const);

  return (
    <div className="charge-theme min-h-screen">
      <div className="mx-auto max-w-xl px-4 pb-28 pt-3">
        <Link to="/ev-chargers" className="inline-flex min-h-9 items-center gap-1 text-sm text-muted-foreground">
          <ChevronLeft className="size-4" /> EV chargers
        </Link>
        <header className="mt-3 flex items-center gap-3">
          <CommunityChargerLogo className="size-10 shrink-0" />
          <div className="min-w-0">
            <h1 className="text-2xl font-bold leading-tight">Lendawatt</h1>
            <p className="text-sm text-muted-foreground">EV drivers helping each other when range runs low.</p>
          </div>
        </header>

        {!user ? (
          <div className="mt-6 space-y-4">
            <div className="rounded-3xl bg-card p-5">
              <p className="text-lg font-semibold">Run out of range?</p>
              <ol className="mt-3 space-y-3 text-sm">
                {[
                  "Tell us your car and how many miles you've got left.",
                  "We find members nearby who'll lend their home charger, or the nearest public chargers.",
                  "Message the host. They share a meeting place with you only, and nobody's phone number is shared.",
                ].map((t, i) => (
                  <li key={t} className="flex gap-3">
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">{i + 1}</span>
                    <span className="text-muted-foreground">{t}</span>
                  </li>
                ))}
              </ol>
              <Button className="mt-5 h-12 w-full rounded-full text-base" onClick={() => openAuth("Create a free account to join the community charger network.")}>
                Sign in or join free
              </Button>
              <p className="mt-2 text-center text-xs text-muted-foreground">For members aged 18 and over.</p>
            </div>
          </div>
        ) : (
          <>
            {hostWaiting > 0 && !onHostRequests && (
              <button
                type="button"
                onClick={() => openRequests("hosting")}
                className="mt-4 flex w-full items-center gap-3 rounded-3xl bg-primary p-4 text-left text-primary-foreground shadow-[0_0_24px_-6px_var(--color-primary)]"
              >
                <Zap className="size-5 shrink-0" />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{hostWaiting === 1 ? "A driver is waiting for your answer" : `${hostWaiting} drivers are waiting for your answer`}</span>
                  <span className="block text-sm opacity-90">Tap to say yes or no</span>
                </span>
                <ChevronRight className="size-5 shrink-0" />
              </button>
            )}
            {hostWaiting === 0 && driverApproved > 0 && !onDriverRequests && (
              <button
                type="button"
                onClick={() => openRequests("driver")}
                className="mt-4 flex w-full items-center gap-3 rounded-3xl bg-primary p-4 text-left text-primary-foreground"
              >
                <MapPin className="size-5 shrink-0" />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">Your charge is going ahead</span>
                  <span className="block text-sm opacity-90">Tap to see where to go</span>
                </span>
                <ChevronRight className="size-5 shrink-0" />
              </button>
            )}
            <div className="mt-4 grid grid-cols-2 gap-1 rounded-full bg-muted p-1" role="tablist" aria-label="Lendawatt">
              {([
                ["driver", "I need a charge", "need"],
                ["hosting", "My charger", "host"],
              ] as const).map(([g, label, first]) => (
                <button
                  key={g}
                  type="button"
                  role="tab"
                  aria-selected={group === g}
                  onClick={() => { setGroup(g); setTab(first); }}
                  className={`min-h-11 rounded-full text-sm font-semibold transition-colors ${group === g ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}
                >
                  {label}
                  {g === "hosting" && hostWaiting > 0 && <Count n={hostWaiting} active={group === g} />}
                </button>
              ))}
            </div>
            <nav className="mt-4 flex gap-2" aria-label="Sections">
              {subTabs.map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setTab(k)}
                  aria-current={tab === k ? "page" : undefined}
                  className={`min-h-9 rounded-full px-4 text-sm font-semibold transition-colors ${tab === k ? "bg-foreground text-background" : "bg-card text-muted-foreground"}`}
                >
                  {label}
                  {k === "requests" && (group === "hosting" ? hostWaiting : driverLive.length) > 0 && (
                    <Count n={group === "hosting" ? hostWaiting : driverLive.length} active={tab === k} />
                  )}
                </button>
              ))}
            </nav>
            <div className="mt-5">
              {tab === "need" && <NeedCharge onSent={() => setTab("requests")} />}
              {tab === "host" && <HostSetup userId={user.id} onSettings={() => { setGroup("hosting"); setTab("settings"); }} />}
              {tab === "requests" && <Requests group={group} />}
              {tab === "settings" && <SettingsPanel userId={user.id} onHost={() => { setGroup("hosting"); setTab("host"); }} />}
            </div>
          </>
        )}

        {/* Network numbers sit below the main action so "Find a charge" is on screen first. */}
        <NetworkStats />

        <details className="group mt-6 rounded-3xl bg-card p-5 text-sm">
          <summary className="flex cursor-pointer list-none items-center gap-2 font-semibold">
            <ShieldAlert className="size-4 text-primary" /> How it works and staying safe
            <ChevronDown className="ml-auto size-4 transition-transform group-open:rotate-180" />
          </summary>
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

function Count({ n, active }: { n: number; active: boolean }) {
  return (
    <span
      aria-label={`${n} waiting`}
      className={`ml-1.5 inline-flex min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-bold leading-5 ${active ? "bg-background text-foreground" : "bg-primary text-primary-foreground"}`}
    >
      {n}
    </span>
  );
}

function StrandedPanel() {
  return (
    <div className="lw-help mt-4 rounded-3xl bg-card p-5 text-sm">
      <p className="flex items-center gap-2 font-semibold"><Phone className="size-4 text-destructive" /> Stranded right now?</p>
      <p className="mt-2 leading-relaxed text-muted-foreground">
        If you're unsafe, call <a className="font-semibold text-foreground underline" href="tel:999">999</a>. On a motorway, National Highways is on{" "}
        <a className="font-semibold text-foreground underline" href="tel:03001235000">0300 123 5000</a>. Many breakdown services can tow an EV to a charger.{" "}
        <Link to="/ev-chargers" className="font-semibold text-foreground underline">See public chargers on the map</Link>.
      </p>
    </div>
  );
}

/** Plain plug check (no AI): what the driver needs to know about this host's charger. */
function plugFit(carConnector: string, hostConnector: string): { ok: boolean | null; text: string } {
  if (hostConnector === "three_pin")
    return carConnector === "three_pin"
      ? { ok: true, text: "3-pin plug: use your car's portable charging lead. It's slow, about 8–10 miles an hour." }
      : { ok: null, text: "3-pin plug: you'll need your car's portable charging lead. It's slow, about 8–10 miles an hour." };
  if (hostConnector === "type2_tethered")
    return carConnector === "type2"
      ? { ok: true, text: "The host's Type 2 cable plugs straight into your car." }
      : { ok: null, text: "A Type 2 cable is attached. It fits almost every EV sold in the UK since about 2015. Some older cars, like early Nissan Leafs, use Type 1." };
  if (hostConnector === "type2_socket")
    return { ok: carConnector === "type2" ? true : null, text: "Type 2 socket: bring your own Type 2 charging cable." };
  return { ok: null, text: "Check plugs and cables with the host before you travel." };
}

const MILES_QUICK = [5, 10, 20, 30, 50];
const FLOW_STEPS = ["Your car", "Range", "Location", "Chargers"];

/** Big, friendly miles input: tap to type, − / + (hold to repeat), quick picks and a battery bar. */
function MilesPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const n = value ? Number(value) : 0;
  const hold = useRef<number | null>(null);
  const set = (next: number) => onChange(String(Math.max(0, Math.min(400, next))));
  const start = (delta: number) => {
    set(n + delta);
    let cur = n + delta;
    const stopAt = Date.now();
    hold.current = window.setInterval(() => {
      cur = Math.max(0, Math.min(400, cur + delta * (Date.now() - stopAt > 1200 ? 5 : 1)));
      onChange(String(cur));
    }, 120);
  };
  const stop = () => {
    if (hold.current) window.clearInterval(hold.current);
    hold.current = null;
  };
  useEffect(() => stop, []);
  const pct = Math.min(100, (n / 150) * 100);
  const tone = n <= 10 ? "bg-red-500" : n <= 25 ? "bg-amber-400" : "bg-primary";
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          aria-label="Fewer miles"
          onPointerDown={() => start(-1)}
          onPointerUp={stop}
          onPointerLeave={stop}
          onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && set(n - 1)}
          className="flex size-14 shrink-0 items-center justify-center rounded-full bg-card text-foreground active:scale-95"
        >
          <Minus className="size-6" />
        </button>
        <label className="flex min-w-0 flex-1 flex-col items-center">
          <span className="sr-only">Miles left</span>
          <input
            key={value === "" ? "empty" : "n"}
            inputMode="numeric"
            enterKeyHint="done"
            value={value}
            onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 3))}
            placeholder="0"
            aria-label="Miles left"
            className="lw-miles w-full bg-transparent text-center text-7xl font-bold tabular-nums text-foreground outline-none transition-transform duration-150 placeholder:text-muted-foreground/40 focus:scale-105"
          />
          <span className="text-sm font-medium text-muted-foreground">miles left</span>
        </label>
        <button
          type="button"
          aria-label="More miles"
          onPointerDown={() => start(1)}
          onPointerUp={stop}
          onPointerLeave={stop}
          onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && set(n + 1)}
          className="flex size-14 shrink-0 items-center justify-center rounded-full bg-card text-foreground active:scale-95"
        >
          <Plus className="size-6" />
        </button>
      </div>
      <div className="mx-auto flex max-w-xs items-center gap-1.5" aria-hidden>
        <div className="h-5 flex-1 overflow-hidden rounded-md border-2 border-muted-foreground/40 p-0.5">
          <div className={`h-full rounded-sm transition-all duration-500 ease-out ${tone}`} style={{ width: `${Math.max(pct, n > 0 ? 4 : 0)}%` }} />
        </div>
        <span className="h-2.5 w-1 rounded-r bg-muted-foreground/40" />
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        {MILES_QUICK.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => set(q)}
            aria-pressed={n === q}
            className={`min-h-10 min-w-14 rounded-full px-4 text-sm font-semibold transition-colors ${n === q ? "bg-primary text-primary-foreground" : "bg-card"}`}
          >
            {q}
          </button>
        ))}
      </div>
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
  const [asking, setAsking] = useState(false);
  const [publicNear, setPublicNear] = useState<{ c: Charger; miles: number }[] | null>(null);
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);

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
    setStep(3);
  }
  async function byPostcode() {
    if (!postcode.trim()) return;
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

  function close() {
    setOpen(false);
    setStep(0);
    setHosts(null);
    setPicked(null);
    setAsking(false);
    setPublicNear(null);
  }
  function back() {
    if (asking) return setAsking(false);
    if (picked) return setPicked(null);
    if (step === 0) return close();
    if (step === 3) setHosts(null);
    setStep(step - 1);
  }
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);
  useEffect(() => { scrollRef.current?.scrollTo({ top: 0 }); }, [step, picked, asking]);

  const title = asking && picked ? `Message ${picked.username}` : picked ? picked.username : FLOW_STEPS[step];
  const fit = picked ? plugFit(connector, picked.connector) : null;

  return (
    <>
      <div className="rounded-3xl bg-card p-6">
        <p className="text-xl font-bold">Low on range?</p>
        <p className="mt-1 text-sm text-muted-foreground">Find a member's home charger or a public charger you can reach. It takes about a minute.</p>
        <Button className="mt-5 h-14 w-full rounded-full text-base" onClick={() => setOpen(true)}>
          <Zap className="size-5" /> Find a charge
        </Button>
      </div>

      {open && (
        <div role="dialog" aria-modal="true" aria-label="Find a charge" className="charge-theme fixed inset-x-0 top-0 z-[60] flex h-[100dvh] flex-col overscroll-contain bg-background">
          <div className="flex items-center gap-2 px-3 pb-2 pt-[max(0.75rem,env(safe-area-inset-top))]">
            <button type="button" onClick={back} aria-label="Back" className="flex size-10 items-center justify-center rounded-full hover:bg-card">
              <ChevronLeft className="size-6" />
            </button>
            <p className="min-w-0 flex-1 truncate text-center text-base font-semibold">{title}</p>
            <button type="button" onClick={close} aria-label="Close" className="flex size-10 items-center justify-center rounded-full hover:bg-card">
              <X className="size-5" />
            </button>
          </div>
          <div className="mx-auto flex w-full max-w-md gap-1.5 px-4" aria-label={`Step ${step + 1} of ${FLOW_STEPS.length}`}>
            {FLOW_STEPS.map((s, i) => (
              <span key={s} className={`h-1 flex-1 rounded-full transition-colors duration-300 ${i <= step ? "bg-primary" : "bg-muted"}`} />
            ))}
          </div>

          <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto">
            <div key={`${step}-${picked?.host_id ?? ""}-${asking}`} className="mx-auto w-full max-w-md animate-in fade-in slide-in-from-right-4 px-4 pb-8 pt-6 duration-300">
              {step === 0 && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-2xl font-bold">Which car needs a charge?</h2>
                    <p className="mt-1 text-sm text-muted-foreground">So we can check it fits the charger.</p>
                  </div>
                  <div className="grid gap-2" role="radiogroup" aria-label="Car needing a charge">
                    {[...cars.filter((c) => c.ownership_status === "current").map((c) => ({ id: c.id, label: chargingCarLabel(c), sub: c.nickname })), { id: "other", label: "Another car", sub: "Helping a friend or a car not in your garage" }].map((o) => (
                      <button
                        key={o.id}
                        type="button"
                        role="radio"
                        aria-checked={carId === o.id}
                        onClick={() => { setSelectedId(o.id); setConnector("not_sure"); }}
                        className={`flex min-h-16 items-center gap-3 rounded-2xl p-4 text-left transition-colors ${carId === o.id ? "bg-primary text-primary-foreground" : "bg-card"}`}
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-semibold">{o.label || "Your car"}</span>
                          {o.sub && <span className={`block truncate text-xs ${carId === o.id ? "text-primary-foreground/80" : "text-muted-foreground"}`}>{o.sub}</span>}
                        </span>
                        {carId === o.id && <Check className="size-5 shrink-0" aria-hidden />}
                      </button>
                    ))}
                  </div>
                  {carId === "other" && (
                    <div className="grid grid-cols-2 gap-2">
                      {([["make", "Make", 40], ["model", "Model", 60]] as const).map(([k, ph, max]) => (
                        <Input
                          key={k}
                          aria-label={`Car ${k}`}
                          placeholder={ph}
                          maxLength={max}
                          value={otherCar?.[k] ?? ""}
                          onChange={(e) => setOtherCar({ make: "", model: "", year: null, trim: null, spec: null, ...otherCar, [k]: e.target.value })}
                          className="h-12 rounded-2xl"
                        />
                      ))}
                    </div>
                  )}
                  <div>
                    <p className="text-sm font-semibold">How does it charge at home?</p>
                    <div className="mt-2 flex flex-wrap gap-2" role="radiogroup" aria-label="Your car's AC connection">
                      {([["type2", "Type 2"], ["three_pin", "3-pin lead"], ["not_sure", "Not sure"]] as const).map(([v, l]) => (
                        <button
                          key={v}
                          type="button"
                          role="radio"
                          aria-checked={connector === v}
                          onClick={() => setConnector(v)}
                          className={`min-h-10 rounded-full px-4 text-sm font-semibold transition-colors ${connector === v ? "bg-primary text-primary-foreground" : "bg-card"}`}
                        >
                          {l}
                        </button>
                      ))}
                    </div>
                    <p className="mt-2 text-xs text-muted-foreground">Most EVs in the UK use Type 2.</p>
                  </div>
                  {carsLoading && <p className="text-sm text-muted-foreground">Loading your garage…</p>}
                  {carsError && <p role="alert" className="text-sm text-destructive">Couldn't load your garage. You can enter another car.</p>}
                </div>
              )}

              {step === 1 && (
                <div className="space-y-8">
                  <div className="text-center">
                    <h2 className="text-2xl font-bold">How far can you go?</h2>
                    <p className="mt-1 text-sm text-muted-foreground">We keep {RANGE_SAFETY_MILES} miles spare in case the range is optimistic.</p>
                  </div>
                  <MilesPicker value={milesLeft} onChange={setMilesLeft} />
                  <p className="min-h-5 text-center text-sm text-muted-foreground" aria-live="polite">
                    {milesLeft
                      ? radius > 0
                        ? `We'll look within ${radius} miles.`
                        : "That's very low. We'll show only the closest help, and call your breakdown cover too."
                      : " "}
                  </p>
                  <div>
                    <p className="text-sm font-semibold">Can you reach a public charger?</p>
                    <div className="mt-2 grid grid-cols-2 gap-2" role="radiogroup" aria-label="Is this an emergency?">
                      {([[true, "No, it's urgent", "Show hosts who help in emergencies"], [false, "Yes, planning ahead", "Show all hosts"]] as const).map(([v, t, sub]) => (
                        <button
                          key={String(v)}
                          type="button"
                          role="radio"
                          aria-checked={emergency === v}
                          onClick={() => setEmergency(v)}
                          className={`min-h-20 rounded-2xl p-3 text-left transition-colors ${emergency === v ? "bg-primary text-primary-foreground" : "bg-card"}`}
                        >
                          <span className="block text-sm font-semibold">{t}</span>
                          <span className={`mt-0.5 block text-xs ${emergency === v ? "text-primary-foreground/80" : "text-muted-foreground"}`}>{sub}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {step === 2 && (busy ? (
                <ChargeRadar label="Searching for chargers near you…" />
              ) : (
                <div className="space-y-5">
                  <div>
                    <h2 className="text-2xl font-bold">Where are you?</h2>
                    <p className="mt-1 text-sm text-muted-foreground">Rounded to about 1 km, used for this search only and not saved.</p>
                  </div>
                  <Button className="h-14 w-full rounded-full text-base" onClick={byGps} disabled={busy}>
                    <LocateFixed className="size-5" /> Use where I am
                  </Button>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="h-px flex-1 bg-border" /> or <span className="h-px flex-1 bg-border" />
                  </div>
                  <form onSubmit={(e) => { e.preventDefault(); void byPostcode(); }} className="flex gap-2">
                    <Input className="h-12 flex-1 rounded-full px-5 text-base" value={postcode} onChange={(e) => setPostcode(e.target.value)} placeholder="Postcode, e.g. GL52" autoComplete="postal-code" />
                    <Button type="submit" variant="outline" className="h-12 rounded-full px-5" disabled={!postcode.trim()}>Search</Button>
                  </form>
                </div>
              ))}

              {step === 3 && !picked && (
                <div className="space-y-4">
                  <h2 className="text-2xl font-bold">{hosts && hosts.length > 0 ? `${hosts.length} host${hosts.length === 1 ? "" : "s"} in reach` : "Chargers near you"}</h2>
                  {hosts && hosts.length === 0 && publicNear === null && <ChargeRadar label="Checking public chargers nearby…" />}
                  {hosts?.map((h, i) => (
                    <button
                      key={h.host_id}
                      type="button"
                      onClick={() => setPicked(h)}
                      style={{ animationDelay: `${i * 60}ms` }}
                      className="flex w-full animate-in fade-in slide-in-from-bottom-2 fill-mode-both items-center gap-3 rounded-2xl bg-card p-4 text-left"
                    >
                      <HostAvatar name={h.username} src={h.avatar_url} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold">{h.username}</p>
                        <p className="mt-0.5 text-xs text-muted-foreground">{h.kw} kW · {h.cost === "free" ? "Free" : "Small fee"}{h.thumbs_up > 0 ? ` · ${h.thumbs_up} thumbs up` : ""}</p>
                      </div>
                      <span className="shrink-0 rounded-full bg-primary/15 px-2.5 py-1 text-xs font-semibold text-primary">{h.band}</span>
                      <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                    </button>
                  ))}
                  {hosts && hosts.length === 0 && publicNear && publicNear.length > 0 && (
                    <>
                      <p className="text-sm text-muted-foreground">No Lendawatt hosts in range yet. These public chargers are within reach:</p>
                      {publicNear.map(({ c, miles: m }, i) => (
                        <a
                          key={c.id}
                          href={`https://www.google.com/maps/dir/?api=1&destination=${c.lat},${c.lng}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ animationDelay: `${i * 60}ms` }}
                          className="flex animate-in fade-in slide-in-from-bottom-2 fill-mode-both items-center gap-3 rounded-2xl bg-card p-4"
                        >
                          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary"><Zap className="size-5" /></span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-semibold">{c.name}</span>
                            <span className="block truncate text-xs text-muted-foreground">{[c.operator, c.maxKw ? `${c.maxKw} kW` : null, c.fee === "free" ? "Free" : null].filter(Boolean).join(" · ") || "Public charger"}</span>
                          </span>
                          <span className="shrink-0 text-sm font-semibold">{m.toFixed(1)} mi</span>
                        </a>
                      ))}
                    </>
                  )}
                  {hosts && hosts.length === 0 && publicNear && publicNear.length === 0 && (
                    <div className="rounded-3xl bg-card p-6 text-center">
                      <Frown className="mx-auto size-12 text-primary" aria-hidden />
                      <p className="mt-3 text-lg font-semibold">Nothing in reach right now</p>
                      <p className="mt-1 text-sm text-muted-foreground">We couldn't find a host or a public charger within your range. Here's who can help.</p>
                      <div className="mt-5 grid gap-2">
                        <Button asChild className="h-12 rounded-full"><a href="tel:999">Unsafe? Call 999</a></Button>
                        <Button asChild variant="outline" className="h-auto min-h-12 whitespace-normal rounded-full"><a href="tel:03001235000">Motorway: National Highways 0300 123 5000</a></Button>
                      </div>
                      <p className="mt-3 text-xs text-muted-foreground">Many breakdown services can tow an EV to a charger, so call your breakdown cover too.</p>
                    </div>
                  )}
                </div>
              )}

              {step === 3 && picked && !asking && (
                <div className="space-y-5">
                  <div className="flex items-center gap-3">
                    <HostAvatar name={picked.username} src={picked.avatar_url} size="lg" />
                    <div className="min-w-0">
                      <p className="truncate text-xl font-bold">{picked.username}</p>
                      <p className="text-sm font-semibold text-primary">{picked.band}</p>
                    </div>
                  </div>
                  <dl className="grid grid-cols-3 divide-x divide-border rounded-2xl bg-card py-3 text-center">
                    <div className="px-1"><dd className="font-semibold">{picked.kw} kW</dd><dt className="text-[11px] text-muted-foreground">Speed</dt></div>
                    <div className="px-1"><dd className="font-semibold">{picked.cost === "free" ? "Free" : "Small fee"}</dd><dt className="text-[11px] text-muted-foreground">Cost</dt></div>
                    <div className="px-1"><dd className="truncate font-semibold">{({ small: "Small car", large: "Most cars", van: "Vans & SUVs" } as Record<string, string>)[picked.fits] ?? FITS_LABEL[picked.fits] ?? "—"}</dd><dt className="text-[11px] text-muted-foreground">Space</dt></div>
                  </dl>
                  <div className="rounded-2xl bg-card p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Plug</p>
                    <p className="mt-1 font-semibold">{CONNECTOR_LABEL[picked.connector]}</p>
                    {fit && (
                      <p className={`mt-2 text-sm ${fit.ok ? "text-primary" : "text-muted-foreground"}`}>
                        {fit.ok ? "✓ " : ""}{fit.text}
                      </p>
                    )}
                    <p className="mt-2 text-xs text-muted-foreground">For {carLabel || "your car"}{milesLeft ? ` · ${milesLeft} miles left` : ""}</p>
                  </div>
                  {picked.cost !== "free" && picked.price_note && <p className="text-sm text-muted-foreground">Price: {picked.price_note}</p>}
                  {picked.notes && <p className="rounded-2xl bg-card p-4 text-sm">{picked.notes}</p>}
                  <HostReviews hostId={picked.host_id} />
                </div>
              )}

              {step === 3 && picked && asking && (
                <AskForm host={picked} emergency={emergency} initialRange={milesLeft} initialCar={carLabel} connector={connector} onClose={() => setAsking(false)} onSent={() => { close(); onSent(); }} />
              )}
            </div>
          </div>

          {!(step === 3 && (asking || !picked)) && !(step === 2) && (
            <div className="border-t border-border bg-background px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
              <div className="mx-auto max-w-md">
                {step === 0 && (
                  <Button className="h-14 w-full rounded-full text-base" disabled={!ready} onClick={() => setStep(1)}>
                    Next <ChevronRight className="size-5" />
                  </Button>
                )}
                {step === 1 && (
                  <Button className="h-14 w-full rounded-full text-base" disabled={!milesLeft} onClick={() => setStep(2)}>
                    Next <ChevronRight className="size-5" />
                  </Button>
                )}
                {step === 3 && picked && !asking && (
                  <Button className="h-14 w-full rounded-full text-base" disabled={!ready} onClick={() => setAsking(true)}>
                    Message {picked.username}
                  </Button>
                )}
              </div>
            </div>
          )}
        </div>
      )}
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
            `Lendawatt request${preset !== "planned" && emergency ? " (emergency)" : ""}\nCar: ${car}\nConnection: ${CONNECTOR_LABEL[connector]}${range ? ` · ${range} miles left` : ""}\n\n${message}\n\nAnswer in Lendawatt: /ev-chargers/community?tab=requests`,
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
      <Button className="mx-auto flex h-12 w-full max-w-xs rounded-full" onClick={send} disabled={busy || !agree || !car.trim() || !message.trim() || message.length > 500}>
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
  async function fillCurrentArea() {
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
        <li className="flex gap-2.5"><Zap className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />Help a stranded EV driver with your home charger, for free or for a small fee.</li>
        <li className="flex gap-2.5"><Lock className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />Nobody sees where you live. Drivers only see a rough distance until you approve them.</li>
        <li className="flex gap-2.5"><Hand className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />You say yes or no to every request, and you can pause any time.</li>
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
        <Button type="button" variant="outline" className="mt-2 w-full" onClick={() => void fillCurrentArea()} disabled={busy}>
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
            <p className="font-bold">You're a Community Charger</p>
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
  "I've joined RevMate's Community Chargers! If you're an EV driver who's stuck with low range near me, you can ask to use my home charger in an emergency. Nobody sees where I live unless I say yes. Fancy joining? Find it under EV chargers → Community chargers. #CommunityCharger #EV";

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
      <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-primary/15 text-primary"><Zap className="size-6" aria-hidden /></span>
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

/** Plain-English status words, written from the viewer's side of the request. */
function statusText(r: ChargeRequest): { label: string; tone: "action" | "good" | "wait" | "off" } {
  const name = r.other_username;
  switch (r.status) {
    case "pending":
      return r.role === "host" ? { label: "Wants to charge", tone: "action" } : { label: `Waiting for ${name}`, tone: "wait" };
    case "approved":
      return { label: "Going ahead", tone: "good" };
    case "declined":
      return { label: r.role === "host" ? "You said no" : "Can't help this time", tone: "off" };
    case "done":
      return { label: "Finished", tone: "off" };
    case "expired":
      return { label: r.shared_location || r.expires_at ? "Ended" : "No reply in time", tone: "off" };
    case "cancelled":
      return { label: r.role === "host" ? "They cancelled" : "You cancelled", tone: "off" };
    default:
      return { label: r.status, tone: "off" };
  }
}

const TONE: Record<"action" | "good" | "wait" | "off", string> = {
  action: "bg-primary text-primary-foreground",
  good: "border border-primary text-primary",
  wait: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  off: "bg-muted text-muted-foreground",
};

const isLive = (r: ChargeRequest) => r.status === "pending" || r.status === "approved";

function ago(iso: string) {
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60_000));
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs} hr${hrs === 1 ? "" : "s"} ago`;
  return new Date(iso).toLocaleDateString([], { day: "numeric", month: "short" });
}

/** Shared query so the page header, badges and list all agree. */
function useChargeRequests() {
  const { user } = useAuth();
  return useQuery({ queryKey: ["charge-requests", user?.id], queryFn: fetchMyRequests, enabled: !!user, refetchInterval: 15_000 });
}

function Requests({ group }: { group: "driver" | "hosting" }) {
  const { data: all = [], isLoading, error, refetch } = useChargeRequests();
  const [showPast, setShowPast] = useState(false);
  const data = all.filter((r) => (group === "hosting" ? r.role === "host" : r.role === "driver"));
  if (isLoading) return <Loader2 className="mx-auto mt-6 size-5 animate-spin" />;
  if (error)
    return (
      <div role="alert" className="rounded-3xl bg-card p-5 text-center text-sm">
        Couldn't load requests.
        <Button variant="ghost" onClick={() => void refetch()}>Try again</Button>
      </div>
    );
  const needs = data.filter((r) => r.role === "host" && r.status === "pending");
  const live = data.filter((r) => isLive(r) && !needs.includes(r));
  const past = data.filter((r) => !isLive(r));
  if (!data.length)
    return (
      <div className="rounded-3xl bg-card p-6 text-center">
        <p className="font-semibold">{group === "hosting" ? "No one has asked yet" : "No requests yet"}</p>
        <p className="mt-1 text-sm text-muted-foreground">
          {group === "hosting"
            ? "When a driver asks to use your charger, it shows here and you get a notification."
            : "Ask a nearby host from Find a charge. Their answer shows here."}
        </p>
      </div>
    );
  return (
    <div className="space-y-6">
      {needs.length > 0 && (
        <section aria-label="Needs your answer" className="space-y-3">
          <h2 className="px-1 text-sm font-semibold">Needs your answer</h2>
          {needs.map((r) => <RequestCard key={r.id} r={r} />)}
        </section>
      )}
      {live.length > 0 && (
        <section aria-label="Active" className="space-y-3">
          <h2 className="px-1 text-sm font-semibold">{group === "hosting" ? "Going ahead" : "Active"}</h2>
          {live.map((r) => <RequestCard key={r.id} r={r} />)}
        </section>
      )}
      {past.length > 0 && (
        <section aria-label="Past requests">
          <button
            type="button"
            onClick={() => setShowPast((v) => !v)}
            aria-expanded={showPast}
            className="flex min-h-11 w-full items-center gap-2 px-1 text-sm font-semibold text-muted-foreground"
          >
            Past ({past.length})
            <ChevronDown className={`ml-auto size-4 transition-transform ${showPast ? "rotate-180" : ""}`} />
          </button>
          {showPast && <div className="mt-2 space-y-3">{past.map((r) => <RequestCard key={r.id} r={r} />)}</div>}
        </section>
      )}
    </div>
  );
}

function RequestCard({ r }: { r: ChargeRequest }) {
  const qc = useQueryClient();
  const [location, setLocation] = useState("");
  const [busy, setBusy] = useState(false);
  const [saying, setSaying] = useState(false);
  const [finishing, setFinishing] = useState(false);
  async function act(fn: () => Promise<void>, ok: string) {
    setBusy(true);
    try {
      await fn();
      toast.success(ok);
      setSaying(false);
      setFinishing(false);
      await qc.invalidateQueries({ queryKey: ["charge-requests"] });
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  }
  const handle = r.other_username.replace(/^@/, "");
  const st = statusText(r);
  const live = isLive(r);
  const showPlace = !!r.shared_location && r.status === "approved" && (!r.expires_at || new Date(r.expires_at).getTime() > Date.now());
  const hostPending = r.role === "host" && r.status === "pending";

  return (
    <article className={`rounded-3xl bg-card p-4 text-sm ${hostPending ? "ring-2 ring-primary" : ""} ${live ? "" : "opacity-80"}`}>
      <div className="flex items-center gap-3">
        <Link to="/u/$username" params={{ username: handle }} aria-label={`View ${r.other_username}'s profile`}>
          <HostAvatar name={r.other_username} src={r.other_avatar} />
        </Link>
        <div className="min-w-0 flex-1">
          <Link to="/u/$username" params={{ username: handle }} className="block truncate text-base font-semibold">
            {r.other_username}
          </Link>
          <p className="text-xs text-muted-foreground">
            {r.role === "host" ? "Asked to use your charger" : "You asked to charge"} · {ago(r.created_at)}
          </p>
        </div>
        <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${TONE[st.tone]}`}>{st.label}</span>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5 text-xs">
        {r.emergency && <span className="rounded-full bg-destructive/10 px-2.5 py-1 font-semibold text-destructive">Emergency</span>}
        <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1"><Zap className="size-3" />{r.car}</span>
        <span className="rounded-full bg-muted px-2.5 py-1">{CONNECTOR_LABEL[r.connector] ?? r.connector}</span>
        {r.range_miles != null && <span className="rounded-full bg-muted px-2.5 py-1">{r.range_miles} miles left</span>}
      </div>

      {r.message && live && (
        <p className="mt-3 whitespace-pre-line rounded-2xl bg-muted px-3.5 py-2.5 leading-snug">{r.message}</p>
      )}

      {showPlace && (
        <div className="mt-3 rounded-2xl bg-primary/10 p-3.5">
          <p className="text-xs font-semibold uppercase tracking-wide text-primary">{r.role === "host" ? "You shared" : "Meet here"}</p>
          <p className="mt-1 flex items-start gap-1.5 text-base font-semibold"><MapPin className="mt-0.5 size-4 shrink-0" />{r.shared_location}</p>
          {r.role === "driver" && (
            <div className="mt-3 grid grid-cols-3 gap-2">
              {[
                ["Google", `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(r.shared_location ?? "")}`],
                ["Apple", `https://maps.apple.com/?daddr=${encodeURIComponent(r.shared_location ?? "")}`],
                ["Waze", `https://waze.com/ul?q=${encodeURIComponent(r.shared_location ?? "")}&navigate=yes`],
              ].map(([label, href]) => (
                <Button key={label} size="sm" className="rounded-full" asChild>
                  <a href={href} target="_blank" rel="noopener noreferrer">{label}</a>
                </Button>
              ))}
            </div>
          )}
          <p className="mt-2 text-xs text-muted-foreground">
            Only you two can see this. It's removed at {r.expires_at ? new Date(r.expires_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "the end"}.
          </p>
        </div>
      )}

      {r.role === "driver" && r.status === "pending" && (
        <p className="mt-3 text-muted-foreground">We've let {r.other_username} know. You'll get a notification when they answer.</p>
      )}

      {hostPending && !saying && (
        <div className="mt-4 grid gap-2">
          <Button className="h-12 rounded-full text-base" disabled={busy} onClick={() => setSaying(true)}>
            <Check className="size-5" /> Yes, I can help
          </Button>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" className="h-11 rounded-full" asChild>
              <Link to="/messages/$username" params={{ username: handle }}>Reply in chat</Link>
            </Button>
            <Button variant="outline" className="h-11 rounded-full" disabled={busy} onClick={() => act(() => respondToRequest(r.id, "decline"), "Sent. They'll look for someone else.")}>
              Can't help
            </Button>
          </div>
        </div>
      )}

      {hostPending && saying && (
        <div className="mt-4 rounded-2xl bg-muted p-3.5">
          <label htmlFor={`place-${r.id}`} className="font-semibold">Where should they come?</label>
          <p className="mt-0.5 text-xs text-muted-foreground">An address or postcode their maps app can find. Only {r.other_username} sees it, and it's removed after 4 hours.</p>
          <Textarea
            id={`place-${r.id}`}
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            maxLength={300}
            rows={2}
            autoFocus
            placeholder="e.g. 12 Oak Road, LS6 2AB"
            className="mt-2 bg-background"
          />
          <Button
            className="mt-3 h-12 w-full rounded-full text-base"
            disabled={busy || location.trim().length < 3}
            onClick={() => act(() => respondToRequest(r.id, "approve", location.trim()), `Done. ${r.other_username} can now see where to come.`)}
          >
            {busy ? <Loader2 className="size-4 animate-spin" /> : <MapPin className="size-4" />} Send and say yes
          </Button>
          <Button variant="ghost" className="mt-1 w-full rounded-full" onClick={() => setSaying(false)}>Back</Button>
        </div>
      )}

      {!hostPending && live && (
        <div className="mt-4 grid grid-cols-2 gap-2">
          <Button variant="outline" className="h-11 rounded-full" asChild>
            <Link to="/messages/$username" params={{ username: handle }}>Message</Link>
          </Button>
          {r.status === "pending" ? (
            <Button variant="outline" className="h-11 rounded-full" disabled={busy} onClick={() => act(() => respondToRequest(r.id, "cancel"), "Request cancelled")}>
              Cancel request
            </Button>
          ) : (
            <Button variant="outline" className="h-11 rounded-full" disabled={busy} onClick={() => setFinishing(true)}>
              Charge finished
            </Button>
          )}
        </div>
      )}

      {finishing && r.status === "approved" && (
        <div className="mt-3 rounded-2xl bg-muted p-3.5" role="alertdialog" aria-label="Finish this charge">
          <p className="font-semibold">Has the charge finished?</p>
          <p className="mt-0.5 text-xs text-muted-foreground">This closes the request and removes the address for you both.</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Button variant="ghost" className="h-11 rounded-full" onClick={() => setFinishing(false)}>Not yet</Button>
            <Button className="h-11 rounded-full" disabled={busy} onClick={() => act(() => respondToRequest(r.id, "done"), "Finished. Thanks for using Lendawatt.")}>
              Yes, finished
            </Button>
          </div>
        </div>
      )}

      {r.role === "driver" && (r.status === "done" || r.status === "expired") && r.expires_at && r.rating == null && (
        <div className="mt-3"><ReviewForm id={r.id} name={r.other_username} /></div>
      )}
    </article>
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
      <h2 className="mt-5 text-2xl font-extrabold" style={{ animation: "cc-pop 0.7s ease-out 0.2s both" }}>Thank you!</h2>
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
          <p className="flex items-center gap-1.5 font-semibold">{v.rating > 0 ? <ThumbsUp className="size-3.5" aria-hidden /> : <ThumbsDown className="size-3.5" aria-hidden />} {v.reviewer_username}</p>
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
