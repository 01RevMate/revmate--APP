import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  Circle,
  Eye,
  Loader2,
  Plus,
  Send,
  Store,
  Truck,
  Building2,
  Repeat,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import {
  BUSINESS_SECTORS,
  createMyBusiness,
  fetchMyBusinesses,
  postcodeDistrict,
  type BusinessProfile,
} from "@/lib/businesses";
import { uploadImage, validateImageFile } from "@/lib/uploads";
import { useBusinessAccount } from "@/hooks/useBusinessAccount";
import { submitBusiness, useBusinessFoundation } from "@/lib/businessFoundation";
import { useServiceAreas, type ServiceMode, type SearchResult } from "@/lib/businessDiscovery";
import {
  isHttps,
  ownerStatus,
  parseAreas,
  SERVICE_SUGGESTIONS,
  setupChecklist,
  STATUS_TONE,
  type ServiceFields,
} from "@/lib/businessSetup";
import { BusinessResultCard } from "@/components/BusinessSearch";
import { ServiceChips } from "@/components/ServiceChips";

export const Route = createFileRoute("/businesses/manage")({
  head: () => ({
    meta: [
      { title: "My business — RevMate" },
      {
        name: "description",
        content:
          "Add and manage your car business, contact details, photos and reviews on RevMate.",
      },
      { property: "og:title", content: "My business — RevMate" },
      {
        property: "og:description",
        content: "Manage your business profile with your normal RevMate account.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: MyBusinessPage,
});

const input =
  "w-full rounded-xl border border-input bg-background px-3 py-2.5 text-base sm:text-sm";

function MyBusinessPage() {
  const { user, loading } = useAuth();
  const businessAccount = useBusinessAccount();
  const foundation = useBusinessFoundation();
  const serviceAreas = useServiceAreas();
  const {
    data: mine = [],
    isPending,
    error,
    refetch,
  } = useQuery({
    queryKey: ["my-businesses", user?.id],
    queryFn: () => (user ? fetchMyBusinesses(user.id) : Promise.resolve([])),
    enabled: !!user,
  });
  const [adding, setAdding] = useState(false);

  if (loading) return <main className="mx-auto max-w-2xl px-4 py-6">Loading…</main>;

  if (!user) {
    return (
      <main className="mx-auto max-w-xl px-4 py-8">
        <Store className="size-8 text-primary" aria-hidden />
        <h1 className="mt-2 text-2xl font-bold">Put your business on RevMate</h1>
        <p className="mt-2 text-muted-foreground">
          Garages, detailers, bodyshops, mobile mechanics and EV specialists can add a free page so
          local drivers can find and contact them. It takes about 5 minutes.
        </p>
        <ol className="mt-4 space-y-2 text-sm">
          {[
            "Create your free RevMate account (or log in)",
            "Add your business details and where you work",
            "RevMate checks it, then it goes live",
          ].map((s, i) => (
            <li key={s} className="flex gap-2">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                {i + 1}
              </span>
              {s}
            </li>
          ))}
        </ol>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row">
          <Button asChild size="lg">
            <Link to="/signup" search={{ redirect: "/businesses/manage" }}>
              Create account
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link to="/login" search={{ redirect: "/businesses/manage" }}>
              Log in
            </Link>
          </Button>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          After confirming your email you'll come straight back here.
        </p>
      </main>
    );
  }

  // The business-account switch (if installed) is turned on right here, not via Settings.
  if (
    !isPending &&
    !businessAccount.loading &&
    businessAccount.switchAvailable &&
    !businessAccount.enabled
  ) {
    return (
      <main className="mx-auto max-w-xl px-4 py-8">
        <Store className="size-8 text-primary" aria-hidden />
        <h1 className="mt-2 text-2xl font-bold">Set up your business</h1>
        <p className="mt-2 text-muted-foreground">
          This adds business tools to your RevMate account so you can create and manage a business
          page. Your personal profile doesn't change.
        </p>
        <Button
          size="lg"
          className="mt-5"
          disabled={businessAccount.setEnabled.isPending}
          onClick={() =>
            businessAccount.setEnabled.mutate(true, {
              onError: (err) =>
                toast.error(
                  err instanceof Error ? err.message : "Couldn't switch on business tools",
                ),
            })
          }
        >
          {businessAccount.setEnabled.isPending ? <Loader2 className="animate-spin" /> : <Store />}
          Set up my business
        </Button>
      </main>
    );
  }

  if (!foundation && !isPending && mine.length === 0) {
    return (
      <main className="mx-auto max-w-xl px-4 py-8">
        <h1 className="text-2xl font-bold">My business</h1>
        <p className="mt-3 rounded-xl border border-border bg-muted/40 p-4 text-sm text-muted-foreground">
          Adding a business isn't available just yet. It will switch on here as soon as business
          approvals are ready.
        </p>
      </main>
    );
  }

  const showWizard = foundation && (adding || (!isPending && !error && mine.length === 0));
  if (showWizard) {
    return (
      <SetupWizard
        userId={user.id}
        serviceAreas={serviceAreas}
        onCancel={mine.length > 0 ? () => setAdding(false) : undefined}
      />
    );
  }

  return (
    <main className="mx-auto max-w-2xl px-4 py-6">
      <Link to="/businesses" className="text-sm text-muted-foreground">
        ← Find a business
      </Link>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <h1 className="flex items-center gap-2 text-2xl font-bold">
          <Store className="size-6 text-primary" /> My business
        </h1>
        {foundation && mine.length > 0 && mine.length < 3 && (
          <Button variant="outline" onClick={() => setAdding(true)}>
            <Plus /> Add another
          </Button>
        )}
      </div>
      {isPending && <p className="mt-4 text-muted-foreground">Loading your businesses…</p>}
      {error && (
        <div role="alert" className="mt-4">
          <p>Couldn't load your businesses.</p>
          <Button variant="outline" onClick={() => void refetch()}>
            Try again
          </Button>
        </div>
      )}
      <ul className="mt-4 space-y-3">
        {(mine as (BusinessProfile & ServiceFields)[]).map((b) => (
          <BusinessDashboardCard key={b.id} b={b} serviceAreas={serviceAreas} />
        ))}
      </ul>
    </main>
  );
}

function BusinessDashboardCard({
  b,
  serviceAreas,
}: {
  b: BusinessProfile & ServiceFields;
  serviceAreas: boolean;
}) {
  const status = ownerStatus(b);
  const checklist = setupChecklist(b, serviceAreas);
  const missingRequired = checklist.filter((c) => c.required && !c.done);
  const missingOptional = checklist.filter((c) => !c.required && !c.done);
  const reason = (b as { review_reason?: string | null }).review_reason;
  const editable = status.tone === "draft" || status.tone === "changes";
  return (
    <li className="rounded-2xl border border-border bg-card p-4">
      <div className="flex items-center gap-3">
        {b.logo_url ? (
          <img src={b.logo_url} alt="" className="size-12 rounded-lg bg-muted object-contain" />
        ) : (
          <span className="flex size-12 items-center justify-center rounded-lg bg-muted">
            <Store className="size-6 text-muted-foreground" aria-hidden />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="break-words font-semibold">{b.name}</p>
          <span
            className={`mt-0.5 inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS_TONE[status.tone]}`}
          >
            {status.label}
          </span>
        </div>
      </div>
      <p className="mt-3 text-sm">{status.next}</p>
      {status.tone === "changes" && reason && (
        <p className="mt-2 rounded-lg bg-orange-500/10 p-2 text-sm">
          <span className="font-semibold">RevMate said:</span> {reason}
        </p>
      )}
      {editable && (missingRequired.length > 0 || missingOptional.length > 0) && (
        <ul className="mt-3 space-y-1 text-sm">
          {[...missingRequired, ...missingOptional].slice(0, 5).map((c) => (
            <li key={c.label} className="flex items-center gap-2 text-muted-foreground">
              <Circle className="size-3.5" aria-hidden /> {c.label}
              {!c.required && <span className="text-xs">(optional)</span>}
            </li>
          ))}
        </ul>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        <Button asChild>
          <Link
            to="/businesses/$businessId"
            params={{ businessId: b.id }}
            search={{ manage: true }}
          >
            {editable ? (missingRequired.length ? "Continue setup" : "Review & submit") : "Manage"}
          </Link>
        </Button>
        <Button asChild variant="outline">
          <Link to="/businesses/$businessId" params={{ businessId: b.id }}>
            <Eye /> {status.tone === "live" ? "View public page" : "Preview"}
          </Link>
        </Button>
      </div>
    </li>
  );
}

// ---------- New business: four short steps ----------

type Draft = {
  step: number;
  name: string;
  category: string;
  description: string;
  logo: string | null;
  mode: ServiceMode;
  town: string;
  postcode: string;
  address: string;
  covers: string;
  excludes: string;
  phone: string;
  email: string;
  website: string;
  booking: string;
  coverageUrl: string;
  services: string;
};

const EMPTY: Draft = {
  step: 0,
  name: "",
  category: "garage",
  description: "",
  logo: null,
  mode: "premises",
  town: "",
  postcode: "",
  address: "",
  covers: "",
  excludes: "",
  phone: "",
  email: "",
  website: "",
  booking: "",
  coverageUrl: "",
  services: "",
};
const STEPS = ["Business details", "How you serve customers", "Contact & logo", "Preview"];

const draftKey = (userId: string) => `revmate:business-draft:${userId}`;
function loadDraft(userId: string): Draft | null {
  try {
    const raw = localStorage.getItem(draftKey(userId));
    return raw ? { ...EMPTY, ...(JSON.parse(raw) as Partial<Draft>) } : null;
  } catch {
    return null;
  }
}
function storeDraft(userId: string, d: Draft | null) {
  try {
    if (d) localStorage.setItem(draftKey(userId), JSON.stringify(d));
    else localStorage.removeItem(draftKey(userId));
  } catch {
    // Private browsing: the draft lives for this visit only.
  }
}

function SetupWizard({
  userId,
  serviceAreas,
  onCancel,
}: {
  userId: string;
  serviceAreas: boolean;
  onCancel: (() => void) | undefined;
}) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [d, setD] = useState<Draft>(() => loadDraft(userId) ?? EMPTY);
  const [restored] = useState(() => !!loadDraft(userId));
  const [saving, setSaving] = useState<"draft" | "submit" | null>(null);
  const [uploading, setUploading] = useState(false);
  const [triedNext, setTriedNext] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const done = useRef(false);
  const dirty = JSON.stringify({ ...d, step: 0 }) !== JSON.stringify(EMPTY);

  // Keep the draft on this device as they go, and warn before leaving with unsaved changes.
  useEffect(() => {
    if (!done.current) storeDraft(userId, dirty ? d : null);
  }, [d, dirty, userId]);
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (dirty && !done.current) e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const set = (patch: Partial<Draft>) => setD((prev) => ({ ...prev, ...patch }));
  const mode = serviceAreas ? d.mode : "premises";
  const covers = parseAreas(d.covers);
  const excludes = parseAreas(d.excludes);
  const district = postcodeDistrict(d.postcode);
  const linkProblems = (
    [
      ["website", d.website, "Website"],
      ["booking", d.booking, "Booking or enquiry link"],
      ["coverageUrl", d.coverageUrl, "Coverage page link"],
    ] as const
  ).filter(([, v]) => v.trim() && !isHttps(v));

  const stepErrors: string[][] = [
    [...(d.name.trim().length < 2 ? ["Add your business name."] : [])],
    [
      ...(mode !== "mobile" && !district
        ? ["Add the postcode customers come to (e.g. GL52 3AB or GL52)."]
        : []),
      ...(mode === "mobile" && !d.town.trim()
        ? ["Add the town you're based in (not your home address)."]
        : []),
      ...(mode !== "premises" && covers.areas.length === 0
        ? ["Add at least one area you travel to."]
        : []),
      ...(covers.bad.length
        ? [`These aren't postcode areas or districts: ${covers.bad.join(", ")}.`]
        : []),
      ...(excludes.bad.length
        ? [`These aren't postcode areas or districts: ${excludes.bad.join(", ")}.`]
        : []),
    ],
    linkProblems.map(([, , label]) => `${label} needs to start with https://`),
    [],
  ];
  const submitProblems = [
    ...stepErrors.flat(),
    ...(d.description.trim().length < 20
      ? ["Write a description of at least 20 characters (step 1)."]
      : []),
  ];

  function next() {
    setTriedNext(true);
    if (stepErrors[d.step]!.length) return;
    setTriedNext(false);
    set({ step: Math.min(3, d.step + 1) });
    window.scrollTo({ top: 0 });
  }

  async function upload(file: File | undefined) {
    if (!file) return;
    const problem = validateImageFile(file);
    if (problem) return void toast.error(problem);
    setUploading(true);
    try {
      set({ logo: await uploadImage("user-media", userId, file) });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't upload the logo");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function save(submit: boolean) {
    if (saving) return;
    const problems = submit ? submitProblems : stepErrors[0]!;
    if (problems.length) {
      setTriedNext(true);
      toast.error(problems[0]!);
      return;
    }
    if (!submit && linkProblems.length) return void toast.error(stepErrors[2]![0]!);
    setSaving(submit ? "submit" : "draft");
    try {
      const id = await createMyBusiness({
        name: d.name.trim(),
        category: d.category,
        description: d.description.trim(),
        town: d.town.trim() || null,
        contact_name: null,
        email: d.email.trim() || null,
        phone: d.phone.trim() || null,
        logo_url: d.logo,
        website: d.website.trim() || null,
        services: d.services
          .split(",")
          .map((x) => x.trim())
          .filter(Boolean)
          .slice(0, 30),
        ...(mode !== "mobile"
          ? { postcode_district: district, address: d.address.trim() || null }
          : { postcode_district: null, address: null }),
        ...(serviceAreas
          ? {
              service_mode: mode,
              covers_areas: mode === "premises" ? [] : covers.areas,
              excluded_areas: mode === "premises" ? [] : excludes.areas,
              booking_url: d.booking.trim() || null,
              coverage_url: mode === "premises" ? null : d.coverageUrl.trim() || null,
            }
          : {}),
      });
      done.current = true;
      storeDraft(userId, null);
      let submitted = false;
      if (submit) {
        try {
          await submitBusiness(id);
          submitted = true;
        } catch (err) {
          toast.error(
            err instanceof Error
              ? err.message
              : "Saved as a draft, but it couldn't be submitted yet.",
          );
        }
      }
      toast.success(
        submitted
          ? "Submitted for review. Add photos and opening hours while you wait."
          : "Draft saved. Add photos and hours, then submit it for review.",
      );
      void queryClient.invalidateQueries({ queryKey: ["my-businesses"] });
      await navigate({
        to: "/businesses/$businessId",
        params: { businessId: id },
        search: { manage: true },
      });
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Couldn't save your business. Your details are still here.",
      );
    } finally {
      setSaving(null);
    }
  }

  const errors = triedNext ? stepErrors[d.step]! : [];
  const preview: SearchResult = {
    id: "preview",
    name: d.name.trim() || "Your business",
    category: d.category,
    description: d.description,
    town: d.town.trim() || null,
    postcode_district: mode !== "mobile" ? district : null,
    logo_url: d.logo,
    photo_url: d.logo,
    verified: false,
    rating_avg: 0,
    reviews_count: 0,
    rating_score: 0,
    trust_level: "new",
    service_mode: mode,
    serves_nationwide: false,
    promoted: false,
    coverage: null,
    match_tier: 5,
    opening_hours: null,
    services: d.services
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean),
    phone: d.phone.trim() || null,
    website: d.website.trim() || null,
    booking_url: d.booking.trim() || null,
    coverage_url: d.coverageUrl.trim() || null,
    address: mode !== "mobile" ? d.address.trim() || null : null,
    searched_district: null,
    total_count: 1,
  };

  return (
    <main className="mx-auto max-w-xl px-4 pb-28 pt-5">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-xl font-bold sm:text-2xl">Add your business</h1>
        {onCancel && (
          <Button variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>
      {restored && d.step === 0 && dirty && (
        <p className="mt-2 rounded-lg bg-muted/60 p-2 text-sm">
          We've kept what you entered last time.
        </p>
      )}
      <ol className="mt-4 flex gap-1.5" aria-label="Steps">
        {STEPS.map((label, i) => (
          <li key={label} className="flex-1">
            <span
              className={`block h-1.5 rounded-full ${i <= d.step ? "bg-primary" : "bg-muted"}`}
            />
            <span
              className={`mt-1 hidden text-[11px] sm:block ${i === d.step ? "font-semibold" : "text-muted-foreground"}`}
            >
              {label}
            </span>
          </li>
        ))}
      </ol>
      <h2 className="mt-4 text-lg font-semibold">
        <span className="text-muted-foreground">Step {d.step + 1} of 4 · </span>
        {STEPS[d.step]}
      </h2>

      {errors.length > 0 && (
        <div
          role="alert"
          className="mt-3 rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm"
        >
          {errors.map((e) => (
            <p key={e}>{e}</p>
          ))}
        </div>
      )}

      <div className="mt-4 space-y-4">
        {d.step === 0 && (
          <>
            <Field label="Business name" required>
              <input
                className={input}
                maxLength={100}
                value={d.name}
                onChange={(e) => set({ name: e.target.value })}
              />
            </Field>
            <Field label="What kind of business?" required>
              <select
                className={input}
                value={d.category}
                onChange={(e) => set({ category: e.target.value })}
              >
                {BUSINESS_SECTORS.map((s) => (
                  <optgroup key={s.id} label={s.label}>
                    {s.categories.map(([id, label]) => (
                      <option key={id} value={id}>
                        {label}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </Field>
            {SERVICE_SUGGESTIONS[d.category] && (
              <div>
                <p className="mb-1.5 text-sm font-medium">
                  {d.category === "recovery" ? "What can you recover?" : "What do you offer?"}{" "}
                  <span className="text-xs font-normal text-muted-foreground">
                    (tap all that apply)
                  </span>
                </p>
                <ServiceChips
                  category={d.category}
                  value={d.services}
                  onChange={(services) => set({ services })}
                />
              </div>
            )}
            <Field
              label="Short description"
              hint={`Needed before review: at least 20 characters (${d.description.trim().length} so far). e.g. "Family-run garage servicing all makes, including hybrids and EVs."`}
            >
              <textarea
                className={input}
                rows={4}
                maxLength={2000}
                value={d.description}
                onChange={(e) => set({ description: e.target.value })}
              />
            </Field>
          </>
        )}

        {d.step === 1 && (
          <>
            {serviceAreas && (
              <fieldset>
                <legend className="mb-2 text-sm font-medium">
                  How do you serve customers? <span className="text-destructive">*</span>
                </legend>
                <div className="grid gap-2">
                  {(
                    [
                      [
                        "premises",
                        "Customers come to us",
                        "A garage, workshop, showroom or unit",
                        Building2,
                      ],
                      [
                        "mobile",
                        "We travel to customers",
                        "Mobile service, no premises customers visit",
                        Truck,
                      ],
                      ["both", "Both", "Customers can visit, and we travel too", Repeat],
                    ] as const
                  ).map(([value, title, sub, Icon]) => (
                    <label
                      key={value}
                      className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 ${d.mode === value ? "border-primary bg-primary/5" : "border-input"}`}
                    >
                      <input
                        type="radio"
                        name="mode"
                        className="sr-only"
                        checked={d.mode === value}
                        onChange={() => set({ mode: value })}
                      />
                      <Icon className="size-5 shrink-0 text-primary" aria-hidden />
                      <span className="flex-1">
                        <span className="block font-semibold">{title}</span>
                        <span className="block text-xs text-muted-foreground">{sub}</span>
                      </span>
                      {d.mode === value && <Check className="size-5 text-primary" aria-hidden />}
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
            {mode !== "mobile" && (
              <>
                <Field
                  label="Postcode customers come to"
                  required
                  hint="We show your area in search. The full address below is optional."
                >
                  <input
                    className={input}
                    value={d.postcode}
                    autoComplete="postal-code"
                    placeholder="e.g. GL52 3AB"
                    onChange={(e) => set({ postcode: e.target.value })}
                  />
                </Field>
                <Field label="Address" hint="Shown on your page with a Directions button.">
                  <input
                    className={input}
                    maxLength={200}
                    value={d.address}
                    placeholder="e.g. Unit 4, Kingsditch Lane, Cheltenham"
                    onChange={(e) => set({ address: e.target.value })}
                  />
                </Field>
              </>
            )}
            <Field
              label="Town"
              required={mode === "mobile"}
              hint={
                mode === "mobile" ? "The town you're based in. Never your home address." : undefined
              }
            >
              <input
                className={input}
                maxLength={60}
                value={d.town}
                onChange={(e) => set({ town: e.target.value })}
              />
            </Field>
            {mode !== "premises" && (
              <>
                <Field
                  label="Areas you travel to"
                  required
                  hint='Postcode districts like GL50, GL51 or a whole area like GL. Separate with commas. We only say "Covers your area" for these.'
                >
                  <textarea
                    className={input}
                    rows={2}
                    value={d.covers}
                    placeholder="GL50, GL51, GL52, GL53"
                    onChange={(e) => set({ covers: e.target.value })}
                  />
                </Field>
                <Field
                  label="Places you don't go"
                  hint="These always win over the list above, e.g. GL12."
                >
                  <input
                    className={input}
                    value={d.excludes}
                    placeholder="GL12"
                    onChange={(e) => set({ excludes: e.target.value })}
                  />
                </Field>
                {covers.areas.length > 0 && (
                  <p className="text-xs text-muted-foreground">
                    Covers: {covers.areas.join(", ")}
                    {excludes.areas.length > 0 && ` · Not: ${excludes.areas.join(", ")}`}
                  </p>
                )}
                <Field
                  label="Your coverage page"
                  hint="A page on your site where customers can check their postcode (https://…)."
                >
                  <input
                    className={input}
                    inputMode="url"
                    value={d.coverageUrl}
                    placeholder="https://"
                    onChange={(e) => set({ coverageUrl: e.target.value })}
                  />
                </Field>
              </>
            )}
          </>
        )}

        {d.step === 2 && (
          <>
            <p className="text-sm text-muted-foreground">
              These are public. Only add details you're happy for customers to see. All optional,
              but give customers at least one way to reach you.
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Phone">
                <input
                  className={input}
                  type="tel"
                  maxLength={30}
                  value={d.phone}
                  onChange={(e) => set({ phone: e.target.value })}
                />
              </Field>
              <Field label="Email">
                <input
                  className={input}
                  type="email"
                  maxLength={120}
                  value={d.email}
                  onChange={(e) => set({ email: e.target.value })}
                />
              </Field>
            </div>
            <Field label="Website">
              <input
                className={input}
                inputMode="url"
                placeholder="https://"
                value={d.website}
                onChange={(e) => set({ website: e.target.value })}
              />
            </Field>
            {serviceAreas && (
              <Field
                label="Booking or enquiry link"
                hint="Where customers book or ask for a quote. Shown as your main button."
              >
                <input
                  className={input}
                  inputMode="url"
                  placeholder="https://"
                  value={d.booking}
                  onChange={(e) => set({ booking: e.target.value })}
                />
              </Field>
            )}
            <div>
              <p className="mb-1 text-sm font-medium">Logo</p>
              <div className="flex items-center gap-3">
                {d.logo && (
                  <img
                    src={d.logo}
                    alt="Logo preview"
                    className="size-16 rounded-lg border border-border object-contain"
                  />
                )}
                <Button
                  type="button"
                  variant="outline"
                  disabled={uploading}
                  onClick={() => fileRef.current?.click()}
                >
                  {uploading ? <Loader2 className="animate-spin" /> : <Camera />}
                  {uploading ? "Uploading…" : d.logo ? "Change logo" : "Add logo"}
                </Button>
                {d.logo && (
                  <Button type="button" variant="ghost" onClick={() => set({ logo: null })}>
                    Remove
                  </Button>
                )}
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  aria-label="Business logo"
                  className="hidden"
                  onChange={(e) => void upload(e.target.files?.[0])}
                />
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                You can add photos, services and opening hours on the next screen.
              </p>
            </div>
          </>
        )}

        {d.step === 3 && (
          <>
            <p className="text-sm text-muted-foreground">
              This is how you'll appear in search once approved.
            </p>
            <ul className="pointer-events-none" aria-label="Search result preview">
              <BusinessResultCard b={preview} labelPromoted={false} areaActive={false} />
            </ul>
            <dl className="divide-y divide-border rounded-xl border border-border text-sm">
              {(
                [
                  [
                    "Kind",
                    BUSINESS_SECTORS.flatMap((s) => s.categories).find(
                      ([id]) => id === d.category,
                    )?.[1],
                  ],
                  [
                    "Serves customers",
                    mode === "premises"
                      ? "Customers come to us"
                      : mode === "mobile"
                        ? "We travel to customers"
                        : "Both",
                  ],
                  [
                    "Where",
                    mode === "mobile" ? d.town : [d.address, district].filter(Boolean).join(", "),
                  ],
                  ...(mode !== "premises"
                    ? ([
                        [
                          "Travels to",
                          covers.areas.join(", ") +
                            (excludes.areas.length ? ` (not ${excludes.areas.join(", ")})` : ""),
                        ],
                      ] as const)
                    : []),
                  [
                    "Contact",
                    [d.phone, d.email, d.website, d.booking].filter(Boolean).join(" · ") ||
                      "None yet",
                  ],
                  ["Description", d.description.trim() || "None yet"],
                ] as const
              ).map(([k, v]) => (
                <div key={k} className="flex gap-3 px-3 py-2">
                  <dt className="w-28 shrink-0 text-muted-foreground">{k}</dt>
                  <dd className="min-w-0 break-words">{v}</dd>
                </div>
              ))}
            </dl>
            {submitProblems.length > 0 ? (
              <div className="rounded-lg bg-muted/60 p-3 text-sm">
                <p className="font-semibold">Before you can submit:</p>
                {submitProblems.map((p) => (
                  <p key={p}>• {p}</p>
                ))}
                <p className="mt-1 text-muted-foreground">
                  You can save it as a draft now and finish later.
                </p>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                Submitting sends it to RevMate to check it's a genuine car business. It stays
                private until approved.
              </p>
            )}
          </>
        )}
      </div>

      <div className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-30 -mx-4 mt-6 border-y border-border bg-background/95 px-4 py-3 backdrop-blur md:bottom-0 md:mx-0 md:border-0 md:bg-transparent md:px-0">
        <div className="mx-auto flex max-w-xl items-center gap-2">
          {d.step > 0 && (
            <Button variant="ghost" onClick={() => set({ step: d.step - 1 })} aria-label="Back">
              <ArrowLeft />
            </Button>
          )}
          <Button
            variant="outline"
            disabled={!!saving || d.name.trim().length < 2}
            onClick={() => void save(false)}
          >
            {saving === "draft" ? <Loader2 className="animate-spin" /> : null} Save draft
          </Button>
          {d.step < 3 ? (
            <Button className="ml-auto" onClick={next}>
              {d.step === 2 ? "Preview" : "Next"} <ArrowRight />
            </Button>
          ) : (
            <Button
              className="ml-auto"
              disabled={!!saving || submitProblems.length > 0}
              onClick={() => void save(true)}
            >
              {saving === "submit" ? <Loader2 className="animate-spin" /> : <Send />} Submit for
              review
            </Button>
          )}
        </div>
      </div>
    </main>
  );
}

function Field({
  label,
  hint,
  required,
  children,
}: {
  label: string;
  hint?: string | undefined;
  required?: boolean | undefined;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium">
        {label}{" "}
        {required ? (
          <span className="text-destructive">*</span>
        ) : (
          <span className="text-xs font-normal text-muted-foreground">(optional)</span>
        )}
      </span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted-foreground">{hint}</span>}
    </label>
  );
}
