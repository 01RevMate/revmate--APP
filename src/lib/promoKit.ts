// Admin "Promote" kit: share links and ready-written posts. Every link carries
// utm_source / utm_campaign so Admin → Marketing can count where visits and
// sign-ups came from. Plain text only — no tacky emojis.
import { PRIMARY_ORIGIN } from "@/lib/siteDomains";

export type PromoChannel = "facebook" | "whatsapp" | "instagram" | "tiktok" | "inperson" | "other";

export const PROMO_CHANNELS: { id: PromoChannel; label: string }[] = [
  { id: "facebook", label: "Facebook" },
  { id: "whatsapp", label: "WhatsApp" },
  { id: "instagram", label: "Instagram" },
  { id: "tiktok", label: "TikTok" },
  { id: "inperson", label: "In person" },
  { id: "other", label: "Other" },
];

export type PromoLink = {
  id: string;
  label: string;
  hint: string;
  path: string;
  /** The preview card Facebook and WhatsApp show for this link (public/og-*.png). */
  image: string;
};

export const PROMO_LINKS: PromoLink[] = [
  {
    id: "sell-free",
    label: "Sell your car free",
    hint: "Paste a Facebook advert, ready in seconds",
    path: "/sell-free",
    image: "/og-sell-free.png",
  },
  {
    id: "parts",
    label: "Sell car parts free",
    hint: "Wheels, seats, spares",
    path: "/go/parts",
    image: "/og-parts.png",
  },
  {
    id: "breaking",
    label: "Breaking a car",
    hint: "One advert, every part, sold tracker",
    path: "/go/breaking",
    image: "/og-breaking.png",
  },
  {
    id: "browse-breaking",
    label: "Cars being broken",
    hint: "Buy & Sell → Breaking",
    path: "/marketplace?type=car&breaking=true",
    image: "/og-breaking.png",
  },
  {
    id: "swap-free",
    label: "Swap your car",
    hint: "Post a car for swaps",
    path: "/swap-free",
    image: "/og-swap-free.png",
  },
  {
    id: "showcase",
    label: "Show off your car",
    hint: "Post your car with photos",
    path: "/go/showcase",
    image: "/og-showcase.png",
  },
  {
    id: "groups",
    label: "Start a car group",
    hint: "Club, make or meet crew",
    path: "/go/groups",
    image: "/og-groups.png",
  },
  {
    id: "marketplace",
    label: "Cars for sale",
    hint: "Buy & Sell",
    path: "/marketplace",
    image: "/og-marketplace.png",
  },
  {
    id: "swaps",
    label: "Cars up for swaps",
    hint: "The swap feed",
    path: "/swaps",
    image: "/og-swaps.png",
  },
  {
    id: "lendawatt",
    label: "Lendawatt",
    hint: "Borrow or share a home EV charger",
    path: "/ev-chargers/community",
    image: "/og-ev.png",
  },
  {
    id: "fuel",
    label: "Cheapest fuel near you",
    hint: "Fuel prices",
    path: "/fuel-prices",
    image: "/og-fuel.png",
  },
  {
    id: "diagnose",
    label: "Car fault help",
    hint: "Describe a problem, get likely causes",
    path: "/diagnose",
    image: "/og-diagnose.png",
  },
  {
    id: "tech",
    label: "Tech & free owner tools",
    hint: "Apps, code projects, support and compatibility",
    path: "/tech",
    image: "/og-tech.png",
  },
  {
    id: "tech-costs",
    label: "Free fuel & charging calculator",
    hint: "Compare two cars using your own prices",
    path: "/tech?tool=running-costs",
    image: "/og-tech.png",
  },
  {
    id: "tech-build",
    label: "Free car build planner",
    hint: "Original 2D concept and personal budget",
    path: "/tech?tool=build-planner",
    image: "/og-tech.png",
  },
  {
    id: "join",
    label: "Join RevMate",
    hint: "Sign-up page",
    path: "/signup",
    image: "/og-app.png",
  },
  { id: "home", label: "RevMate home", hint: "The app", path: "/", image: "/og-app.png" },
];

const VIA_CODES: Record<PromoChannel, string> = {
  facebook: "fb",
  whatsapp: "wa",
  instagram: "ig",
  tiktok: "tt",
  inperson: "qr",
  other: "x",
};

/** A short link tagged with where it's being shared: revmate.co.uk/sell-free?via=fb */
export function promoUrl(path: string, channel: PromoChannel): string {
  // Keeps any filters already in the path: /marketplace?type=car&swaps=true&via=tt
  const url = new URL(path, PRIMARY_ORIGIN);
  url.searchParams.set("via", VIA_CODES[channel]);
  return url.toString().replace(/\/\?/, "?");
}

