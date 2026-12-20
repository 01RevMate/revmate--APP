import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { checkAiCars, stripPersonal, type AvoidItem, type WantItem } from "./swapWants";

type Result = { wants: WantItem[]; avoid: AvoidItem[]; error: string | null };

/** Owner-only: reads their own advert's swap wording on request. */
export const readSwapWordingWithAi = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { listingId: string }) => ({
    listingId: String(input?.listingId ?? "").slice(0, 40),
  }))
  .handler(async ({ data, context }): Promise<Result> => {
    const { data: listing, error } = await context.supabase
      .from("listings")
      .select("swap_wanted, user_id, type")
      .eq("id", data.listingId)
      .maybeSingle();
    if (error || !listing || listing.user_id !== context.userId || listing.type !== "car") {
      return { wants: [], avoid: [], error: "Only the owner can do this." };
    }
    const text = stripPersonal(listing.swap_wanted ?? "");
    if (text.trim().length < 3)
      return { wants: [], avoid: [], error: "There's no wording to read." };
    const { readWordingWithAi } = await import("./swapWantsAi.server");
    try {
      return { ...checkAiCars(await readWordingWithAi(text), text), error: null };
    } catch (e) {
      console.error("swap wording", e);
      const status = (e as { statusCode?: number })?.statusCode;
      const msg =
        status === 402
          ? "AI credits have run out. Add cars yourself for now."
          : status === 429
            ? "Busy right now. Try again in a minute."
            : "Couldn't read it right now. Add cars yourself.";
      return { wants: [], avoid: [], error: msg };
    }
  });
