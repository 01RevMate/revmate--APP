import { looseDb } from "@/lib/looseDb";
import { TEST_SOURCES } from "@/lib/attribution";

// Admin → Analytics data (admin_analytics in 0106_admin_analytics.sql) and
// the plain-English reading of it. Counts only: no names or message text.

export type Pair = [number, number]; // [this period, the period before]

export type SourceRow = {
  source: string;
  visitors: number;
  guests: number;
  pages: number;
  one_page: number;
  secs: number;
  signups: number;
  cars: number;
  adverts: number;
  posts: number;
  messagers: number;
  active_7d: number;
};

export type Analytics = {
  days: number;
  today: string;
  live: {
    total: number;
    members: number;
    areas: { area: string; n: number }[];
    sources: { source: string; n: number }[];
  };
  totals: {
    members: number;
    active_today: number;
    active_7d: number;
    active_30d: number;
    never_back: number;
  };
  kpis: Record<
    | "visitors"
    | "guest_visitors"
    | "page_views"
    | "signups"
    | "active_members"
    | "posts"
    | "comments"
    | "likes"
    | "messages"
    | "adverts"
    | "garage_cars"
    | "swap_offers"
    | "price_offers"
    | "advert_views"
    | "shares",
    Pair
  >;
  daily: {
    day: string;
    visitors: number;
    views: number;
    signups: number;
    active: number;
    posts: number;
    messages: number;
    adverts: number;
  }[];
  hours: { hour: number; views: number }[];
  weekdays: { dow: number; visitors: number }[];
  areas: { area: string; views: number; guest_views: number | null }[];
  landings: { landing: string; visitors: number; one_page: number }[];
  sources: SourceRow[];
  funnel: {
    visitors: number;
    signups: number;
    cars: number;
    adverts: number;
    posts: number;
    messagers: number;
    came_back: number;
  };
  campaigns: { campaign: string; source: string; visits: number }[];
  top_adverts: { id: string; title: string; status: string; views: number }[];
  top_posts: {
    id: string;
    body: string;
    category: string | null;
    likes: number;
    comments: number;
  }[];
  post_types: { category: string; posts: number; avg_engagement: number }[];
  feedback: number;
};

const num = (v: unknown) => (typeof v === "number" ? v : Number(v ?? 0) || 0);

/** Postgres bigints can arrive as strings; make every count a number. */
function numbers<T>(v: T): T {
  if (Array.isArray(v)) return v.map(numbers) as T;
  if (v && typeof v === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, x] of Object.entries(v)) {
      out[k] =
        typeof x === "string" && /^-?\d+(\.\d+)?$/.test(x) && !/day|today|id|title|body/.test(k)
          ? Number(x)
          : numbers(x);
    }
    return out as T;
  }
  return v;
}

export async function fetchAnalytics(days: number): Promise<Analytics> {
  const { data, error } = await looseDb.rpc("admin_analytics", { p_days: days });
  if (error) throw new Error(error.message);
  return numbers(data as Analytics);
}

// ---- Labels ----

const SOURCE_NAMES: Record<string, string> = {
  tiktok: "TikTok",
  facebook: "Facebook",
  instagram: "Instagram",
  whatsapp: "WhatsApp",
  google: "Google",
  bing: "Bing",
  snapchat: "Snapchat",
  x: "X",
  other: "Other links",
  direct: "Direct / unknown",
  invite: "Invited by a friend",
  inperson: "QR code / in person",
  "member-share": "Shared by a member",
  lovable: "You testing (Lovable)",
};

export function sourceName(source: string): string {
  return SOURCE_NAMES[source] ?? source.charAt(0).toUpperCase() + source.slice(1);
}

const AREA_NAMES: Record<string, string> = {
  home: "Home feed",
  marketplace: "Buy & Sell",
  listing: "An advert",
  swaps: "Car swaps",
  sell: "Sell / swap form",
  garage: "Garage",
  messages: "Messages",
  profile: "Profiles",
  post: "A post",
  groups: "Groups",
  "fix-a-problem": "Fix a problem",
  ev: "EV & charging",
  tech: "Tech & resources",
  landing: "Campaign page",
  challenge: "Challenge page",
  invite: "Invite link",
  "sign-in": "Sign up / log in",
  shops: "Shops & businesses",
  meets: "Meets",
  games: "Battles & games",
  fuel: "Fuel prices",
  search: "Search",
  settings: "Settings",
  legal: "Legal pages",
  other: "Other pages",
};

