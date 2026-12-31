import { BusinessIdentityImage } from "@/components/BusinessIdentityImage";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  Activity,
  ArrowRight,
  AudioLines,
  ScanLine,
  SlidersHorizontal,
  BadgeCheck,
  Phone,
  Star,
  Car,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  MessageCircleQuestion,
  Search,
  Sparkles,
  Store,
  Users,
  Zap,
} from "lucide-react";
import {
  Ban,
  BellRing,
  CircleHelp,
  CirclePause,
  CircleX,
  Clock,
  Cog,
  Droplet,
  Fuel,
  Gauge,
  Layers,
  Leaf,
  Lock,
  MessageSquareOff,
  MessageSquareText,
  Minus,
  Plug,
  Repeat,
  Snail,
  Snowflake,
  Sun,
  Thermometer,
  TrendingUp,
  TriangleAlert,
  Wind,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import "./diagnose.css";
import { useAuth } from "@/hooks/useAuth";
import { useAuthModal } from "@/hooks/useAuthModal";
import { CreatePostModal } from "@/components/CreatePostModal";
import { MakeSelect } from "@/components/MakeSelect";
import { ModelSelect } from "@/components/ModelSelect";
import { fetchGarage } from "@/lib/garage";
import { modelPowertrain } from "@/lib/ukModels";
import { fetchCommonIssues, issueSystemName } from "@/lib/diagnostics";
import {
  areasFor,
  diagnose,
  findArea,
  POWERTRAIN_LABEL,
  powertrainFromFuel,
  powertrainFromText,
  gearboxAnswer,
  gearboxFromTransmission,
  worse,
  type Gearbox,
  type Powertrain,
  helpPostText,
  questionsFor,
  URGENCY_LABEL,
  type Answer,
  type Area,
  type RankedCause,
  type Urgency,
} from "@/lib/diagnosis";
import {
  AiAuthError,
  askAi,
  MAX_AI_ROUNDS,
  useAiDiagnosisEnabled,
  type AiCause,
  type AiResult,
} from "@/lib/aiDiagnosis";
import { seo } from "@/lib/seo";
import { EmojiIcon } from "@/components/EmojiIcon";
import { DashIcon } from "@/components/DashIcon";
import { fetchMyArea, BUSINESS_CATEGORY_LABELS, postcodeDistrict } from "@/lib/businesses";
import { coverageLabel, whereLabel } from "@/lib/businessDiscovery";
import { faultCategories, fetchFaultBusinesses, type FaultBusiness } from "@/lib/faultBusinesses";
import { readDescription } from "@/lib/describeIt";
import { causesFor, type CodeInfo } from "@/lib/faultCodes";
import { ConsentGate } from "@/components/FeatureConsent";
import { forgetOneOffConsent, hasConsent, mayCall, onConsentChange } from "@/lib/featureConsent";

const GEARBOX_CHOICES: Choice<Gearbox>[] = [
  { id: "manual", label: "Manual", sub: "Clutch pedal", icon: Cog, tile: "bg-slate-500" },
  { id: "auto", label: "Automatic", sub: "Not dual-clutch", icon: Gauge, tile: "bg-blue-500" },
  { id: "dsg", label: "Dual-clutch", sub: "DSG, S tronic", icon: Layers, tile: "bg-violet-500" },
];

const FUEL_CHOICES: Choice<Powertrain>[] = [
  { id: "petrol", label: "Petrol", icon: Fuel, tile: "bg-emerald-500" },
  { id: "diesel", label: "Diesel", icon: Droplet, tile: "bg-neutral-700" },
  { id: "hybrid", label: "Hybrid", icon: Leaf, tile: "bg-teal-500" },
  { id: "electric", label: "Electric", icon: Zap, tile: "bg-sky-500" },
];

/**
 * An icon and colour for answers that don't have a dashboard light or emoji,
 * so every answer row looks the same. Keyed by "question.option", then option.
 */
const OPTION_ICON: Record<string, [LucideIcon, string]> = {
  not_sure: [CircleHelp, "bg-neutral-400 dark:bg-neutral-600"],
  "where_fails.ac": [Plug, "bg-emerald-500"],
  "where_fails.dc": [Zap, "bg-sky-500"],
  "where_fails.both": [Repeat, "bg-violet-500"],
  "ac_settings.found": [Clock, "bg-amber-500"],
  "ac_settings.none": [CircleCheck, "bg-emerald-500"],
  "dc_conditions.cold_full": [Snowflake, "bg-sky-500"],
  "dc_conditions.warm": [Sun, "bg-amber-500"],
  "starts.never": [Ban, "bg-red-500"],
  "starts.stops": [CirclePause, "bg-orange-500"],
  "starts.slow": [Snail, "bg-amber-500"],
  "other_chargers.works_elsewhere": [CircleCheck, "bg-emerald-500"],
  "other_chargers.fails_everywhere": [CircleX, "bg-red-500"],
  "other_chargers.only_one": [Plug, "bg-neutral-500"],
  "message.flap": [Lock, "bg-slate-500"],
  "message.temp_msg": [Thermometer, "bg-orange-500"],
  "message.error_msg": [TriangleAlert, "bg-amber-500"],
  "message.lots_msgs": [BellRing, "bg-red-500"],
  "message.no_msg": [MessageSquareOff, "bg-neutral-500"],
  "type.manual": [Cog, "bg-slate-500"],
  "type.auto": [Gauge, "bg-blue-500"],
  "type.dsg": [Layers, "bg-violet-500"],
  "type.auto_unsure": [CircleHelp, "bg-blue-400"],
  "when_jerky.hard_only": [Gauge, "bg-orange-500"],
  "when_jerky.normal_too": [Car, "bg-blue-500"],
  "flare.yes": [TrendingUp, "bg-red-500"],
  "flare.no": [Minus, "bg-emerald-500"],
  "context.warning": [TriangleAlert, "bg-amber-500"],
  "context.recent_work": [Wrench, "bg-blue-500"],
  "context.neither": [Minus, "bg-neutral-500"],
  "sound.whistle": [Wind, "bg-sky-500"],
  "when.cold_start": [Snowflake, "bg-sky-500"],
  "when.startup": [Zap, "bg-amber-500"],
  "when.idle": [Gauge, "bg-indigo-500"],
  "when.revving": [Activity, "bg-violet-500"],
  "when.accelerating": [TrendingUp, "bg-blue-500"],
  "when.speed": [Car, "bg-slate-500"],
  "when.braking": [CirclePause, "bg-rose-500"],
  "severity.heavy_knock": [AlertTriangle, "bg-red-600"],
  "severity.warning_power": [TriangleAlert, "bg-orange-500"],
  "severity.brief": [Clock, "bg-slate-500"],
  "severity.none": [CircleCheck, "bg-emerald-600"],
};

type Choice<T extends string> = {
  id: T;
  label: string;
  sub?: string;
  icon: LucideIcon;
  tile: string;
};

/** Big tap-to-pick tiles with an icon; tap again to clear. */
function ChoiceTiles<T extends string>({
  label,
  choices,
  value,
  onChange,
  cols,
}: {
  label: string;
  choices: Choice<T>[];
  value: T | null;
  onChange: (v: T | null) => void;
  cols: 3 | 4;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={`grid gap-2 ${cols === 4 ? "grid-cols-4" : "grid-cols-3"}`}
    >
      {choices.map((c) => {
        const on = value === c.id;
        const Icon = c.icon;
        return (
          <button
            key={c.id}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(on ? null : c.id)}
            className={`relative flex min-h-[84px] flex-col items-center justify-center gap-1.5 rounded-2xl bg-card px-1 py-2.5 text-center transition-transform active:scale-[0.97] ${
              on ? "ring-2 ring-primary" : ""
            }`}
          >
            {on && <Check className="absolute right-1.5 top-1.5 size-4 text-primary" aria-hidden />}
            <Tile className={c.tile}>
              <Icon className="size-[18px]" />
            </Tile>
            <span className="text-[14px] font-semibold leading-tight">{c.label}</span>
            {c.sub && (
              <span className="-mt-1 text-[11px] leading-tight text-muted-foreground">{c.sub}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export const Route = createFileRoute("/diagnose")({
  // ?power=electric (from EV help) starts with Electric picked.
  validateSearch: (search: Record<string, unknown>): { power?: Powertrain } =>
    search["power"] === "electric" || search["power"] === "hybrid"
      ? { power: search["power"] }
      : {},
  head: () =>
    seo({
      title: "What's wrong with my car? Free step-by-step diagnosis — RevMate",
      description:
        "Leaks, warning lights, noises, smoke or won't start: answer a few quick questions to find the likely cause, how urgent it is and a rough UK price.",
      path: "/diagnose",
      image: "/og-diagnose.png",
    }),
  component: DiagnosePage,
});

type CarChoice = { make: string; model: string; year?: string; fuel?: string; mileage?: string };

// Which kind of business to suggest for each part of the car.
const MECHANIC_CATEGORY: Record<string, string> = {
  bodywork: "bodywork",
  tyres_wheels: "tyres",
};

// iPhone Settings-style coloured icon tiles, one colour per kind of problem.
const AREA_TILE: Record<string, string> = {
  leak: "bg-sky-500",
  warning_light: "bg-red-500",
  noise: "bg-indigo-500",
  smoke: "bg-neutral-500",
  wont_start: "bg-amber-500",
  driving: "bg-teal-500",
  overheating: "bg-orange-500",
  electrical: "bg-yellow-500",
  gearbox: "bg-slate-500",
  brakes: "bg-rose-600",
};

const URGENCY_PILL: Record<Urgency, string> = {
  stop: "bg-red-600 text-white",
  soon: "bg-amber-500 text-black",
  monitor: "bg-emerald-600 text-white",
};
const URGENCY_DOT: Record<Urgency, string> = {
  stop: "bg-red-500",
  soon: "bg-amber-500",
  monitor: "bg-emerald-500",
};
const URGENCY_SHORT: Record<Urgency, string> = {
  stop: "Stop driving",
  soon: "Book it in soon",
  monitor: "Keep an eye on it",
};

// Shown first on the warning-light grid; the rest sit behind "More lights".
const COMMON_LIGHTS = [
  "engine",
  "ev_check",
  "oil",
  "battery",
  "ev_battery",
  "temp",
  "brake",
  "abs",
  "airbag",
  "tyre",
  "ev_turtle_light",
  "steering",
  "pads",
];

/* ---------- Small iPhone-style building blocks ---------- */

function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <p className="mb-2 mt-6 text-[15px] font-semibold tracking-tight text-foreground">{children}</p>
  );
}

function SectionNote({ children }: { children: ReactNode }) {
  return <p className="mt-1.5 px-4 text-[13px] leading-snug text-muted-foreground">{children}</p>;
}

/** A rounded group of rows with thin lines between them. */
function Group({ children }: { children: ReactNode }) {
  return (
    <div className="divide-y divide-border/60 overflow-hidden rounded-[20px] bg-card shadow-sm ring-1 ring-border/40">
      {children}
    </div>
  );
}

const ROW =
  "flex min-h-12 w-full items-center gap-3 px-4 py-2.5 text-left transition-[background-color,transform] active:bg-muted/70 focus-visible:outline-2 focus-visible:outline-primary";

/** A simple square-ish box: icon on top, short label underneath. */
const BOX =
  "flex min-h-[84px] flex-col items-start justify-between gap-2 rounded-[20px] bg-card p-3.5 text-left shadow-sm ring-1 ring-border/50 transition-[transform,box-shadow] hover:shadow-md active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-primary";

function Tile({ className, children }: { className: string; children: ReactNode }) {
  return (
    <span
      className={`flex size-8 shrink-0 items-center justify-center rounded-lg text-white ${className}`}
    >
      {children}
    </span>
  );
}

/* ---------- Page ---------- */

function DiagnosePage() {
  const { user } = useAuth();
  const { open: openAuthModal } = useAuthModal();
  const aiEnabled = useAiDiagnosisEnabled();
  const [area, setArea] = useState<Area | null>(null);
  const [vehicleOpen, setVehicleOpen] = useState(false);
  const [entry, setEntry] = useState<"symptoms" | "describe">("symptoms");
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [car, setCar] = useState<CarChoice | null>(null);
  const [otherCar, setOtherCar] = useState(false);
  const [pickMake, setPickMake] = useState("");
  const [pickModel, setPickModel] = useState("");
  // Petrol/diesel/hybrid/electric: filled in from the car when we can tell,
  // and the member can change it. EVs get EV causes and no engine ones.
  const [powertrain, setPowertrain] = useState<Powertrain | null>(Route.useSearch().power ?? null);
  const [description, setDescription] = useState("");
  const [aiOpen, setAiOpen] = useState(false);
  const [ai, setAi] = useState<AiResult | null>(null);
  const aiRef = useRef(ai);
  aiRef.current = ai;
  const [followups, setFollowups] = useState<{ question: string; answer: string }[]>([]);
  const [asking, setAsking] = useState(false);
  const [postOpen, setPostOpen] = useState(false);
  const [asked, setAsked] = useState(false);
  const [openCause, setOpenCause] = useState<number | null>(null);
  const [editPower, setEditPower] = useState(false);
  const [allLights, setAllLights] = useState(false);
  // Only a confirmed gearbox rules causes out; "automatic" alone stays unknown.
  const [gearbox, setGearbox] = useState<Gearbox | null>(null);
  const [typed, setTyped] = useState("");
  const [codes, setCodes] = useState<CodeInfo[]>([]);
  const [readNote, setReadNote] = useState<string | null>(null);

  const { data: garage } = useQuery({
    queryKey: ["garage", user?.id],
    enabled: !!user,
    queryFn: () => fetchGarage(user!.id),
  });
  const myCars = (garage ?? []).filter((c) => c.ownership_status !== "previous" && c.make);

  const remaining = area ? questionsFor(area, answers) : [];
  const current = remaining.find((q) => !answers.some((a) => a.questionId === q.id)) ?? null;
  // Lots of dashboard lights to pick from: shown as a grid of dash tiles.
  const dashOptions = current?.options.filter((o) => o.dash) ?? [];
  const lightGrid = dashOptions.length >= 6 ? dashOptions : [];
  // The most common lights first; the rest behind "More lights" so it isn't crowded.
  const commonLights = lightGrid
    .filter((o) => COMMON_LIGHTS.includes(o.id))
    .sort((a, b) => COMMON_LIGHTS.indexOf(a.id) - COMMON_LIGHTS.indexOf(b.id))
    .slice(0, 9);
  const shownLights = allLights ? lightGrid : commonLights;
  const step = area ? remaining.indexOf(current ?? remaining[remaining.length - 1]!) + 1 : 0;
  const result = useMemo(
    () => (area && !current ? diagnose(area, answers) : null),
    [area, current, answers],
  );
  const earlyDangers = area?.id === "noise" && current ? diagnose(area, answers).dangers : [];

  const { data: commonIssues } = useQuery({
    queryKey: ["common-issues", car?.make, car?.model],
    enabled: !!car?.make && !!result,
    queryFn: () => fetchCommonIssues(car!.make, car!.model || null),
    staleTime: 10 * 60_000,
  });

  function top() {
    window.scrollTo({ top: 0 });
  }

  // Each AI request belongs to one run of one account. Anything that changes
  // the question (start again, another symptom, changing an answer, going
  // back, another account, consent turned off) bumps the run and aborts the
  // request, and a late answer or error for an old run is thrown away, so it
  // can never show under a different symptom or for a different person.
  const runRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);
  const uidRef = useRef<string | null>(user?.id ?? null);
  uidRef.current = user?.id ?? null;
  function stopAi() {
    runRef.current += 1;
    abortRef.current?.abort();
    abortRef.current = null;
    setAsking(false);
  }

  function clearResult() {
    stopAi();
    setAi(null);
    setFollowups([]);
    setAiOpen(false);
    setAsked(false);
    setOpenCause(null);
  }

  function reset() {
    setAllLights(false);
    setArea(null);
    setAnswers([]);
    setDescription("");
    setTyped("");
    setCodes([]);
    setReadNote(null);
    setEntry("symptoms");
    clearResult();
    top();
  }

  function answer(questionId: string, optionId: string) {
    setAnswers((prev) => [
      ...prev.filter((a) => a.questionId !== questionId),
      { questionId, optionId },
    ]);
    top();
  }

  /** Go back to an earlier question and answer it again (later answers are cleared). */
  function changeAnswer(index: number) {
    setAnswers((prev) => prev.slice(0, index));
    clearResult();
    top();
  }

  function back() {
    if (ai || followups.length || asking) {
      stopAi();
      setAi(null);
      setFollowups([]);
      return;
    }
    if (answers.length === 0) {
      setArea(null);
      return;
    }
    setAnswers((prev) => prev.slice(0, -1));
    clearResult();
  }

  function pickGarageCar(c: (typeof myCars)[number]) {
    const active = car?.make === c.make && car?.model === c.model && !otherCar;
    setOtherCar(false);
    setCar(
      active
        ? null
        : {
            make: c.make,
            model: c.model,
            ...(c.year ? { year: String(c.year) } : {}),
            ...(c.fuel_type ? { fuel: c.fuel_type } : {}),
            ...(c.mileage ? { mileage: String(c.mileage) } : {}),
          },
    );
    setPowertrain(
      active
        ? null
        : (powertrainFromFuel(c.fuel_type) ??
            powertrainFromText([c.engine, c.trim].filter(Boolean).join(" ")) ??
            modelPowertrain(c.make, c.model)),
    );
    setGearbox(active ? null : gearboxFromTransmission(c.transmission));
    setEditPower(false);
  }

  function startArea(id: string, extra: { questionId: string; optionId: string }[] = []) {
    const next = findArea(id, powertrain, gearbox);
    if (!next) return;
    const preset = gearboxAnswer(next, gearbox);
    setArea(next);
    setAnswers([
      ...preset,
      ...extra.filter((a) => !preset.some((p) => p.questionId === a.questionId)),
    ]);
    setAllLights(false);
    clearResult();
    top();
  }

  /** "Describe it": jump to the right questions with what we could read already answered. */
  function readTyped(text: string) {
    const t = text.trim();
    if (!t) return;
    const r = readDescription(t, powertrain, gearbox);
    setCodes(r.codes);
    setDescription(t);
    if (r.area) {
      setReadNote(null);
      startArea(r.area.id, r.answers);
    } else {
      setReadNote(
        r.codes.length
          ? "Thanks. Now pick what's happening below so we can narrow it down."
          : "We couldn't tell from that. Pick what's happening below, or add the light, noise or message you see.",
      );
    }
  }

  async function runAi(nextFollowups: { question: string; answer: string }[]) {
    if (!result) return;
    if (!user) {
      openAuthModal("Create a free account to use AI diagnosis.");
      return;
    }
    // Checked at every send, follow-ups included: turned off in another tab,
    // another account signed in, or never allowed → nothing is sent, and the
    // Ask RevMate AI button (with its question) shows again.
    if (!mayCall("ai-diagnose", user.id)) {
      setAi(null);
      setFollowups([]);
      setAiOpen(true);
      toast("Ask RevMate AI needs your OK first.");
      return;
    }
    stopAi();
    const run = runRef.current;
    const uid = user.id;
    const current = () => run === runRef.current && uidRef.current === uid;
    const ctl = new AbortController();
    abortRef.current = ctl;
    setAsking(true);
    try {
      const res = await askAi(
        {
          car: car?.make
            ? {
                make: car.make,
                model: car.model,
                ...(car.year ? { year: car.year } : {}),
                ...(car.fuel ? { fuel: car.fuel } : {}),
                ...(car.mileage ? { mileage: car.mileage } : {}),
              }
            : null,
          ...(powertrain ? { powertrain } : {}),
          area: result.area.label,
          answers: result.answeredText,
          ...(description.trim() ? { description: description.trim() } : {}),
          followups: nextFollowups,
          builtInGuess: result.causes.map((c) => c.name),
          commonIssues: (commonIssues ?? []).slice(0, 8).map((c) => ({
            title: `${issueSystemName(c.issue_system) ?? c.issue_system} problems`,
            reports: c.reports,
            resolved: c.resolved,
          })),
        },
        ctl.signal,
      );
      if (!current()) return;
      if (!res.next_question && res.causes.length === 0) {
        // Nothing usable (e.g. a question too long to send back unchanged):
        // keep RevMate's own guide rather than guess or shorten it.
        setAi(null);
        setFollowups([]);
        toast("RevMate AI couldn't give a clear answer, so here's RevMate's own guide.");
        top();
        return;
      }
      setFollowups(nextFollowups);
      setAi(res);
      setOpenCause(null);
      top();
    } catch (err) {
      if (!current()) return;
      if (err instanceof AiAuthError) {
        // Login expired on the server: nothing private stays on screen.
        forgetPrivate();
        toast.error("Your login has expired. Log in again to use RevMate AI.");
        return;
      }
      toast.error(err instanceof Error ? err.message : "AI diagnosis isn't available right now.");
    } finally {
      if (current()) {
        abortRef.current = null;
        setAsking(false);
      }
    }
  }

  /** Clears everything about the last person's car and problem (sign-out, another account, expired login). */
  function forgetPrivate() {
    reset();
    setCar(null);
    setOtherCar(false);
    setPickMake("");
    setPickModel("");
    setPowertrain(null);
    setGearbox(null);
    setEditPower(false);
    setPostOpen(false);
    forgetOneOffConsent();
  }

  // Another account (or signing out, or an expired login) on this device:
  // nothing typed, picked or answered by the last person stays on screen.
  // A guest who signs in keeps their own answers.
  const lastUid = useRef<string | null>(user?.id ?? null);
  useEffect(() => {
    const uid = user?.id ?? null;
    const prev = lastUid.current;
    lastUid.current = uid;
    if (prev === null || prev === uid) return;
    forgetPrivate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  // Leaving the page: cancel any AI request; nothing (result, toast) lands later.
  useEffect(
    () => () => {
      runRef.current += 1;
      abortRef.current?.abort();
      abortRef.current = null;
    },
    [],
  );

  // AI turned off (here, in another tab, or the saved choice removed): stop and clear AI.
  useEffect(
    () =>
      onConsentChange(() => {
        const uid = uidRef.current;
        if (!uid || hasConsent("ai-diagnose", uid)) return;
        if (abortRef.current || aiRef.current) {
          clearResult();
          setAiOpen(true);
        }
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  // A garage car already tells us what powers it, so the picker can stay hidden.
  const powerKnown = !!car && !otherCar && !!powertrain && !editPower;
  const carLabel = car?.make ? [car.year, car.make, car.model].filter(Boolean).join(" ") : null;
  const topSystem = ai?.causes[0]?.system ?? result?.causes[0]?.system ?? area?.system ?? "other";
  const systemName = topSystem === "other" ? null : issueSystemName(topSystem);
  const unsure =
    result?.area.id === "noise" || (ai ? !ai.confident : (result?.confidence ?? 0) < 50);
  const mechanicCategory = MECHANIC_CATEGORY[topSystem];
  const postBody =
    ai?.community_post?.trim() || (result ? helpPostText(result, carLabel, description) : "");
  const causes = result ? (ai ? ai.causes : result.causes).map(toCard) : [];
  // Safety rules come from the built-in rules; AI can add a warning but never remove one.
  const dangers = result
    ? [...new Set([...result.dangers, ...(ai?.safety_warning ? [ai.safety_warning] : [])])]
    : [];
  const doNow = result ? worse(result.urgency, ai?.causes[0]?.urgency ?? null) : null;

  function askOwners() {
    if (!user) {
      openAuthModal("Create a free account to ask owners.");
      return;
    }
    setPostOpen(true);
  }

  return (
    <div className="fault-finder min-h-dvh bg-background">
      <main className="mx-auto max-w-xl px-4 pb-24 pt-4">
        {/* Navigation bar: large title on the start screen, compact inside the flow. */}
        {area ? (
          <div className="sticky top-0 z-10 -mx-4 flex h-14 items-center border-b border-border/50 bg-background/90 px-3 backdrop-blur-xl">
            <button
              type="button"
              onClick={back}
              className="flex min-h-11 items-center gap-0.5 rounded-full px-2 text-[15px] font-medium text-primary"
            >
              <ChevronLeft className="size-6" /> Back
            </button>
            <p className="pointer-events-none absolute inset-x-24 truncate text-center text-[15px] font-semibold">
              {area.label}
            </p>
            <button
              type="button"
              onClick={reset}
              className="ml-auto min-h-11 rounded-full px-2 text-[14px] font-medium text-primary"
            >
              Start again
            </button>
          </div>
        ) : (
          <header className="fault-hero relative isolate overflow-hidden rounded-[25px] px-5 py-4 text-white shadow-lg">
            <div className="fault-hero-orbit" aria-hidden />
            <div className="relative flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-white/70">
              <ScanLine className="size-4" /> RevMate diagnostics
            </div>
            <h1 className="relative mt-2 max-w-[15rem] text-[30px] font-bold leading-[1.1] tracking-tight">
              Fault Finder
            </h1>
            <p className="relative mt-2 max-w-[18rem] text-[14px] leading-relaxed text-white/80">
              Narrow down a fault and what to do next.
            </p>
            <p className="relative mt-3 flex items-center gap-1.5 text-xs font-medium text-white/75">
              <CircleCheck className="size-3.5" /> Free guide · no account needed
            </p>
          </header>
        )}

        {/* ---------- Start: car, powertrain, symptom ---------- */}
        {!area && (
          <>
            <button
              type="button"
              onClick={() => setVehicleOpen((v) => !v)}
              aria-expanded={vehicleOpen}
              className="mt-4 flex min-h-[62px] w-full items-center gap-3 rounded-2xl bg-card px-3 py-2.5 text-left shadow-sm ring-1 ring-border/50"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                <Car className="size-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-semibold">
                  {carLabel ?? "Choose your vehicle"}
                </span>
                <span className="block truncate text-xs text-muted-foreground">
                  {powertrain ? POWERTRAIN_LABEL[powertrain] : "Optional · better results"}
                  {gearbox ? " · " + GEARBOX_CHOICES.find((c) => c.id === gearbox)?.label : ""}
                </span>
              </span>
              <SlidersHorizontal className="size-4 text-muted-foreground" />
              <ChevronDown
                className={`size-4 text-muted-foreground transition-transform ${vehicleOpen ? "rotate-180" : ""}`}
              />
            </button>
            {vehicleOpen && (
              <div className="fault-step mt-3">
                <Group>
                  {myCars.map((c) => {
                    const active = !otherCar && car?.make === c.make && car?.model === c.model;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => pickGarageCar(c)}
                        className={ROW}
                      >
                        <Tile className="bg-blue-500">
                          <Car className="size-[18px]" />
                        </Tile>
                        <span className="min-w-0 flex-1 truncate text-[17px]">
                          {c.nickname || `${c.make} ${c.model}`}
                        </span>
                        {active && <Check className="size-5 text-primary" aria-label="Selected" />}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => {
                      setOtherCar((v) => !v);
                      if (!otherCar) {
                        setCar(pickMake ? { make: pickMake, model: pickModel } : null);
                        setPowertrain(
                          pickMake && pickModel ? modelPowertrain(pickMake, pickModel) : null,
                        );
                      }
                    }}
                    className={ROW}
                  >
                    <Tile className="bg-neutral-400 dark:bg-neutral-600">
                      <Search className="size-[18px]" />
                    </Tile>
                    <span className="flex-1 text-[17px]">
                      {myCars.length ? "Another car" : "Choose a car (optional)"}
                    </span>
                    {otherCar && car?.make ? (
                      <Check className="size-5 text-primary" aria-label="Selected" />
                    ) : (
                      <ChevronDown
                        className={`size-5 text-muted-foreground transition-transform ${otherCar ? "rotate-180" : ""}`}
                      />
                    )}
                  </button>
                  {otherCar && (
                    <div className="grid grid-cols-2 gap-2 px-4 py-3">
                      <MakeSelect
                        value={pickMake}
                        onChange={(v) => {
                          setPickMake(v);
                          setPickModel("");
                          setCar(v ? { make: v, model: "" } : null);
                          setPowertrain(null);
                        }}
                      />
                      {pickMake ? (
                        <ModelSelect
                          make={pickMake}
                          value={pickModel}
                          onChange={(v) => {
                            setPickModel(v);
                            setCar({ make: pickMake, model: v });
                            setPowertrain(modelPowertrain(pickMake, v));
                          }}
                        />
                      ) : (
                        <div />
                      )}
                    </div>
                  )}
                </Group>

                {powerKnown ? (
                  <p className="mt-1.5 px-4 text-[13px] text-muted-foreground">
                    {POWERTRAIN_LABEL[powertrain!]} ·{" "}
                    <button
                      type="button"
                      onClick={() => setEditPower(true)}
                      className="font-medium text-primary"
                    >
                      Change
                    </button>
                  </p>
                ) : (
                  <>
                    <SectionLabel>What powers it?</SectionLabel>
                    <ChoiceTiles
                      label="What powers it?"
                      choices={FUEL_CHOICES}
                      value={powertrain}
                      onChange={setPowertrain}
                      cols={4}
                    />
                    {car?.make && !powertrain ? (
                      <p className="mt-1.5 px-4 text-[13px] font-medium text-amber-700 dark:text-amber-400">
                        Pick one so the answers fit your car. Diesels have no spark plugs, and EVs
                        have no engine.
                      </p>
                    ) : (
                      <SectionNote>We skip questions that don't fit your car.</SectionNote>
                    )}
                  </>
                )}

                {powertrain !== "electric" && (
                  <>
                    <SectionLabel>Gearbox (optional)</SectionLabel>
                    <ChoiceTiles
                      label="Gearbox"
                      choices={GEARBOX_CHOICES}
                      value={gearbox}
                      onChange={setGearbox}
                      cols={3}
                    />
                    <SectionNote>
                      Not sure, or automatic but don't know the type? Skip it.
                    </SectionNote>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => setVehicleOpen(false)}
                  className="mt-3 min-h-11 w-full rounded-xl bg-primary/10 text-sm font-semibold text-primary"
                >
                  Done
                </button>
              </div>
            )}
            <div className="mb-3 mt-5 flex items-center justify-between">
              <h2 className="text-[19px] font-bold tracking-tight">What's happening?</h2>
              <span className="rounded-full bg-muted px-2.5 py-1 text-[11px] font-semibold text-muted-foreground">
                Step 1
              </span>
            </div>
            <div
              className="mb-4 grid grid-cols-2 gap-1 rounded-[16px] bg-muted p-1"
              role="group"
              aria-label="Choose how to diagnose"
            >
              <button
                type="button"
                aria-pressed={entry === "symptoms"}
                onClick={() => setEntry("symptoms")}
                className={`flex min-h-11 items-center justify-center gap-1.5 rounded-xl text-[13px] font-semibold transition-colors ${entry === "symptoms" ? "bg-card shadow-sm text-foreground" : "text-muted-foreground"}`}
              >
                <ScanLine className="size-4" /> Pick a symptom
              </button>
              <button
                type="button"
                aria-pressed={entry === "describe"}
                onClick={() => setEntry("describe")}
                className={`flex min-h-11 items-center justify-center gap-1.5 rounded-xl text-[13px] font-semibold transition-colors ${entry === "describe" ? "bg-card shadow-sm text-foreground" : "text-muted-foreground"}`}
              >
                <MessageSquareText className="size-4" /> Describe it / code
              </button>
            </div>
            {entry === "describe" && (
              <div key="describe" className="fault-step">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    readTyped(typed);
                  }}
                  className="rounded-[22px] bg-card p-4 shadow-sm ring-1 ring-border/50"
                >
                  <div className="mb-2 flex items-center gap-2.5 px-1">
                    <Tile className="bg-primary">
                      <MessageSquareText className="size-[18px]" />
                    </Tile>
                    <span className="text-[15px] font-semibold leading-tight">
                      Describe it or enter a fault code
                    </span>
                  </div>
                  <textarea
                    value={typed}
                    onChange={(e) => setTyped(e.target.value)}
                    maxLength={600}
                    rows={3}
                    aria-label="Describe the problem or type a fault code"
                    placeholder="e.g. A knocking sound when I start the engine, then when idling…"
                    className="w-full resize-none rounded-2xl bg-muted/70 px-3 py-3 text-[16px] shadow-none! outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                  />
                  <button
                    type="submit"
                    disabled={!typed.trim()}
                    className="mt-2 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary text-[15px] font-semibold text-primary-foreground disabled:opacity-50"
                  >
                    Start diagnosis <ArrowRight className="size-4" />
                  </button>
                </form>
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                  Your description stays on this device unless you choose AI or share it.
                </p>
                {readNote && (
                  <p className="mt-2 rounded-xl bg-amber-100 px-4 py-3 text-[15px] text-amber-900 dark:bg-amber-500/15 dark:text-amber-200">
                    {readNote}
                  </p>
                )}
                {codes.length > 0 && <CodeCards codes={codes} powertrain={powertrain} />}
              </div>
            )}
            {entry === "symptoms" && (
              <div key="symptoms" className="fault-step">
                <div className="grid grid-cols-2 gap-3">
                  {areasFor(powertrain)
                    .slice()
                    .sort((a, b) => {
                      const order = [
                        "noise",
                        "warning_light",
                        "wont_start",
                        "driving",
                        "leak",
                        "smoke",
                        "overheating",
                        "electrical",
                        "gearbox",
                        "brakes",
                      ];
                      return order.indexOf(a.id) - order.indexOf(b.id);
                    })
                    .map((a) => (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => startArea(a.id)}
                        className="group flex min-h-[98px] flex-col items-start gap-1.5 rounded-[19px] bg-card p-3 text-left shadow-sm ring-1 ring-border/50 transition-[transform,box-shadow] hover:shadow-md active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-primary"
                      >
                        <div className="flex w-full items-center justify-between">
                          <Tile className={AREA_TILE[a.id] ?? "bg-blue-500"}>
                            {a.id === "warning_light" ? (
                              <DashIcon symbol="engine" plain className="size-[22px]" />
                            ) : a.id === "noise" ? (
                              <AudioLines className="size-[18px]" />
                            ) : (
                              <EmojiIcon emoji={a.emoji} className="size-[18px]" />
                            )}
                          </Tile>
                          <ChevronRight className="size-4 text-muted-foreground/50" />
                        </div>
                        <span className="text-[15px] font-semibold leading-tight">{a.label}</span>
                        <span className="text-[11px] leading-tight text-muted-foreground">
                          {a.blurb}
                        </span>
                      </button>
                    ))}
                </div>
              </div>
            )}
            <SectionLabel>Other ways to get help</SectionLabel>
            <div className="grid grid-cols-2 gap-2">
              <Link to="/issues" className={BOX}>
                <Tile className="bg-emerald-500">
                  <CircleCheck className="size-[18px]" />
                </Tile>
                <span className="text-[15px] font-semibold leading-tight">
                  Problems &amp; fixes
                </span>
              </Link>
              <Link to="/ask" className={BOX}>
                <Tile className="bg-blue-500">
                  <MessageCircleQuestion className="size-[18px]" />
                </Tile>
                <span className="text-[15px] font-semibold leading-tight">Ask owners</span>
              </Link>
            </div>
          </>
        )}

        {/* ---------- One question at a time ---------- */}
        {area && current && (
          <section key={current.id} className="fault-step mt-5">
            <div className="mb-2 flex items-center justify-between text-xs font-semibold text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <ScanLine className="size-4 text-primary" /> Narrowing it down
              </span>
              <span aria-live="polite">
                Question {step} of {remaining.length}
              </span>
            </div>
            <div
              role="progressbar"
              aria-label="Diagnosis progress"
              aria-valuenow={step}
              aria-valuemin={0}
              aria-valuemax={remaining.length}
              className="h-2 overflow-hidden rounded-full bg-muted"
            >
              <div
                className="fault-progress h-full rounded-full bg-primary"
                style={{ width: `${(step / remaining.length) * 100}%` }}
              />
            </div>
            {earlyDangers.length > 0 && <DoNow urgency="stop" dangers={earlyDangers} />}
            <h2 className="mt-6 text-[29px] font-bold leading-tight tracking-tight">
              {current.text}
            </h2>
            {current.help && (
              <p className="mt-1.5 text-[15px] text-muted-foreground">{current.help}</p>
            )}
            <div className="mt-5">
              {lightGrid.length > 0 && (
                // Many warning lights: a grid of dash tiles, like looking at the dash.
                <div className="mb-3 grid grid-cols-3 gap-2">
                  {shownLights.map((o) => (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => answer(current.id, o.id)}
                      className="flex min-h-[104px] flex-col items-center justify-start gap-2 rounded-2xl bg-card px-1.5 pb-2.5 pt-3 text-center active:scale-[0.97] active:opacity-80"
                    >
                      <span className="flex size-14 items-center justify-center rounded-xl bg-neutral-900">
                        <DashIcon symbol={o.dash!} className="size-9" />
                      </span>
                      <span className="text-[13px] font-medium leading-tight">{o.label}</span>
                    </button>
                  ))}
                  {!allLights && lightGrid.length > shownLights.length && (
                    <button
                      type="button"
                      onClick={() => setAllLights(true)}
                      className="col-span-3 flex min-h-12 items-center justify-center gap-1 rounded-2xl bg-card text-[15px] font-semibold text-primary active:opacity-80"
                    >
                      More lights ({lightGrid.length - shownLights.length})
                      <ChevronDown className="size-4" />
                    </button>
                  )}
                </div>
              )}
              <Group>
                {current.options
                  .filter((o) => !lightGrid.includes(o))
                  .sort((a, b) => {
                    if (area.id !== "noise" || current.id !== "when") return 0;
                    const sound = answers.find((x) => x.questionId === "sound")?.optionId;
                    const stationary = ["knock", "clunk", "squeal", "rattle", "tick"].includes(
                      sound ?? "",
                    );
                    const order = stationary
                      ? [
                          "cold_start",
                          "startup",
                          "idle",
                          "revving",
                          "accelerating",
                          "speed",
                          "turning",
                          "bumps",
                          "braking",
                          "low_speed",
                          "not_sure",
                        ]
                      : [
                          "accelerating",
                          "speed",
                          "low_speed",
                          "turning",
                          "braking",
                          "bumps",
                          "idle",
                          "revving",
                          "cold_start",
                          "startup",
                          "not_sure",
                        ];
                    return order.indexOf(a.id) - order.indexOf(b.id);
                  })
                  .map((o) => (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => answer(current.id, o.id)}
                      className={`${ROW} min-h-14`}
                    >
                      {o.dash ? (
                        // Like the real light: coloured symbol on a dark dashboard.
                        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-neutral-900">
                          <DashIcon symbol={o.dash} className="size-7" />
                        </span>
                      ) : (
                        <OptionIcon questionId={current.id} optionId={o.id} emoji={o.emoji} />
                      )}
                      <span className="flex-1 text-[17px] leading-snug">{o.label}</span>
                      <ChevronRight className="size-5 shrink-0 text-muted-foreground/60" />
                    </button>
                  ))}
              </Group>
            </div>
          </section>
        )}

        {/* ---------- Result ---------- */}
        {result && (
          <section className="fault-step mt-5">
            <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-muted-foreground">
              <CircleCheck className="size-5 text-primary" /> Your diagnosis guide
            </div>
            {doNow && !result.needClue && <DoNow urgency={doNow} dangers={dangers} />}
            {result.needClue && dangers.length > 0 && <DoNow urgency="stop" dangers={dangers} />}

            {ai?.next_question ? (
              <>
                <p className="flex items-center gap-1.5 text-[13px] font-medium text-violet-600 dark:text-violet-300">
                  <Sparkles className="size-3.5" /> RevMate AI · question {followups.length + 1} of
                  up to {MAX_AI_ROUNDS}
                </p>
                <h2 className="mt-1 text-[26px] font-bold leading-tight tracking-tight">
                  {ai.next_question.text}
                </h2>
                <div className="mt-5">
                  <Group>
                    {ai.next_question.options.map((o) => (
                      <button
                        key={o}
                        type="button"
                        disabled={asking}
                        onClick={() =>
                          void runAi([
                            ...followups,
                            { question: ai.next_question!.text, answer: o },
                          ])
                        }
                        className={`${ROW} min-h-14 disabled:opacity-60`}
                      >
                        <span className="flex-1 text-[17px] leading-snug">{o}</span>
                        <ChevronRight className="size-5 shrink-0 text-muted-foreground/60" />
                      </button>
                    ))}
                  </Group>
                </div>
                {asking && <p className="mt-3 px-4 text-[15px] text-muted-foreground">Thinking…</p>}
              </>
            ) : result.needClue ? (
              <div className="rounded-2xl bg-card p-5">
                <h2 className="text-[22px] font-bold leading-tight">
                  Not enough information to narrow this down
                </h2>
                <p className="mt-2 text-[15px] leading-relaxed">
                  {result.area.clue ??
                    "Tell us one more thing: what you see, hear or smell, and when it happens."}
                </p>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    readTyped(typed);
                  }}
                  className="mt-3"
                >
                  <textarea
                    value={typed}
                    onChange={(e) => setTyped(e.target.value)}
                    maxLength={600}
                    rows={2}
                    aria-label="Add a clue"
                    placeholder="e.g. red oil can, or the message on the dash"
                    className="w-full resize-none rounded-xl bg-muted px-3 py-2.5 text-[16px] shadow-none! outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!typed.trim()}
                    className="mt-2 inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-primary text-[15px] font-semibold text-primary-foreground disabled:opacity-50"
                  >
                    Add this clue
                  </button>
                </form>
                <button
                  type="button"
                  onClick={() => changeAnswer(0)}
                  className="mt-2 min-h-11 w-full rounded-xl text-[15px] font-medium text-primary"
                >
                  Answer the questions again
                </button>
              </div>
            ) : causes.length > 0 ? (
              <>
                {codes.length > 0 && <CodeCards codes={codes} powertrain={powertrain} />}
                <TopCause
                  cause={causes[0]!}
                  ai={!!ai}
                  summary={
                    ai?.summary ||
                    (carLabel ? `For your ${carLabel}, from your answers.` : "From your answers.")
                  }
                  unsure={unsure || result.tied}
                  car={car}
                />
                {causes.length > 1 && (
                  <>
                    <SectionLabel>Other possible explanations</SectionLabel>
                    <Group>
                      {causes.slice(1).map((c, i) => (
                        <OtherCause
                          key={`${c.name}-${i}`}
                          cause={c}
                          open={openCause === i}
                          onToggle={() => setOpenCause(openCause === i ? null : i)}
                          car={car}
                        />
                      ))}
                    </Group>
                  </>
                )}
              </>
            ) : (
              <div className="rounded-2xl bg-card p-5">
                <h2 className="text-[22px] font-bold leading-tight">Hard to tell from that</h2>
                <p className="mt-1 text-[15px] text-muted-foreground">
                  Owners who've had it are your best bet. Ask them below.
                </p>
              </div>
            )}

            {!ai?.next_question && (
              <>
                <SectionLabel>Next steps</SectionLabel>
                {asked ? (
                  <div className="flex items-center gap-3 rounded-2xl bg-card p-4">
                    <Tile className="bg-emerald-500">
                      <Check className="size-[18px]" />
                    </Tile>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[17px] font-semibold leading-tight">
                        Question posted
                      </span>
                      <span className="block text-[13px] text-muted-foreground">
                        We'll let you know when owners reply.
                      </span>
                    </span>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={askOwners}
                    className="flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-primary px-4 text-[17px] font-semibold text-primary-foreground active:opacity-90"
                  >
                    <Users className="size-5" />
                    {unsure ? "Not sure? Ask owners" : "Ask owners who've had it"}
                  </button>
                )}
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <Link
                    to="/businesses"
                    search={mechanicCategory ? { category: mechanicCategory } : {}}
                    className={BOX}
                  >
                    <Tile className="bg-orange-500">
                      <Store className="size-[18px]" />
                    </Tile>
                    <span className="text-[15px] font-semibold leading-tight">Find a mechanic</span>
                  </Link>
                  <Link
                    to="/issues"
                    search={{
                      ...(topSystem !== "other" ? { system: topSystem } : {}),
                      ...(car?.make ? { make: car.make } : {}),
                      ...(car?.model ? { model: car.model } : {}),
                    }}
                    className={BOX}
                  >
                    <Tile className="bg-emerald-500">
                      <CircleCheck className="size-[18px]" />
                    </Tile>
                    <span className="text-[15px] font-semibold leading-tight">
                      How owners fixed it
                    </span>
                  </Link>
                </div>
                {!ai && aiEnabled && (
                  <div className="mt-2">
                    <Group>
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            user
                              ? setAiOpen((v) => !v)
                              : openAuthModal("Create a free account to use AI diagnosis.")
                          }
                          className={ROW}
                        >
                          <Tile className="bg-violet-500">
                            <Sparkles className="size-[18px]" />
                          </Tile>
                          <span className="min-w-0 flex-1">
                            <span className="block text-[17px] leading-tight">
                              Narrow it down with AI
                            </span>
                            <span className="block text-[13px] text-muted-foreground">
                              Describe it, then answer a couple more questions
                            </span>
                          </span>
                          <ChevronDown
                            className={`size-5 shrink-0 text-muted-foreground/60 transition-transform ${aiOpen ? "rotate-180" : ""}`}
                          />
                        </button>
                        {aiOpen && (
                          <div className="px-4 pb-4 pt-1">
                            <textarea
                              value={description}
                              onChange={(e) => setDescription(e.target.value)}
                              maxLength={1000}
                              rows={3}
                              placeholder="When it happens, sounds, smells, anything you've tried…"
                              className="w-full resize-none rounded-xl bg-muted px-3 py-2.5 text-[15px] shadow-none! outline-none"
                            />
                            <ConsentGate feature="ai-diagnose" onConfirmed={() => void runAi([])}>
                              {(open) => (
                                <button
                                  type="button"
                                  disabled={asking}
                                  onClick={open}
                                  className="mt-2 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-violet-600 text-[15px] font-semibold text-white disabled:opacity-60"
                                >
                                  <Sparkles className="size-4" />
                                  {asking ? "Thinking…" : "Ask RevMate AI"}
                                </button>
                              )}
                            </ConsentGate>
                          </div>
                        )}
                      </>
                    </Group>
                  </div>
                )}

                <FaultBusinesses
                  key={user?.id ?? "guest"}
                  system={topSystem}
                  powertrain={powertrain}
                  stopDriving={dangers.length > 0 || causes[0]?.urgency === "stop"}
                  make={car?.make ?? null}
                  userId={user?.id ?? null}
                />

                <AnswersSoFar
                  area={result.area}
                  answers={answers}
                  onChange={changeAnswer}
                  title="Your answers"
                  collapsed
                />

                <SectionNote>
                  A guide, not a guarantee. Prices are rough UK garage prices. If it affects brakes,
                  steering or tyres, or you're not sure it's safe, don't drive it.
                </SectionNote>
              </>
            )}

            <CreatePostModal
              open={postOpen}
              onOpenChange={setPostOpen}
              title="Ask other owners"
              initialBody={postBody}
              helpPost
              initialIssueSystem={topSystem}
              initialCarTag={
                car?.make
                  ? { make: car.make, model: car.model, engine: "", year: car.year ?? "" }
                  : undefined
              }
              onPosted={() => {
                setAsked(true);
                toast.success("Question posted. We'll let you know when owners reply.");
              }}
            />
          </section>
        )}
      </main>
    </div>
  );
}

/** The answers given so far; tap one to go back and change it. */
function AnswersSoFar({
  area,
  answers,
  onChange,
  title = "Your answers so far",
  collapsed = false,
}: {
  area: Area;
  answers: Answer[];
  onChange: (index: number) => void;
  title?: string;
  /** Start as one tappable row that opens the list. */
  collapsed?: boolean;
}) {
  const [open, setOpen] = useState(!collapsed);
  if (answers.length === 0) return null;
  return (
    <>
      {!collapsed && <SectionLabel>{title}</SectionLabel>}
      <div className={collapsed ? "mt-6" : ""}>
        <Group>
          {collapsed && (
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              className={ROW}
            >
              <span className="flex-1 text-[17px]">{title}</span>
              <span className="text-[15px] text-muted-foreground">{answers.length}</span>
              <ChevronDown
                className={`size-5 shrink-0 text-muted-foreground/60 transition-transform ${open ? "rotate-180" : ""}`}
              />
            </button>
          )}
          {open &&
            answers.map((a, i) => {
              const q = area.questions.find((x) => x.id === a.questionId);
              const o = q?.options.find((x) => x.id === a.optionId);
              if (!q || !o) return null;
              return (
                <button
                  key={a.questionId}
                  type="button"
                  onClick={() => onChange(i)}
                  className={ROW}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] text-muted-foreground">{q.text}</span>
                    <span className="block text-[15px] leading-snug">{o.label}</span>
                  </span>
                  <span className="shrink-0 text-[15px] text-primary">Change</span>
                </button>
              );
            })}
        </Group>
      </div>
    </>
  );
}

type CardCause = {
  name: string;
  /** The answers that point to it. */
  whyFits: string[];
  urgency: Urgency;
  cost: string;
  explain: string;
  check: string;
  system: string;
};

function toCard(c: AiCause | RankedCause): CardCause {
  if ("cost_estimate" in c) {
    return {
      name: c.name,
      whyFits: [],
      urgency: c.urgency,
      cost: c.cost_estimate,
      explain: c.why,
      check: c.check,
      system: c.system,
    };
  }
  return {
    name: c.name,
    whyFits: c.why,
    urgency: c.urgency,
    cost: c.cost,
    explain: c.explain,
    check: c.check,
    system: c.system,
  };
}

function TopCause({
  cause,
  ai,
  summary,
  unsure,
  car,
}: {
  cause: CardCause;
  ai: boolean;
  summary: string;
  unsure: boolean;
  car: CarChoice | null;
}) {
  return (
    <article className="rounded-[24px] bg-card p-5 shadow-sm ring-1 ring-border/50">
      <p className="flex items-center gap-1.5 text-[13px] font-medium uppercase tracking-wide text-muted-foreground">
        {ai && <Sparkles className="size-3.5 text-violet-500" />}
        {unsure ? "One possibility" : "Fits your answers best"}
      </p>
      <h2 className="mt-1 text-[24px] font-bold leading-tight tracking-tight">{cause.name}</h2>
      <p className="mt-1 text-[13px] text-muted-foreground">{summary}</p>
      <div className="mt-3 flex flex-wrap gap-2 text-[13px]">
        <span
          className={`rounded-full px-2.5 py-1 font-semibold ${URGENCY_PILL[cause.urgency]}`}
          title={URGENCY_LABEL[cause.urgency].title}
        >
          {URGENCY_SHORT[cause.urgency]}
        </span>
        <span className="rounded-full bg-muted px-2.5 py-1 font-medium">
          {cause.cost.startsWith("£") ? "Typically " : ""}
          {cause.cost}
        </span>
      </div>
      <p className="mt-4 text-[15px] leading-relaxed">{cause.explain}</p>
      <WhyFits items={cause.whyFits} />
      <div className="mt-3 rounded-xl bg-muted/70 p-3.5 text-[15px] leading-relaxed">
        <p className="text-[13px] font-semibold uppercase tracking-wide text-muted-foreground">
          What would confirm or rule it out
        </p>
        <p className="mt-0.5">{cause.check}</p>
      </div>
    </article>
  );
}

function OtherCause({
  cause,
  open,
  onToggle,
  car,
}: {
  cause: CardCause;
  open: boolean;
  onToggle: () => void;
  car: CarChoice | null;
}) {
  return (
    <div>
      <button type="button" onClick={onToggle} aria-expanded={open} className={ROW}>
        <span
          className={`size-2.5 shrink-0 rounded-full ${URGENCY_DOT[cause.urgency]}`}
          aria-label={URGENCY_SHORT[cause.urgency]}
        />
        <span className="min-w-0 flex-1 text-[17px] leading-snug">{cause.name}</span>
        <ChevronDown
          className={`size-5 shrink-0 text-muted-foreground/60 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && (
        <div className="px-4 pb-4">
          <div className="flex flex-wrap gap-2 text-[13px]">
            <span
              className={`rounded-full px-2.5 py-1 font-semibold ${URGENCY_PILL[cause.urgency]}`}
            >
              {URGENCY_SHORT[cause.urgency]}
            </span>
            <span className="rounded-full bg-muted px-2.5 py-1 font-medium">
              {cause.cost.startsWith("£") ? "Typically " : ""}
              {cause.cost}
            </span>
          </div>
          <p className="mt-3 text-[15px] leading-relaxed">{cause.explain}</p>
          <WhyFits items={cause.whyFits} />
          <p className="mt-2 rounded-xl bg-muted/70 p-3 text-[15px] leading-relaxed">
            <span className="font-semibold">Confirm or rule it out: </span>
            {cause.check}
          </p>
          <FixesLink cause={cause} car={car} />
        </div>
      )}
    </div>
  );
}

function OptionIcon({
  questionId,
  optionId,
  emoji,
}: {
  questionId: string;
  optionId: string;
  emoji: string | undefined;
}) {
  const mapped = OPTION_ICON[`${questionId}.${optionId}`] ?? OPTION_ICON[optionId];
  if (mapped) {
    const [Icon, tile] = mapped;
    return (
      <Tile className={tile}>
        <Icon className="size-[18px]" />
      </Tile>
    );
  }
  return (
    <Tile className="bg-blue-500">
      {emoji ? (
        <EmojiIcon emoji={emoji} className="size-[18px]" />
      ) : (
        <ChevronRight className="size-[18px]" />
      )}
    </Tile>
  );
}

function WhyFits({ items }: { items: string[] }) {
  if (!items.length) return null;
  return (
    <div className="mt-3">
      <p className="text-[13px] font-semibold uppercase tracking-wide text-muted-foreground">
        Why it fits
      </p>
      <ul className="mt-1 space-y-0.5 text-[15px]">
        {[...new Set(items)].map((w) => (
          <li key={w} className="flex gap-2">
            <Check className="mt-1 size-4 shrink-0 text-emerald-600" aria-hidden />
            <span>You said: {w.charAt(0).toLowerCase() + w.slice(1)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const DO_NOW: Record<Urgency, { title: string; body: string; box: string }> = {
  stop: {
    title: "Stop when it's safe",
    body: "Pull over somewhere safe, switch off and get help before driving on.",
    box: "bg-red-600 text-white",
  },
  soon: {
    title: "Book it in soon",
    body: "Arrange a garage check. This guide cannot confirm that the car is safe to drive. If anything gets worse, stop when safe.",
    box: "bg-amber-400 text-black",
  },
  monitor: {
    title: "Keep an eye on it",
    body: "No stop warning was identified from your answers. That is not a safety clearance; if the problem changes, get it checked.",
    box: "bg-emerald-600 text-white",
  },
};

/** What to do now. Comes from the safety rules first; nothing can make it less urgent. */
function DoNow({ urgency, dangers }: { urgency: Urgency; dangers: string[] }) {
  const d = DO_NOW[urgency];
  const lines = dangers.length ? dangers : [d.body];
  return (
    <div className={`mb-4 flex gap-3 rounded-2xl p-4 ${d.box}`}>
      {urgency === "monitor" ? (
        <CircleCheck className="mt-0.5 size-5 shrink-0" />
      ) : (
        <AlertTriangle className="mt-0.5 size-5 shrink-0" />
      )}
      <div className="text-[15px]">
        <p className="text-[13px] font-semibold uppercase tracking-wide opacity-80">
          What to do now
        </p>
        <p className="text-[17px] font-bold">{d.title}</p>
        {lines.map((l) => (
          <p key={l} className="mt-0.5">
            {l}
          </p>
        ))}
      </div>
    </div>
  );
}

/** Fault codes the member typed: a clue, never proof that a part needs replacing. */
function CodeCards({ codes, powertrain }: { codes: CodeInfo[]; powertrain: Powertrain | null }) {
  const standard = codes.filter((c) => !(c.maker && c.general));
  const maker = codes.filter((c) => c.maker && c.general);
  return (
    <>
      <SectionLabel>Your codes</SectionLabel>
      <Group>
        {standard.map((c) => (
          <div key={c.code} className="px-4 py-3">
            <p className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-neutral-900 px-2 py-0.5 font-mono text-[14px] font-bold text-white">
                {c.code}
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-[12px] font-semibold ${URGENCY_PILL[c.urgency]}`}
              >
                {URGENCY_SHORT[c.urgency]}
              </span>
            </p>
            <p className="mt-1.5 text-[16px] font-semibold leading-snug">{c.meaning}</p>
            <p className="mt-1 text-[14px] text-muted-foreground">
              {c.general ? "" : "Often caused by: "}
              {causesFor(c, powertrain).join(" · ")}
            </p>
          </div>
        ))}
        {maker.length > 0 && (
          <div className="px-4 py-3">
            <p className="font-mono text-[14px] font-bold">
              {maker.map((c) => c.code).join(" · ")}
            </p>
            <p className="mt-1 text-[14px] text-muted-foreground">
              Maker-specific codes (BMW, Mini and others use this style). They need a make-specific
              reader such as ISTA for BMW, so we don't guess them.
            </p>
          </div>
        )}
      </Group>
      <SectionNote>
        A code is a clue, not proof a part needs replacing. Wiring, low battery voltage or another
        fault can set it.
      </SectionNote>
    </>
  );
}

