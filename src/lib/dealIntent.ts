// What a car advert is for, read from fields every listing already has, so
// buyers and swappers can tell at a glance. No extra database column:
//   For sale       open_to_swaps = false
//   Sale or swap   open_to_swaps, open_to_offers, with an asking price
//   Just looking   open_to_swaps, open_to_offers, no price (seeing what's out there)
//   Swap only      open_to_swaps, not open to cash offers (price = guide value or none)

export type DealIntent = "sale" | "sale_or_swap" | "swap" | "looking";

type IntentSource = {
  type?: string | null;
  open_to_swaps?: boolean | null;
  open_to_offers?: boolean | null;
  price?: number | string | null;
};

export function dealIntent(listing: IntentSource): DealIntent {
  if (listing.type && listing.type !== "car") return "sale";
  if (!listing.open_to_swaps) return "sale";
  if (listing.open_to_offers === false) return "swap";
  return listing.price == null ? "looking" : "sale_or_swap";
}

export const INTENT_INFO: Record<
  DealIntent,
  { label: string; hint: string; badge: string; dot: string }
> = {
  sale: {
    label: "For sale",
    hint: "Selling for cash",
    badge: "bg-emerald-600 text-white",
    dot: "bg-emerald-500",
  },
  sale_or_swap: {
    label: "Sale or swap",
    hint: "Cash or the right swap",
    badge: "bg-blue-600 text-white",
    dot: "bg-blue-500",
  },
  swap: {
    label: "Swap only",
    hint: "Looking for a swap, not cash",
    badge: "bg-violet-600 text-white",
    dot: "bg-violet-500",
  },
  looking: {
    label: "Just looking",
    hint: "Open to offers or swaps",
    badge: "bg-amber-400 text-amber-950",
    dot: "bg-amber-400",
  },
};

/** Intents a member can pick on the sell form, in display order. */
export const INTENT_CHOICES: DealIntent[] = ["sale", "sale_or_swap", "swap", "looking"];

const pounds = (value: number | string) => `£${Number(value).toLocaleString("en-GB")}`;

/** The big line on a card: a price, a guide value, or what they're open to. */
export function intentPriceLabel(intent: DealIntent, price: number | string | null | undefined) {
  if (intent === "looking") return "Offers or swaps";
  if (intent === "swap") return price == null ? "Up for swap" : `${pounds(price)} guide`;
  if (price == null) return "POA";
  return pounds(price);
}

/** "Wants an E46 or Golf R" — null when they're open to anything. */
export function wantsLine(swapWanted: string | null | undefined): string | null {
  const text = (swapWanted ?? "").trim();
  if (!text || /^open to ideas/i.test(text)) return null;
  return text;
}

/** Database fields for a chosen intent (cars only). For "sale", open_to_offers
 *  is left to the member's own "open to offers" choice (undefined). */
export function intentFields(intent: DealIntent): {
  open_to_swaps: boolean;
  open_to_offers: boolean | undefined;
  keepPrice: boolean;
} {
  switch (intent) {
    case "sale":
      return { open_to_swaps: false, open_to_offers: undefined, keepPrice: true };
    case "sale_or_swap":
      return { open_to_swaps: true, open_to_offers: true, keepPrice: true };
    case "swap":
      return { open_to_swaps: true, open_to_offers: false, keepPrice: true };
    case "looking":
      return { open_to_swaps: true, open_to_offers: true, keepPrice: false };
  }
}

/** The plain-English top of an advert page: a big line and a short line under it. */
export function intentHeadline(
  intent: DealIntent,
  price: number | string | null | undefined,
  swapWanted: string | null | undefined,
): { big: string; sub: string | null } {
  const wants = wantsLine(swapWanted);
  switch (intent) {
    case "sale":
      return { big: price == null ? "POA" : pounds(price), sub: null };
    case "sale_or_swap":
      return {
        big: price == null ? "POA" : pounds(price),
        sub: wants ? `Or swap for ${wants}` : "Or swap for the right car",
      };
    case "swap":
      return {
        big: "Up for swap",
        sub: [
          wants ? `Wants ${wants}` : "Open to any car",
          price == null ? null : `worth about ${pounds(price)}`,
        ]
          .filter(Boolean)
          .join(" · "),
      };
    case "looking":
      return {
        big: "Open to offers",
        sub: wants ? `Cash, or a swap for ${wants}` : "Cash or a swap",
      };
  }
}

/** "For sale" browsing: cars you can buy for cash (For sale, or Sale or swap). */
export function isSaleCapable(listing: IntentSource): boolean {
  if (listing.type !== "car") return false;
  const intent = dealIntent(listing);
  return intent === "sale" || intent === "sale_or_swap";
}