/** A tidy link for posts people read (no tracking bits). */
export function cleanUrl(path: string): string {
  return new URL(path, PRIMARY_ORIGIN).toString().replace(/\/$/, "");
}

export type PromoPost = {
  id: string;
  group: string;
  title: string;
  /** {link} is replaced with the tracked link for the chosen channel. */
  text: string;
  linkId: string;
};

export const PROMO_POSTS: PromoPost[] = [
  {
    id: "sell-group",
    group: "Selling",
    title: "Group post: sell your car free",
    linkId: "sell-free",
    text: "Selling a car? You can put it on RevMate for free as well as here. Copy your advert in and it fills itself out in seconds, buyers message you in the app so your number stays private, and adverts show up on Google.\n\n{link}",
  },
  {
    id: "sell-reply",
    group: "Selling",
    title: "Reply to someone selling",
    linkId: "sell-free",
    text: "Nice car. If you want more eyes on it, you can post it free on RevMate too. Just copy this advert in and it's done: {link}",
  },
  {
    id: "sell-short",
    group: "Selling",
    title: "Short one-liner",
    linkId: "sell-free",
    text: "Sell your car free, no fees, found on Google: {link}",
  },
  {
    id: "parts-group",
    group: "Selling",
    title: "Group post: sell your parts free",
    linkId: "parts",
    text: "Got car parts lying about? Wheels, seats, lights, spares from a breaker? Stick them on RevMate for free. Buyers message you in the app so your number stays private, and adverts show up on Google.\n\n{link}",
  },
  {
    id: "parts-reply",
    group: "Selling",
    title: "Reply to someone selling parts",
    linkId: "parts",
    text: "You can put these on RevMate for free too, more people will see them: {link}",
  },
  {
    id: "breaking-group",
    group: "Selling",
    title: "Group post: breaking a car",
    linkId: "breaking",
    text: "Breaking a car? Put it on RevMate free. One advert for the car, paste your parts list with prices and it fills itself in. Buyers tap the part they want to message you, and you tick parts off as they sell. Works for breaker yards too.\n\n{link}",
  },
  {
    id: "breaking-reply",
    group: "Selling",
    title: "Reply to someone breaking a car",
    linkId: "breaking",
    text: "Stick this on RevMate too, free. Paste your list and it makes a parts advert you can tick off as things sell: {link}",
  },
  {
    id: "breaking-buyers",
    group: "Selling",
    title: "Group post: looking for parts?",
    linkId: "browse-breaking",
    text: "Looking for parts? RevMate has a Breaking section: cars being broken, every part with a price, and you can see what's already gone. Free to browse.\n\n{link}",
  },
  {
    id: "swap-group",
    group: "Swaps",
    title: "Group post: swap your car",
    linkId: "swap-free",
    text: "Anyone fancy a swap instead of selling? RevMate has a proper car swap feed. Post your car, say what you'd swap for, and people send you swap offers you can accept, decline or chat about. You can mark it Swap only, Sale or swap, or Just looking. Free.\n\n{link}",
  },
  {
    id: "swap-reply",
    group: "Swaps",
    title: "Reply to a 'swap or sell' post",
    linkId: "swap-free",
    text: "If you're open to swaps, stick it on RevMate's swap feed too. You say what you're after and offers come to you: {link}",
  },
  {
    id: "swap-browse",
    group: "Swaps",
    title: "Show the swap feed",
    linkId: "swaps",
    text: "Cars up for swaps right now, see if anything takes your fancy: {link}",
  },
  {
    id: "ev-lendawatt",
    group: "EV",
    title: "Lendawatt for EV groups",
    linkId: "lendawatt",
    text: "EV drivers without a home charger: Lendawatt on RevMate lets you borrow a home charger from someone nearby, and owners can share theirs. Free to look.\n\n{link}",
  },
  {
    id: "fuel",
    group: "Everyday",
    title: "Cheapest fuel",
    linkId: "fuel",
    text: "Handy one: RevMate shows the cheapest petrol and diesel near you, free and no sign-up needed to look. {link}",
  },
  {
    id: "faults",
    group: "Everyday",
    title: "Fault help",
    linkId: "diagnose",
    text: "If your car's playing up, describe the problem on RevMate and it gives you the likely causes and what to check first: {link}",
  },
  {
    id: "tech-free-tools",
    group: "Tech & owner tools",
    title: "Free running-cost comparison",
    linkId: "tech-costs",
    text: "What does your car actually cost in fuel or charging? RevMate has a free calculator. Enter your own prices and efficiency, compare two cars and see the cost per journey, month and year, or split the journey cost between friends. No sign-up needed.\n\n{link}",
  },
  {
    id: "showcase-post",
    group: "Community",
    title: "Show off your car",
    linkId: "showcase",
    text: "Proud of your car? Stick it on RevMate with a few photos and tell people about your build. Real UK car people like and comment, and it's free.\n\n{link}",
  },
  {
    id: "groups-post",
    group: "Community",
    title: "Start a group for your club",
    linkId: "groups",
    text: "Run a car club, owners group or meet crew? You can start your own group on RevMate for free: public or private, your own rules, and posts just for your members.\n\n{link}",
  },
  {
    id: "intro",
    group: "About RevMate",
    title: "What is RevMate?",
    linkId: "home",
    text: "I've been building RevMate, a free UK car app: show off your garage, sell or swap cars free, cheapest fuel, EV charger sharing, fault help and car meets, all in one place. Would love you to try it and tell me what you think.\n\n{link}",
  },
  {
    id: "meet",
    group: "About RevMate",
    title: "Car meet / in person",
    linkId: "join",
    text: "We're on RevMate. Add your car to your garage and join us there: {link}",
  },
];