function FixesLink({ cause, car }: { cause: CardCause; car: CarChoice | null }) {
  const name = cause.system === "other" ? null : issueSystemName(cause.system);
  return (
    <Link
      to="/issues"
      search={{
        ...(cause.system !== "other" ? { system: cause.system } : {}),
        ...(car?.make ? { make: car.make } : {}),
        ...(car?.model ? { model: car.model } : {}),
      }}
      className="mt-3 inline-flex min-h-11 items-center gap-1 text-[15px] font-medium text-primary"
    >
      {name ? `How owners fixed ${name.toLowerCase()} problems` : "How owners fixed it"}
      <ChevronRight className="size-4" />
    </Link>
  );
}

/**
 * Businesses that can fix this fault and cover the member's area (or the
 * whole UK). Shows nothing at all unless one genuinely fits.
 */
function FaultBusinesses({
  system,
  powertrain,
  stopDriving,
  make,
  userId,
}: {
  system: string;
  powertrain: Powertrain | null;
  stopDriving: boolean;
  make: string | null;
  userId: string | null;
}) {
  const categories = faultCategories(system, powertrain, stopDriving);
  const { data: area } = useQuery({
    queryKey: ["my-area", userId],
    enabled: !!userId,
    queryFn: () => fetchMyArea(userId!),
    staleTime: 10 * 60_000,
  });
  const [typedArea, setTypedArea] = useState("");
  const [areaOverride, setAreaOverride] = useState<string | null>(null);
  const [editingArea, setEditingArea] = useState(false);
  const [areaError, setAreaError] = useState(false);
  const effectiveArea = areaOverride ?? area ?? null;
  const {
    data: businesses,
    isFetching,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["fault-businesses", categories.join(","), system, effectiveArea, make],
    enabled: categories.length > 0 && (!!areaOverride || !userId || area !== undefined),
    queryFn: () => fetchFaultBusinesses({ categories, area: effectiveArea, make, system }),
    staleTime: 10 * 60_000,
  });
  if (!categories.length) return null;
  return (
    <>
      <SectionLabel>Find a business that may be able to help</SectionLabel>
      <Group>
        <div className="space-y-2 px-4 py-3 text-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">
              {effectiveArea
                ? `Searching near ${effectiveArea}`
                : "Add your area to see local services."}
            </span>
            <button
              type="button"
              className="min-h-9 font-semibold text-primary"
              onClick={() => {
                setEditingArea(!editingArea);
                setAreaError(false);
              }}
            >
              {editingArea ? "Close" : effectiveArea ? "Change" : "Add area"}
            </button>
          </div>
          {editingArea && (
            <form
              className="flex flex-wrap gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                const district = postcodeDistrict(typedArea);
                if (!district) {
                  setAreaError(true);
                  return;
                }
                setAreaOverride(district);
                setTypedArea("");
                setEditingArea(false);
                setAreaError(false);
              }}
            >
              <input
                aria-label="Postcode or postcode district"
                className="min-w-0 flex-1 rounded-lg border border-input bg-background px-3 py-2"
                placeholder="e.g. LA3"
                value={typedArea}
                maxLength={12}
                onChange={(e) => setTypedArea(e.target.value)}
              />
              <button
                className="rounded-lg bg-primary px-3 font-semibold text-primary-foreground"
                type="submit"
              >
                Search
              </button>
              {areaError && (
                <p className="w-full text-xs text-destructive" role="alert">
                  Enter a valid UK postcode or district.
                </p>
              )}
              <p className="w-full text-xs text-muted-foreground">
                We only use the postcode district, not your full postcode.
              </p>
            </form>
          )}
          {isFetching && (
            <p className="text-xs text-muted-foreground">Checking services and coverage…</p>
          )}
          {isError && (
            <p className="text-xs text-muted-foreground">
              Couldn't check businesses right now.{" "}
              <button
                type="button"
                className="font-semibold text-primary"
                onClick={() => void refetch()}
              >
                Try again
              </button>
            </p>
          )}
          {!isFetching && !isError && !businesses?.length && (
            <p className="text-xs text-muted-foreground">
              No matching RevMate businesses{" "}
              {effectiveArea ? "cover this area" : "serve nationwide"} yet.
            </p>
          )}
        </div>
        {businesses?.map((b) => (
          <FaultBusinessRow key={b.id} b={b} />
        ))}
      </Group>
    </>
  );
}

