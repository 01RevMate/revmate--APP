import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { CommunityChargerCard } from "@/components/CommunityChargerCard";
import { useOwnsEv } from "@/lib/communityChargers";
import { buildSignals, rankListings, useListingInterests } from "@/lib/forYouListings";
import { readRecentlyViewed } from "@/lib/marketplace";
import {
  BadgePoundSterling,
  BookOpen,
  CalendarDays,
  Car,
  ChevronRight,
  Fuel,
  MessageCircleQuestion,
  Plus,
  PlugZap,
  Puzzle,
  Stethoscope,
  Store,
  Warehouse,
  type LucideIcon,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { FoundingSpotsBanner } from "@/components/FoundingMember";
import { useAuthModal } from "@/hooks/useAuthModal";
import { useProfile } from "@/hooks/useProfile";
import { useSocialFeatures } from "@/lib/features";
import { fetchActiveListings } from "@/lib/listings";
import { fetchGarage } from "@/lib/garage";
import { daysUntil, dueState, useCarCareFeature, type DueState } from "@/lib/carCare";
import { displayUsernameWithoutAt } from "@/lib/usernames";
import { formatPrice } from "@/lib/marketplace";
import { DealsStrip } from "@/components/DealsStrip";
import { ShopsSection } from "@/components/ShopsSection";
import { useEssentialsPreferences } from "@/hooks/useEssentialsPreferences";
import { PersonaliseEssentials, HOME_TOOL_LABELS } from "@/components/PersonaliseEssentials";
import { CarLogo } from "@/components/CarLogo";

// Essentials: the practical, just-for-me side of RevMate, styled like an
// iOS app — grey background, white rounded cards, big tap targets and
// Settings-style grouped lists. Nothing social on this page.

type LinkTarget =
  | { to: "/marketplace"; search: { type?: "car" | "part" } }
  | {
      to:
        | "/sell"
        | "/ev-help"
        | "/ask"
        | "/cars"
        | "/garage"
        | "/meets"
        | "/issues"
        | "/diagnose"
        | "/businesses"
        | "/ev-chargers"
        | "/fuel-prices";
    };

/** One heading style for every Essentials section. */
const HEADING = "px-1 text-base font-bold";

/** A circular shortcut icon with a centred glyph. */
function AppIcon({
  icon: Icon,
  colour,
  size = "md",
}: {
  icon: LucideIcon;
  colour: string;
  size?: "md" | "lg";
}) {
  return (
    <span
      className={`app-icon flex shrink-0 items-center justify-center rounded-full text-white ${colour} ${size === "lg" ? "size-12" : "size-8"}`}
    >
      <Icon className={size === "lg" ? "size-6" : "size-[18px]"} strokeWidth={2.2} />
    </span>
  );
}

const DUE_COLOUR: Record<DueState, string> = {
  ok: "text-emerald-600 dark:text-emerald-400",
  soon: "text-amber-600 dark:text-amber-400",
  urgent: "text-orange-600 dark:text-orange-400",
  overdue: "text-red-600 dark:text-red-400",
};

/** "16 days" / "Today" / "3 days late" in big type for the car cards. */
function DueBlock({ label, date }: { label: string; date: string | null }) {
  if (!date) {
    return (
      <div className="flex-1 rounded-2xl bg-white/12 px-3 py-2 backdrop-blur">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-white/70">{label}</p>
        <p className="text-sm font-semibold text-white">Add date</p>
      </div>
    );
  }
  const days = daysUntil(date);
  const state = dueState(date);
  return (
    <div className="flex-1 rounded-2xl bg-white px-3 py-2 dark:bg-neutral-900">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p className={`text-lg font-bold leading-tight ${DUE_COLOUR[state]}`}>
        {days === 0 ? "Today" : days < 0 ? `${-days}d late` : `${days} days`}
      </p>
    </div>
  );
}

function MyCars() {
  const { user } = useAuth();
  const { open: openAuthModal } = useAuthModal();
  const { data: profile } = useProfile();
  const careOn = useCarCareFeature();
  const { data: garage } = useQuery({
    queryKey: ["garage", user?.id],
    enabled: !!user,
    queryFn: () => fetchGarage(user!.id),
  });
  const cars = (garage ?? []).filter((car) => car.ownership_status !== "previous");

  if (!user || cars.length === 0) {
    return (
      <Link
        to="/garage"
        onClick={(e) => {
          if (!user) {
            e.preventDefault();
            openAuthModal("Create a free account to add your car and get MOT and tax reminders.");
          }
        }}
        className="flex items-center gap-4 rounded-3xl bg-gradient-to-br from-slate-800 to-slate-950 p-5 dark:from-neutral-700 dark:to-neutral-900 text-white shadow-sm"
      >
        <span className="flex size-12 items-center justify-center rounded-2xl bg-white/15">
          <Plus className="size-6" />
        </span>
        <span>
          <span className="block text-lg font-bold">Add your car</span>
          <span className="block text-sm text-white/75">
            MOT and tax countdowns, reminders and fixes for your model
          </span>
        </span>
      </Link>
    );
  }

  return (
    <div className="-mx-4 -mb-6 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-7 pt-1 [&::-webkit-scrollbar]:hidden">
      {cars.map((car) => (
        <div
          key={car.id}
          className={`glow-card shrink-0 snap-start ${cars.length === 1 ? "w-full" : "w-[85%] sm:w-80"}`}
          style={
            car.photo_url
              ? ({ "--glow-src": `url(${JSON.stringify(car.photo_url)})` } as React.CSSProperties)
              : undefined
          }
        >
          <Link
            to="/u/$username/cars/$carId"
            params={{ username: displayUsernameWithoutAt(profile?.username), carId: car.id }}
            className="relative flex h-48 w-full flex-col justify-between overflow-hidden rounded-3xl bg-gradient-to-br from-slate-700 via-slate-900 to-black p-4 text-white"
          >
            {car.photo_url ? (
              <img
                src={car.photo_url}
                alt={`${[car.make, car.model].filter(Boolean).join(" ")}${car.nickname ? ` “${car.nickname}”` : ""}`}
                className="absolute inset-0 size-full object-cover"
              />
            ) : (
              <CarLogo
                make={car.make}
                className="absolute right-4 top-4 size-14 rounded-2xl bg-white p-1.5 opacity-95"
              />
            )}
            <span className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/10" />
            <span className="relative">
              <span className="block text-lg font-bold leading-tight drop-shadow">
                {car.nickname || `${car.make} ${car.model}`}
              </span>
              <span className="block text-sm text-white/80 drop-shadow">
                {[car.year, car.make, car.model].filter(Boolean).join(" ")}
              </span>
            </span>
            {careOn ? (
              <span className="relative flex gap-2">
                <DueBlock label="MOT" date={car.mot_due} />
                <DueBlock label="Tax" date={car.tax_due} />
              </span>
            ) : (
              <span className="relative text-sm font-medium text-white/80">Open your car →</span>
            )}
          </Link>
        </div>
      ))}
    </div>
  );
}

/** A big square widget-style tile for the tools people use most. */
function ToolTile({
  title,
  hint,
  icon,
  colour,
  link,
}: {
  title: string;
  hint: string;
  icon: LucideIcon;
  colour: string;
  link: LinkTarget;
}) {
  return (
    <Link
      {...link}
      aria-label={`${title}: ${hint}`}
      title={hint}
      className="flex min-h-24 flex-col items-center justify-center gap-2 rounded-2xl bg-card px-2 py-3 text-center shadow-sm transition-transform active:scale-[0.97]"
    >
      <AppIcon icon={icon} colour={colour} size="lg" />
      {/* Keep the full shortcut label readable on narrow screens. */}
      <span className="min-w-0 text-[13px] font-semibold leading-tight">{title}</span>
    </Link>
  );
}

type Row = {
  title: string;
  hint?: string;
  icon: LucideIcon;
  colour: string;
  link?: LinkTarget;
  soon?: boolean;
};

/** An iOS Settings-style inset grouped list. */
function Group({ title, rows }: { title: string; rows: Row[] }) {
  return (
    <section>
      <h2 className={`mb-2 ${HEADING}`}>{title}</h2>
      <ul className="overflow-hidden rounded-2xl bg-card shadow-sm">
        {rows.map((row, i) => {
          const body = (
            <>
              <AppIcon icon={row.icon} colour={row.colour} />
              <span
                className={`flex min-h-[52px] flex-1 items-center gap-2 py-2 pr-3 ${i > 0 ? "border-t border-border/70" : ""}`}
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-medium">{row.title}</span>
                  {row.hint && (
                    <span className="block text-xs text-muted-foreground">{row.hint}</span>
                  )}
                </span>
                {row.soon ? (
                  <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">
                    Soon
                  </span>
                ) : (
                  <ChevronRight className="size-4 text-muted-foreground/60" />
                )}
              </span>
            </>
          );
          return (
            <li key={row.title}>
              {row.link && !row.soon ? (
                <Link {...row.link} className="flex items-center gap-3 pl-3 active:bg-accent">
                  {body}
                </Link>
              ) : (
                <div className="flex items-center gap-3 pl-3 opacity-70">{body}</div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function EssentialsHome() {
  const social = useSocialFeatures();
  const { preferences, save } = useEssentialsPreferences();
  const ownsEv = useOwnsEv();
  const { data: listings } = useQuery({ queryKey: ["listings"], queryFn: fetchActiveListings });
  const interests = useListingInterests();
  const [viewedIds, setViewedIds] = useState<string[]>([]);
  useEffect(() => setViewedIds(readRecentlyViewed()), []);
  const latest = useMemo(() => {
    const all = listings ?? [];
    const viewed = all.filter((x) => viewedIds.includes(x.id));
    return rankListings(all, buildSignals({ ...interests, viewed })).slice(0, 8);
  }, [listings, interests, viewedIds]);
  const tools: Record<
    string,
    { hint: string; icon: LucideIcon; colour: string; link: LinkTarget }
  > = {
    diagnose: {
      hint: "Step-by-step diagnosis",
      icon: Stethoscope,
      colour: "bg-destructive",
      link: { to: "/diagnose" },
    },
    mechanic: {
      hint: "Garages, bodywork & EV",
      icon: Store,
      colour: "bg-chart-2",
      link: { to: "/businesses" },
    },
    fuel: {
      hint: "Today's petrol & diesel prices",
      icon: Fuel,
      colour: "bg-chart-1",
      link: { to: "/fuel-prices" },
    },
    chargers: {
      hint: "Rapid & fast chargers near you",
      icon: PlugZap,
      colour: "bg-chart-2",
      link: { to: "/ev-chargers" },
    },
    sell: {
      hint: "List a car or part",
      icon: BadgePoundSterling,
      colour: "bg-primary",
      link: { to: "/sell" },
    },
    ask: {
      hint: "Get advice from owners",
      icon: MessageCircleQuestion,
      colour: "bg-chart-1",
      link: { to: "/ask" },
    },
  };
  const sections: Record<string, React.ReactNode> = {
    community: <CommunityChargerCard compact />,
    cars: (
      <section className="space-y-2">
        <h2 className={HEADING}>My cars</h2>
        <MyCars />
      </section>
    ),
    tools: (
      <section className="space-y-2">
        <h2 className={HEADING}>Quick buttons</h2>
        <div className="grid grid-cols-3 gap-2.5">
          {preferences.tools
            .filter((id) => !preferences.hiddenTools.includes(id))
            .map((id) => {
              const tool = tools[id];
              return tool ? (
                <ToolTile key={id} title={HOME_TOOL_LABELS[id] ?? id} {...tool} />
              ) : null;
            })}
        </div>
      </section>
    ),
    buy: (
      <Group
        title="Buy"
        rows={[
          {
            title: "Cars for sale",
            icon: Car,
            colour: "bg-[#007aff]",
            link: { to: "/marketplace", search: { type: "car" } },
          },
          {
            title: "Parts & accessories",
            icon: Puzzle,
            colour: "bg-[#ff9500]",
            link: { to: "/marketplace", search: { type: "part" } },
          },
        ]}
      />
    ),
    "your-car": (
      <Group
        title="Your car"
        rows={[
          {
            title: "My garage",
            hint: "Your cars, MOT & tax dates",
            icon: Warehouse,
            colour: "bg-[#af52de]",
            link: { to: "/garage" },
          },
          {
            title: "Research a car",
            hint: "Specs and common faults",
            icon: BookOpen,
            colour: "bg-[#5856d6]",
            link: { to: "/cars" },
          },
          ...(ownsEv
            ? [
                {
                  title: "EV help",
                  hint: "Charger problems, EV faults, recovery",
                  icon: PlugZap,
                  colour: "bg-[#34c759]",
                  link: { to: "/ev-help" } as LinkTarget,
                },
              ]
            : []),
          ...(social
            ? [
                {
                  title: "Car meets",
                  hint: "Events near you",
                  icon: CalendarDays,
                  colour: "bg-[#30b0c7]",
                  link: { to: "/meets" } as LinkTarget,
                },
              ]
            : []),
        ]}
      />
    ),
    shops: <ShopsSection />,
    deals: <DealsStrip placement="essentials" />,
    listings:
      latest.length > 0 ? (
        <section className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-base font-bold">
              {interests.garage.length || interests.savedFilters.length
                ? "For sale for you"
                : "Latest for sale"}
            </h2>
            <Link to="/marketplace" className="text-sm font-medium text-[#007aff]">
              See all
            </Link>
          </div>
          <div className="no-scrollbar -mx-4 -my-6 flex gap-5 overflow-x-auto px-6 py-8">
            {latest.map((listing) => (
              <div
                key={listing.id}
                className="glow-card w-40 shrink-0 rounded-2xl"
                style={
                  listing.photos?.[0]
                    ? ({
                        "--glow-src": `url(${JSON.stringify(listing.photos[0])})`,
                      } as React.CSSProperties)
                    : undefined
                }
              >
                <Link
                  to="/marketplace/$listingId"
                  params={{ listingId: listing.id }}
                  className="block overflow-hidden rounded-2xl bg-card"
                >
                  <div className="relative aspect-[4/3] bg-muted">
                    <span className="absolute left-2 top-2 z-10 rounded-full bg-background/90 px-2 py-0.5 text-[11px] font-bold text-foreground shadow-sm">
                      {listing.open_to_swaps
                        ? listing.price == null
                          ? "For swap"
                          : "Sale or swap"
                        : "For sale"}
                    </span>
                    {listing.photos?.[0] && (
                      <img
                        src={listing.photos[0]}
                        alt={listing.title}
                        loading="lazy"
                        className="size-full object-cover"
                      />
                    )}
                  </div>
                  <div className="p-2.5">
                    <p className="text-sm font-bold">
                      {listing.open_to_swaps && listing.price == null
                        ? "Swap ideas"
                        : formatPrice(listing.price)}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">{listing.title}</p>
                  </div>
                </Link>
              </div>
            ))}
          </div>
        </section>
      ) : null,
  };
  return (
    <div className="space-y-7">
      <div className="flex items-center justify-between gap-3 px-1">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Essentials</h1>
        <PersonaliseEssentials preferences={preferences} onSave={save} />
      </div>
      <FoundingSpotsBanner />
      {(ownsEv
        ? ["community", ...preferences.sections.filter((id) => id !== "community")]
        : preferences.sections
      )
        .filter((id) => !preferences.hiddenSections.includes(id))
        .map((id) => (sections[id] ? <div key={id}>{sections[id]}</div> : null))}
    </div>
  );
}