export function fillPost(post: PromoPost, channel: PromoChannel): string {
  const link =
    PROMO_LINKS.find((l) => l.id === post.linkId) ?? PROMO_LINKS[PROMO_LINKS.length - 1]!;
  // Instagram never makes links in posts or comments tappable, so point people
  // at the bio link instead of pasting a dead URL.
  if (channel === "instagram") return post.text.replace("{link}", "link in my bio 👆");
  return post.text.replace("{link}", promoUrl(link.path, channel));
}

// ---- Ad links: what the ad is about × where it's posted ----

export type AdPlatform = "tiktok" | "instagram";
export type AdDestinationId =
  | "browse-swaps"
  | "browse-sale"
  | "browse-breaking"
  | "one-car"
  | "sell-free"
  | "swap-free"
  | "breaking"
  | "bio"
  | "tech"
  | "tech-costs"
  | "tech-build";

export type AdDestination = {
  id: AdDestinationId;
  label: string;
  hint: string;
  group: "Browse" | "Create a listing" | "Free owner tools" | "General";
  /** Where it opens (one-car picks a live advert instead). */
  path: string | null;
};

export const AD_DESTINATIONS: AdDestination[] = [
  {
    id: "browse-swaps",
    label: "Browse swaps",
    hint: "Marketplace with Swaps already selected",
    group: "Browse",
    path: "/marketplace?type=car&swaps=true",
  },
  {
    id: "browse-sale",
    label: "Browse cars for sale",
    hint: "For sale and Sale or swap cars (no swap-only, no parts)",
    group: "Browse",
    path: "/marketplace?type=car&sale=true",
  },
  {
    id: "browse-breaking",
    label: "Browse breakers",
    hint: "Cars being broken, with their parts",
    group: "Browse",
    path: "/marketplace?type=car&breaking=true",
  },
  {
    id: "one-car",
    label: "One specific car",
    hint: "Straight to that advert",
    group: "Browse",
    path: null,
  },
  {
    id: "sell-free",
    label: "List a car for sale",
    hint: "The /sell-free page",
    group: "Create a listing",
    path: "/sell-free",
  },
  {
    id: "swap-free",
    label: "List a car for swaps",
    hint: "The /swap-free page",
    group: "Create a listing",
    path: "/swap-free",
  },
  {
    id: "breaking",
    label: "List a breaker",
    hint: "The /go/breaking page",
    group: "Create a listing",
    path: "/go/breaking",
  },
  {
    id: "tech",
    label: "Car tech & resources",
    hint: "Apps, developer projects and owner tools",
    group: "Free owner tools",
    path: "/tech",
  },
  {
    id: "tech-costs",
    label: "Free cost calculator",
    hint: "Fuel and charging energy costs",
    group: "Free owner tools",
    path: "/tech?tool=running-costs",
  },
  {
    id: "tech-build",
    label: "Free build planner",
    hint: "Visual concepts and budget estimates",
    group: "Free owner tools",
    path: "/tech?tool=build-planner",
  },
  {
    id: "bio",
    label: "General bio link",
    hint: "Everything (TikTok: /go/tiktok)",
    group: "General",
    path: "/",
  },
];

/** The link to put in the ad. TikTok's bio keeps its own /go/tiktok page. */
export function adLink(destination: AdDestination, platform: AdPlatform): string | null {
  if (!destination.path) return null;
  if (destination.id === "bio" && platform === "tiktok") return `${PRIMARY_ORIGIN}/go/tiktok`;
  return promoUrl(destination.path, platform);
}