export function areaName(area: string): string {
  return AREA_NAMES[area] ?? area;
}

export const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function hourName(h: number): string {
  const ampm = h < 12 ? "am" : "pm";
  const n = h % 12 === 0 ? 12 : h % 12;
  return `${n}${ampm}`;
}

// ---- Maths ----

/** Percent of a in b, rounded; null when b is 0. */
export function pct(a: number, b: number): number | null {
  return b > 0 ? Math.round((a / b) * 100) : null;
}

/** Change from the previous period, e.g. +25 or -10 (null when there was none). */
export function change([now, before]: Pair): number | null {
  if (before === 0) return now === 0 ? 0 : null;
  return Math.round(((now - before) / before) * 100);
}

/** "yesterday" or "the 7 days before". */
export function beforeWords(days: number): string {
  return days === 1 ? "yesterday" : `the ${days} days before`;
}

export function duration(secs: number): string {
  if (secs < 60) return `${Math.round(secs)}s`;
  const m = Math.floor(secs / 60);
  const s = Math.round(secs % 60);
  return m < 60 ? `${m}m ${s}s` : `${Math.floor(m / 60)}h ${m % 60}m`;
}

/** Per-source numbers people can compare directly. */
export function sourceStats(r: SourceRow) {
  return {
    pagesPerVisit: r.visitors ? Math.round((r.pages / r.visitors) * 10) / 10 : 0,
    leftAtOnce: pct(r.one_page, r.visitors),
    avgTime: r.visitors ? r.secs / r.visitors : 0,
    joinRate: pct(r.signups, r.guests || r.visitors),
    carRate: pct(r.cars, r.signups),
    backRate: pct(r.active_7d, r.signups),
  };
}

// ---- What's working ----

export type Insight = { tone: "good" | "bad" | "tip"; text: string };

const MIN = 10; // visitors before a source counts as a fair test

/** First day of the period shown. */
export function periodStart(a: Analytics): string {
  return a.daily[0]?.day ?? a.today;
}

/**
 * Visit counting (0106) only started recently: until it covers the whole
 * period (and the one before, for comparisons), rates per source, best times
 * and drop-off pages aren't fair to judge.
 */
export function visitsArePartial(a: Analytics, visitsSince: string | null | undefined): boolean {
  if (!visitsSince) return true;
  const before = new Date(`${periodStart(a)}T12:00:00Z`);
  before.setUTCDate(before.getUTCDate() - a.days);
  return visitsSince > before.toISOString().slice(0, 10);
}

export type StepTotals = {
  view: number;
  tap: number;
  asked_to_join: number;
  back_after_join: number;
  sent: number;
};