function FaultBusinessRow({ b }: { b: FaultBusiness }) {
  const where = coverageLabel(b) ?? whereLabel(b);
  const book = b.booking_url || b.website;
  return (
    <div className="px-4 py-3">
      <Link
        to="/businesses/$businessId"
        params={{ businessId: b.id }}
        className="flex items-center gap-3"
      >
        <span className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-muted">
          <BusinessIdentityImage logo={b.logo_url} photo={b.photo_url} iconClass="size-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1 text-[17px] font-semibold leading-tight">
            <span className="truncate">{b.name}</span>
            {b.verified && (
              <BadgeCheck className="size-4 shrink-0 text-sky-500" aria-label="Verified" />
            )}
          </span>
          <span className="block truncate text-[13px] text-muted-foreground">
            {[BUSINESS_CATEGORY_LABELS[b.category] ?? null, where].filter(Boolean).join(" · ")}
          </span>
          {b.matchedServices.length > 0 && (
            <span className="block truncate text-[13px] font-medium text-primary">
              {b.matchedServices.slice(0, 3).join(" · ")}
            </span>
          )}
          <span className="mt-0.5 flex items-center gap-2 text-[13px] text-muted-foreground">
            {b.reviews_count > 0 && (
              <span className="inline-flex items-center gap-0.5">
                <Star className="size-3.5 fill-amber-400 text-amber-400" aria-hidden />
                {Number(b.rating_avg).toFixed(1)} ({b.reviews_count})
              </span>
            )}
            {/* Paid placement is always labelled. */}
            {b.promoted && (
              <span className="rounded bg-muted px-1.5 py-px text-[11px] font-medium">
                Promoted
              </span>
            )}
          </span>
        </span>
        <ChevronRight className="size-5 shrink-0 text-muted-foreground/60" />
      </Link>
      {(b.phone || book) && (
        <div className="mt-2.5 flex gap-2 pl-14">
          {b.phone && (
            <a
              href={`tel:${b.phone.replace(/[^\d+]/g, "")}`}
              className="inline-flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-full bg-primary px-3 text-[15px] font-semibold text-primary-foreground"
            >
              <Phone className="size-4" /> Call
            </a>
          )}
          {book && (
            <a
              href={book}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="inline-flex min-h-9 flex-1 items-center justify-center rounded-full bg-muted px-3 text-[15px] font-semibold"
            >
              {b.booking_url ? "Book" : "Website"}
            </a>
          )}
        </div>
      )}
    </div>
  );
}
