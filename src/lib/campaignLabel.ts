import {findTechResource,normaliseResourceMake} from "@/lib/techResources";
// The campaign name a ?via= share link is reported under in Admin → Marketing.
// Pure, so Admin → Promote can show exactly what a link will count as.
//   /marketplace?type=car&swaps=true → browse-swaps
//   /marketplace?type=car&sale=true  → browse-sale
//   /marketplace?breaking=true       → browse-breaking
//   /marketplace/<advert id>         → advert
//   anything else                     → its first path part ("/sell-free" → sell-free, "/" → home)

const clean = (v: string) => {
  const s = v.trim().toLowerCase();
  return /^[a-z0-9_.-]{1,40}$/.test(s) ? s : null;
};

/** "/sell-free" → "sell-free", "/" → "home", "/ev-chargers/community" → "ev-chargers". */
export function pathCampaign(pathname: string): string {
  const first = pathname.split("/").filter(Boolean)[0] ?? "home";
  return clean(first) ?? "home";
}

export function linkCampaign(pathname: string, search: URLSearchParams): string {
  const parts = pathname.split("/").filter(Boolean);
  if (parts[0] === "marketplace") {
    if (parts.length === 2) return "advert";
    if (parts.length === 1) {
      const yes = (k: string) => search.get(k) === "true";
      if (yes("swaps")) return "browse-swaps";
      if (yes("sale")) return "browse-sale";
      if (yes("breaking")) return "browse-breaking";
    }
  }
  if (parts[0] === "tech") {
    if (parts.length === 2 && findTechResource(parts[1])) return clean("tech-"+parts[1]) ?? "tech";
    if (parts.length === 1) {
      const make=normaliseResourceMake(search.get("make"));
      const slug=make?.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
      const prefix=search.get("tool")==="running-costs"?"tech-costs":search.get("tool")==="build-planner"?"tech-build":"tech";
      return slug?clean(prefix+"-"+slug)??prefix:prefix;
    }
  }
  // Challenge links: /c/stancesunday → ch-stancesunday
  if (parts[0] === "c" && parts.length === 2) return clean(`ch-${parts[1]}`.slice(0, 40)) ?? "c";
  return pathCampaign(pathname);
}

/** Query keys that only describe where a visit came from, never what to show. */
export const TRACKING_PARAMS = [
  "via",
  "cont",
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
  "ttclid",
  "fbclid",
  "gclid",
] as const;

/** A path with the tracking bits removed, keeping every real filter. */
export function withoutTracking(path: string): string {
  const q = path.indexOf("?");
  if (q < 0) return path;
  const hash = path.indexOf("#", q);
  const params = new URLSearchParams(path.slice(q + 1, hash < 0 ? undefined : hash));
  for (const key of TRACKING_PARAMS) params.delete(key);
  const rest = params.toString();
  return path.slice(0, q) + (rest ? `?${rest}` : "") + (hash < 0 ? "" : path.slice(hash));
}