export function insights(
  a: Analytics,
  opts: { visitsSince?: string | null; steps?: StepTotals | null } = {},
): Insight[] {
  const out: Insight[] = [];
  const partial = visitsArePartial(a, opts.visitsSince);
  const v = change(a.kpis.visitors);
  const s = change(a.kpis.signups);

  // The goal: a useful offer, not just more listings.
  const offers = a.kpis.swap_offers[0] + a.kpis.price_offers[0];
  if (a.kpis.adverts[0] > 0 && offers === 0) {
    out.push({
      tone: "bad",
      text: `No swap or price offers were sent in this period, although ${a.kpis.adverts[0]} new advert${a.kpis.adverts[0] === 1 ? "" : "s"} went up. One offer an owner would consider matters more than more listings.`,
    });
  } else if (offers > 0) {
    out.push({
      tone: "good",
      text: `${offers} offer${offers === 1 ? "" : "s"} sent (${a.kpis.swap_offers[0]} swap, ${a.kpis.price_offers[0]} price).`,
    });
  }
  const st = opts.steps;
  if (st) {
    const tapRate = pct(st.tap, st.view);
    if (st.view >= 20 && tapRate !== null && tapRate < 5) {
      out.push({
        tone: "bad",
        text: `People open adverts (${st.view}) but only ${tapRate}% tap to swap, offer or message. Look at the cars, prices and what the adverts ask for.`,
      });
    }
    const backRate = pct(st.back_after_join, st.asked_to_join);
    if (st.asked_to_join >= 5 && backRate !== null && backRate < 40) {
      out.push({
        tone: "bad",
        text: `${st.asked_to_join} guests tapped to enquire and were asked to join, but only ${backRate}% came back to the advert. Check the sign-up step.`,
      });
    }
    const sentRate = pct(st.sent, st.back_after_join);
    if (st.back_after_join >= 3 && sentRate !== null && sentRate < 50) {
      out.push({
        tone: "bad",
        text: `New members come back to the advert but only ${sentRate}% send their offer or message. The form may be asking too much.`,
      });
    }
  }

  if (partial) {
    out.push({
      tone: "tip",
      text: opts.visitsSince
        ? `Visit counts only started on ${new Date(`${opts.visitsSince}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}, so join rates, best times and drop-off pages need more days before they can be trusted.`
        : "Visit counts haven't started yet, so join rates, best times and drop-off pages can't be worked out.",
    });
  }

  if (!partial && v !== null && a.kpis.visitors[1] >= MIN && Math.abs(v) >= 10) {
    out.push({
      tone: v > 0 ? "good" : "bad",
      text: `Visitors are ${v > 0 ? "up" : "down"} ${Math.abs(v)}% on ${beforeWords(a.days)}.`,
    });
  }
  if (s !== null && a.kpis.signups[1] >= 3 && Math.abs(s) >= 10) {
    out.push({
      tone: s > 0 ? "good" : "bad",
      text: `Sign-ups are ${s > 0 ? "up" : "down"} ${Math.abs(s)}% on ${beforeWords(a.days)}.`,
    });
  }

  const fair = partial ? [] : a.sources.filter((r) => r.visitors >= MIN && r.source !== "direct");
  const ranked = fair
    .map((r) => ({ r, rate: (r.signups / Math.max(1, r.guests || r.visitors)) * 100 }))
    .sort((x, y) => y.rate - x.rate);
  const best = ranked[0];
  const worst = ranked.length > 1 ? ranked[ranked.length - 1] : undefined;
  if (best && best.r.signups > 0) {
    out.push({
      tone: "good",
      text: `${sourceName(best.r.source)} turns the most visitors into members (${Math.round(best.rate)}%, ${best.r.signups} joined). Do more of what you post there.`,
    });
  }
  if (worst && best && worst.r.source !== best.r.source && worst.rate < best.rate / 2) {
    out.push({
      tone: "bad",
      text: `${sourceName(worst.r.source)} sends ${worst.r.visitors} visitors but only ${Math.round(worst.rate)}% join. Try a clearer link or post there.`,
    });
  }
  for (const r of fair) {
    const left = pct(r.one_page, r.visitors) ?? 0;
    if (left >= 65) {
      out.push({
        tone: "bad",
        text: `${left}% of ${sourceName(r.source)} visitors leave after one page. Check the page that link opens on.`,
      });
    }
  }
  const badLanding = (partial ? [] : a.landings)
    .filter((l) => l.visitors >= MIN)
    .map((l) => ({ l, left: pct(l.one_page, l.visitors) ?? 0 }))
    .sort((x, y) => y.left - x.left)[0];
  if (badLanding && badLanding.left >= 60) {
    out.push({
      tone: "tip",
      text: `Visitors whose first page is "${areaName(badLanding.l.landing)}" leave straight away most often (${badLanding.left}%). Make that page's next step more obvious.`,
    });
  }

  const f = a.funnel;
  if (f.signups >= 5) {
    const car = pct(f.cars, f.signups) ?? 0;
    const msg = pct(f.messagers, f.signups) ?? 0;
    const back = pct(f.came_back, f.signups) ?? 0;
    if (car < 50) {
      out.push({
        tone: "bad",
        text: `Only ${car}% of new members added a car to their garage. Ask for it straight after sign-up.`,
      });
    } else {
      out.push({ tone: "good", text: `${car}% of new members added a car. Good.` });
    }
    if (msg < 20) {
      out.push({
        tone: "tip",
        text: `Only ${msg}% of new members have sent a message. Nudges to ask a seller or reply to a post could help.`,
      });
    }
    out.push({
      tone: back >= 40 ? "good" : "bad",
      text: `${back}% of new members came back in the last 7 days.`,
    });
  }
  if (a.totals.members >= 20) {
    const quiet = pct(a.totals.never_back, a.totals.members) ?? 0;
    if (quiet >= 40) {
      out.push({
        tone: "bad",
        text: `${quiet}% of members never came back after their first day. A welcome message from RevMate Team could help.`,
      });
    }
  }

  const peak = [...a.hours].sort((x, y) => y.views - x.views)[0];
  if (!partial && peak && peak.views >= 20) {
    out.push({
      tone: "tip",
      text: `Busiest time is ${hourName(peak.hour)}–${hourName((peak.hour + 1) % 24)}. Post on TikTok and Facebook just before then.`,
    });
  }
  const day = [...a.weekdays].sort((x, y) => y.visitors - x.visitors)[0];
  if (!partial && day && day.visitors >= 20) {
    out.push({ tone: "tip", text: `Busiest day is ${WEEKDAYS[day.dow - 1]}.` });
  }
  const topType = [...a.post_types]
    .filter((t) => t.posts >= 3)
    .sort((x, y) => y.avg_engagement - x.avg_engagement)[0];
  if (topType) {
    out.push({
      tone: "tip",
      text: `"${topType.category}" posts get the most likes and comments (${topType.avg_engagement} each on average).`,
    });
  }
  if (!out.length) {
    out.push({
      tone: "tip",
      text: "Not enough visits yet to say what's working. Check back after a few days of posts.",
    });
  }
  return out;
}

