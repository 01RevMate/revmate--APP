// Landing pages for TikTok posts and ads: revmate.co.uk/go/<campaign>.
// Each opens straight into a tool that works without an account, so people
// get something useful in one tap. Add ?utm_source=tiktok&utm_medium=paid
// to ad links (organic posts can use the bare link).

export type CampaignLink =
  | "/fuel-prices"
  | "/ev-chargers"
  | "/sell"
  | "/sell-free"
  | "/sell-breaking"
  | "/swap-free"
  | "/meets"
  | "/marketplace"
  | "/cars"
  | "/diagnose"
  | "/groups"
  | "/"
  | "/signup";

export type Campaign = {
  slug: string;
  emoji: string;
  headline: string;
  sub: string;
  points: string[];
  cta: string;
  to: CampaignLink;
  /** Extra query for `to`, e.g. { create: true } opens the new-group form. */
  search?: Record<string, string | boolean>;
  /** Needs an account: visitors sign up first, then land on `to`. */
  signUpFirst?: boolean;
};

/** The preview picture shown when a /go link is posted (made by scripts/og-cards.mjs). */
const CAMPAIGN_IMAGES: Record<string, string> = {
  fuel: "/og-fuel.png",
  ev: "/og-ev.png",
  sell: "/og-sell-free.png",
  swap: "/og-swap-free.png",
  parts: "/og-parts.png",
  breaking: "/og-breaking.png",
  showcase: "/og-showcase.png",
  groups: "/og-groups.png",
  meets: "/og-groups.png",
  buy: "/og-marketplace.png",
  faults: "/og-diagnose.png",
};

/** Share picture for a /go link: its own card, or the app card for /go/tiktok and others. */
export function campaignImage(slug: string): string {
  return CAMPAIGN_IMAGES[slug] ?? "/og-app.png";
}

/** The full in-app address of a campaign's button, e.g. "/groups?create=true". */
export function campaignHref(c: Pick<Campaign, "to" | "search">): string {
  const q = new URLSearchParams(
    Object.entries(c.search ?? {}).map(([k, v]) => [k, String(v)]),
  ).toString();
  return q ? `${c.to}?${q}` : c.to;
}

export const CAMPAIGNS: Campaign[] = [
  {
    slug: "fuel",
    emoji: "⛽",
    headline: "Cheapest fuel near you, right now",
    sub: "Live prices from UK forecourts, sorted by price. Free, no sign-up.",
    points: [
      "Petrol, diesel and premium",
      "Directions in Google Maps or Waze",
      "Search any town or postcode",
    ],
    cta: "Find cheap fuel",
    to: "/fuel-prices",
  },
  {
    slug: "ev",
    emoji: "⚡",
    headline: "Every EV charger near you, on one map",
    sub: "Connectors, speeds and directions. Ask other drivers if it's working.",
    points: ["Rapid and ultra-rapid filters", "List or map view", "Home charger guide"],
    cta: "Find a charger",
    to: "/ev-chargers",
  },
  {
    slug: "sell",
    emoji: "🚗",
    headline: "Sell your car free",
    sub: "List a car or parts in a couple of minutes. No fees, ever.",
    points: ["Free adverts", "Offers and messages in the app", "Seen by real UK car people"],
    cta: "Sell for free",
    // The paste-your-advert page works before joining; /sell needs an account.
    to: "/sell-free",
  },
  {
    slug: "swap",
    emoji: "🤝",
    headline: "Swap your car",
    sub: "Post your car, say what you'd swap for, and let offers come to you. Free.",
    points: ["Free swap adverts", "Offers and messages in the app", "Seen by real UK car people"],
    cta: "Start a swap listing",
    // Works before joining, then signs up and lands on the swap advert form.
    to: "/swap-free",
  },
  {
    slug: "parts",
    emoji: "🔩",
    headline: "Sell your car parts free",
    sub: "Wheels, seats, lights, spares from a breaker: list them in a couple of minutes. No fees.",
    points: ["Free part adverts", "Buyers message you in the app", "Seen by real UK car people"],
    cta: "Sell a part",
    // Opens the parts form (sign up first if needed).
    to: "/sell",
    search: { part: true },
    signUpFirst: true,
  },
  {
    slug: "breaking",
    emoji: "🔧",
    headline: "Breaking a car? One advert, every part",
    sub: "Paste your parts list with prices and tick parts off as they sell. Free, for private breakers and breaker yards.",
    points: [
      "Paste your list, it fills itself in",
      "Buyers ask about a part in one tap",
      "Track what's sold and what's left",
    ],
    cta: "List your breaker",
    // Opens the breaking form (sign up first if needed).
    to: "/sell-breaking",
    signUpFirst: true,
  },
  {
    slug: "showcase",
    emoji: "📸",
    headline: "Show off your car",
    sub: "Post your car with a few photos and get likes and comments from real UK car people. Free.",
    points: [
      "Photos and your build story",
      "Likes and comments from owners",
      "Add it to your garage too",
    ],
    cta: "Post your car",
    // Opens the post box on the home feed (sign up first if needed).
    to: "/",
    search: { view: "community", compose: true },
    signUpFirst: true,
  },
  {
    slug: "groups",
    emoji: "👥",
    headline: "Start a car group",
    sub: "Make a group for your car club, your make or your local meet crew. Free.",
    points: ["Public or private", "Your own rules and moderators", "Posts just for your members"],
    cta: "Start a group",
    // Opens the new-group form (sign up first if needed).
    to: "/groups",
    search: { create: true },
    signUpFirst: true,
  },
  {
    slug: "meets",
    emoji: "🏁",
    headline: "Car meets near you",
    sub: "Find meets and shows, see who's going and share your build.",
    points: ["Meets across the UK", "Reminders before they start", "Your garage, your builds"],
    cta: "See meets",
    to: "/meets",
  },
  {
    slug: "buy",
    emoji: "🔎",
    headline: "Cars and parts from real owners",
    sub: "Browse UK cars and parts for sale, with price-drop alerts.",
    points: ["Cars and parts", "Price-drop alerts", "Message sellers in the app"],
    cta: "Browse Buy & Sell",
    to: "/marketplace",
  },
  {
    slug: "faults",
    emoji: "🔧",
    headline: "What's wrong with my car?",
    sub: "Answer a few quick questions to find the likely cause, how urgent it is and a rough price.",
    points: [
      "Leaks, warning lights, noises, smoke",
      "How urgent and rough UK cost",
      "Ask owners who've fixed it",
    ],
    cta: "Diagnose my car",
    to: "/diagnose",
  },
];

/** The link-in-bio page (and anything unknown) shows every campaign as a menu. */
export function findCampaign(slug: string): Campaign | null {
  return CAMPAIGNS.find((c) => c.slug === slug) ?? null;
}
