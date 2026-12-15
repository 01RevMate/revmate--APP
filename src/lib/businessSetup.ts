import { approvalOf } from "@/lib/businessFoundation";
import type { BusinessProfile } from "@/lib/businesses";
import type { ServiceMode } from "@/lib/businessDiscovery";

/** The 0091 service-area columns, which the generated types don't know yet. */
export type ServiceFields = {
  service_mode?: ServiceMode;
  covers_areas?: string[];
  excluded_areas?: string[];
  booking_url?: string | null;
  coverage_url?: string | null;
};

/** Owner-facing status, in plain words, with what to do next. */
export function ownerStatus(b: BusinessProfile): {
  label: string;
  tone: "draft" | "review" | "changes" | "live" | "stopped";
  next: string;
} {
  const a = approvalOf(b);
  if (a.suspended_at)
    return {
      label: "Suspended",
      tone: "stopped",
      next: "Hidden from everyone. Contact RevMate if you think this is a mistake.",
    };
  switch (a.approval_status) {
    case "draft":
      return {
        label: "Draft",
        tone: "draft",
        next: "Only you can see it. Finish the details, then submit it for review.",
      };
    case "pending":
      return {
        label: "In review",
        tone: "review",
        next: "RevMate is checking it. You'll get a notification when it's done.",
      };
    case "needs_changes":
      return {
        label: "Needs changes",
        tone: "changes",
        next: "RevMate asked for a few changes. Make them, then submit again.",
      };
    case "approved":
      return {
        label: "Live",
        tone: "live",
        next: "Anyone can find it. Changes to public details are checked first.",
      };
    case "rejected":
      return {
        label: "Not approved",
        tone: "stopped",
        next: "Open it to see why, and appeal once if you think it's wrong.",
      };
    case "appealed":
      return {
        label: "Appeal in review",
        tone: "review",
        next: "RevMate is looking at your appeal.",
      };
  }
}

export const STATUS_TONE: Record<ReturnType<typeof ownerStatus>["tone"], string> = {
  draft: "bg-muted text-foreground",
  review: "bg-amber-500/15 text-amber-800 dark:text-amber-300",
  changes: "bg-orange-500/15 text-orange-800 dark:text-orange-300",
  live: "bg-emerald-500/15 text-emerald-800 dark:text-emerald-300",
  stopped: "bg-red-500/15 text-red-800 dark:text-red-300",
};

/** What's still missing before review (required) or worth adding (optional). */
export function setupChecklist(
  b: BusinessProfile & ServiceFields,
  serviceAreas: boolean,
): { label: string; done: boolean; required: boolean }[] {
  const mode = b.service_mode ?? "premises";
  const travels = serviceAreas && mode !== "premises";
  return [
    {
      label: "Name and category",
      done: (b.name ?? "").trim().length >= 2 && !!b.category,
      required: true,
    },
    {
      label: "Description (20+ characters)",
      done: (b.description ?? "").trim().length >= 20,
      required: true,
    },
    {
      label: mode === "mobile" ? "Town you're based in" : "Town or postcode",
      done: !!(b.town || b.postcode_district),
      required: true,
    },
    ...(travels
      ? [{ label: "Areas you travel to", done: (b.covers_areas ?? []).length > 0, required: true }]
      : []),
    {
      label: "A way to contact you (phone, email, website or booking link)",
      done: !!(b.phone || b.email || b.website || b.booking_url),
      required: false,
    },
    { label: "Logo", done: !!b.logo_url, required: false },
    { label: "Services you offer", done: (b.services ?? []).length > 0, required: false },
    ...(mode !== "mobile"
      ? [
          {
            label: "Opening hours",
            done: !!b.opening_hours && Object.values(b.opening_hours).some(Boolean),
            required: false,
          },
        ]
      : []),
  ];
}

/** "GL50, gl51 GL" → ["GL50", "GL51", "GL"]; returns the bad entries too so the form can say which. */
export function parseAreas(text: string): { areas: string[]; bad: string[] } {
  const areas: string[] = [];
  const bad: string[] = [];
  for (const raw of text.split(/[,;\n]+/)) {
    const v = raw.trim().toUpperCase().replace(/\s+/g, "");
    if (!v) continue;
    if (/^[A-Z]{1,2}([0-9][0-9A-Z]?)?$/.test(v)) {
      if (!areas.includes(v)) areas.push(v);
    } else bad.push(raw.trim());
  }
  return { areas, bad };
}

export const isHttps = (url: string) => /^https:\/\/[^\s]+\.[^\s]+/.test(url.trim());

/** Tap-to-add services for kinds of business where drivers search by what's covered. */
export const SERVICE_SUGGESTIONS: Record<string, string[]> = {
  recovery: [
    "Electric cars (EVs)",
    "Hybrids",
    "Cars",
    "Vans",
    "Motorbikes",
    "4x4s and SUVs",
    "Low and prestige cars",
    "Classic cars",
    "Flatbed",
    "Motorway recovery",
    "Accident recovery",
    "Jump starts",
    "24/7",
  ],
  ev_specialist: [
    "EV servicing",
    "12V battery",
    "High-voltage battery checks",
    "Battery health report",
    "Charging faults",
    "Brakes and tyres for EVs",
    "Mobile EV servicing",
  ],
  mobile_mechanic: [
    "Servicing",
    "Brakes",
    "Diagnostics",
    "Batteries",
    "EVs and hybrids",
    "Clutches",
  ],
};