// ---- For pasting into an AI ----

/** A plain-text summary of the numbers (no names), to paste into any AI. */
export function aiSummary(
  a: Analytics,
  extra: {
    steps?: {
      steps_since: string | null;
      rows: { step: string; source: string; action: string; n: number }[];
    } | null;
    partial?: boolean;
    visitsSince?: string | null;
  } = {},
): string {
  const k = a.kpis;
  const line = (label: string, p: Pair) => {
    const c = change(p);
    return `- ${label}: ${p[0]} (before: ${p[1]}${c === null ? "" : `, ${c >= 0 ? "+" : ""}${c}%`})`;
  };
  const stepLines: string[] = [];
  if (extra.steps) {
    const by = new Map<string, number>();
    for (const r of extra.steps.rows) {
      const k = `${sourceName(r.source)}|${r.step}|${r.action}`;
      by.set(k, (by.get(k) ?? 0) + r.n);
    }
    stepLines.push(
      "",
      `Advert to offer steps since ${extra.steps.steps_since ?? "(not started)"} (source, step, action, count). Steps: view = opened an advert, tap = tapped swap/offer/message, asked_to_join = guest asked to sign up, back_after_join = came back to the advert after joining, sent = sent it:`,
      ...[...by.entries()].map(([k, n]) => `- ${k.replaceAll("|", ", ")}, ${n}`),
    );
  }
  const lines = [
    `RevMate (UK car community app with buy, sell and swap) — analytics for the last ${a.days} days, up to ${a.today}.`,
    "All figures are counts. Please tell me what's working, what isn't, and the 5 most useful things to change, especially for TikTok vs Facebook vs Instagram.",
    extra.partial
      ? `IMPORTANT: page visit counting only started on ${extra.visitsSince ?? "(not yet)"}, but sign-ups, posts and messages cover the whole period. Don't divide sign-ups by visitors or judge best times or drop-off pages from this yet.`
      : "Visit counts cover the whole period.",
    "Campaign rows are counted separately and can overlap; don't add them together.",
    "",
    "Overview:",
    `- Members: ${a.totals.members}; active today ${a.totals.active_today}, last 7 days ${a.totals.active_7d}, last 30 days ${a.totals.active_30d}; never came back after day one: ${a.totals.never_back}`,
    line("Visitors (browser tabs)", k.visitors),
    line("Visitors not signed in", k.guest_visitors),
    line("Page views", k.page_views),
    line("Sign-ups", k.signups),
    line("Member app opens (daily active, summed)", k.active_members),
    line("Posts", k.posts),
    line("Comments", k.comments),
    line("Likes", k.likes),
    line("Messages", k.messages),
    line("New adverts", k.adverts),
    line("Cars added to garages", k.garage_cars),
    line("Swap offers", k.swap_offers),
    line("Price offers", k.price_offers),
    line("Advert views", k.advert_views),
    line("Shares", k.shares),
    "",
    "Where visitors came from (visitors, pages per visit, % left after one page, avg time, joined, join %, added car, came back in 7 days):",
    ...a.sources.map((r) => {
      const st = sourceStats(r);
      return `- ${sourceName(r.source)}: ${r.visitors}, ${st.pagesPerVisit}, ${st.leftAtOnce ?? "-"}%, ${duration(st.avgTime)}, ${r.signups}, ${st.joinRate ?? "-"}%, ${r.cars}, ${r.active_7d}`;
    }),
    "",
    `New member journey: ${a.funnel.visitors} guest visitors → ${a.funnel.signups} signed up → ${a.funnel.cars} added a car → ${a.funnel.adverts} posted an advert → ${a.funnel.posts} posted → ${a.funnel.messagers} sent a message → ${a.funnel.came_back} came back this week`,
    "",
    "First page people landed on (visitors, % left after one page):",
    ...a.landings
      .slice(0, 10)
      .map(
        (l) => `- ${areaName(l.landing)}: ${l.visitors}, ${pct(l.one_page, l.visitors) ?? "-"}%`,
      ),
    "",
    "Most viewed parts of the app (page views):",
    ...a.areas.slice(0, 12).map((r) => `- ${areaName(r.area)}: ${r.views}`),
    "",
    "Campaign links (campaign, source, visits):",
    ...a.campaigns.map((c) => `- ${c.campaign}, ${sourceName(c.source)}, ${c.visits}`),
    "",
    "Post types (posts, average likes + comments):",
    ...a.post_types.map((t) => `- ${t.category}: ${t.posts}, ${t.avg_engagement}`),
    "",
    `Page views by UK hour: ${a.hours.map((h) => `${hourName(h.hour)} ${h.views}`).join(", ")}`,
    `Visitors by weekday: ${a.weekdays.map((w) => `${WEEKDAYS[w.dow - 1]} ${w.visitors}`).join(", ")}`,
    "",
    ...stepLines,
    "",
    "Daily (date: visitors, sign-ups, active members, posts, messages, adverts):",
    ...a.daily.map(
      (d) =>
        `- ${d.day}: ${d.visitors}, ${d.signups}, ${d.active}, ${d.posts}, ${d.messages}, ${d.adverts}`,
    ),
  ];
  return lines.join("\n");
}

export { num };

// ---- Simple view ----

/** Sources that are real people, not you testing from the Lovable editor. */
export function realSources(a: Analytics): SourceRow[] {
  return a.sources.filter((s) => !TEST_SOURCES.has(s.source));
}

/** Visits from you testing in Lovable, hidden from the charts. */
export function testVisits(a: Analytics): number {
  return a.sources.filter((s) => TEST_SOURCES.has(s.source)).reduce((n, s) => n + s.visitors, 0);
}

export type PlainLine = {
  kind: "people" | "join" | "source" | "page" | "deal" | "quiet";
  text: string;
};

const n0 = (n: number) => n.toLocaleString("en-GB");
const plural = (n: number, one: string, many: string) => `${n0(n)} ${n === 1 ? one : many}`;

function trendWords(pair: Pair, days: number): string {
  const c = change(pair);
  if (c === null) return "";
  const when = beforeWords(days);
  if (c === 0) return `, the same as ${when}`;
  return c > 0 ? `, up ${c}% on ${when}` : `, down ${Math.abs(c)}% on ${when}`;
}

/** The numbers as a few plain sentences, most important first. */
export function plainSummary(a: Analytics, periodName: string): PlainLine[] {
  const k = a.kpis;
  const out: PlainLine[] = [];
  const people = k.visitors[0];
  if (!people && !k.signups[0]) {
    return [{ kind: "quiet", text: `No visits counted ${periodName} yet.` }];
  }
  out.push({
    kind: "people",
    text: `${plural(people, "person", "people")} visited RevMate ${periodName}${trendWords(k.visitors, a.days)}.`,
  });
  out.push({
    kind: "join",
    text: k.signups[0]
      ? `${plural(k.signups[0], "person", "people")} joined${trendWords(k.signups, a.days)}.`
      : "Nobody joined yet in this period.",
  });
  const top = [...realSources(a)].sort((x, y) => y.visitors - x.visitors)[0];
  if (top && top.visitors > 0) {
    const share = pct(
      top.visitors,
      realSources(a).reduce((s, r) => s + r.visitors, 0),
    );
    out.push({
      kind: "source",
      text: `Most people came from ${sourceName(top.source)} (${plural(top.visitors, "person", "people")}${share !== null ? `, ${share}%` : ""}).`,
    });
  }
  const area = [...a.areas].sort((x, y) => y.views - x.views)[0];
  if (area)
    out.push({ kind: "page", text: `The most used part of the app was ${areaName(area.area)}.` });
  const deals = k.swap_offers[0] + k.price_offers[0];
  out.push({
    kind: "deal",
    text: `${plural(k.messages[0], "message was", "messages were")} sent, ${plural(k.adverts[0], "new advert", "new adverts")} went up and ${plural(deals, "swap or price offer was", "swap or price offers were")} made.`,
  });
  return out;
}

/** Plain meanings for the words on the Analytics page. */
export const GLOSSARY: { word: string; means: string }[] = [
  { word: "Visitor", means: "One person on one phone or browser tab. Nobody is named." },
  { word: "Page view", means: "Each screen someone opens. One visitor can open lots." },
  { word: "Sign-up / joined", means: "Someone made a RevMate account." },
  { word: "Member visits", means: "Members opening the app, added up per day." },
  { word: "Left at once", means: "Opened one page and left without tapping anything else." },
  { word: "Source", means: "Where someone came from: TikTok, Facebook, a shared link and so on." },
  {
    word: "Direct / unknown",
    means: "Typed the address, used a saved app or bookmark, or the app they came from didn't say.",
  },
  {
    word: "You testing (Lovable)",
    means:
      "You opening RevMate from the Lovable editor. It's not a real visitor, so it's no longer counted.",
  },
  { word: "Campaign link", means: "Your /go or ad links, so you can see which post or ad worked." },
  { word: "Live now", means: "People with RevMate open in the last 5 minutes." },
  {
    word: "Time to join",
    means:
      "From someone's first page to making their account, in the same visit. Half took less than the number shown.",
  },
  {
    word: "Time on screen",
    means:
      "Only while the page is open on screen. A phone left in a pocket or another app doesn't count.",
  },
];

// ---- Timing (0108) ----

export type Timing = {
  days: number;
  joins: number;
  median_secs: number | null;
  median_pages: number | null;
  buckets: { under_1m: number; m1_5: number; m5_15: number; m15_60: number; over_1h: number };
  by_source: { source: string; joins: number; median_secs: number | null }[];
  by_landing: { landing: string; joins: number }[];
  visits: number;
  visit_median_secs: number | null;
  visit_median_pages: number | null;
  areas: { area: string; secs: number; views: number }[];
  time_since: string | null;
  joins_since: string | null;
};

export async function fetchTiming(days: number): Promise<Timing> {
  const { data, error } = await looseDb.rpc("admin_analytics_timing", { p_days: days });
  if (error) throw new Error(error.message);
  const t = numbers(data as Timing);
  return {
    ...t,
    by_source: t.by_source.filter((r) => !TEST_SOURCES.has(r.source)),
  };
}

/** Short, friendly time: "45 sec", "4 min", "1 hr 10 min". */
export function friendlyTime(secs: number | null | undefined): string {
  if (secs === null || secs === undefined || !Number.isFinite(secs)) return "–";
  const s = Math.max(0, Math.round(secs));
  if (s < 60) return `${s} sec`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min`;
  return `${Math.floor(m / 60)} hr${m % 60 ? ` ${m % 60} min` : ""}`;
}

/** Average time on screen each time a part of the app is opened. */
export function areaTimes(t: Timing) {
  return t.areas
    .filter((x) => x.secs > 0)
    .map((x) => ({ ...x, name: areaName(x.area), perView: x.views ? x.secs / x.views : null }))
    .sort((x, y) => y.secs - x.secs);
}

export const JOIN_BUCKETS: { key: keyof Timing["buckets"]; label: string }[] = [
  { key: "under_1m", label: "Under 1 min" },
  { key: "m1_5", label: "1–5 min" },
  { key: "m5_15", label: "5–15 min" },
  { key: "m15_60", label: "15–60 min" },
  { key: "over_1h", label: "Over 1 hr" },
];
