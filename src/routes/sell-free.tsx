import { useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  BadgePoundSterling,
  ClipboardPaste,
  MessageCircle,
  Search,
  Share2,
  ShieldCheck,
} from "lucide-react";
import { InAppBrowserTip } from "@/components/InAppBrowserTip";
import { useAuth } from "@/hooks/useAuth";
import { countVisit, getAttribution } from "@/lib/attribution";
import { parsePastedAdvert } from "@/lib/advertPaste";
import { FUEL_LABELS, TRANSMISSION_LABELS } from "@/lib/vehicleSpecs";
import {
  PENDING_ADVERT_MAX,
  readPendingAdvertDetails,
  savePendingAdvert,
} from "@/lib/pendingAdvert";
import { seo } from "@/lib/seo";

// Shareable "sell your car free" link: revmate.co.uk/sell-free. A seller
// pastes the advert they already wrote, joins, and the sell form fills
// itself. The text stays on their device until they post it themselves.
export const Route = createFileRoute("/sell-free")({
  head: () =>
    seo({
      title: "Sell your car free — RevMate",
      description:
        "Already advertised your car on Facebook? Paste your advert into RevMate and it's ready in seconds. No fees, buyers message you in the app, and you get one link to share anywhere.",
      path: "/sell-free",
      image: "/og-sell-free.png",
      imageAlt: "Sell your car free on RevMate",
      extraMeta: [
        { property: "og:image:width", content: "1200" },
        { property: "og:image:height", content: "630" },
      ],
    }),
  component: SellFreePage,
});

const PERKS = [
  {
    icon: BadgePoundSterling,
    colour: "bg-emerald-500",
    title: "Free, no fees",
    text: "No listing fee and no cut of the sale.",
  },
  {
    icon: MessageCircle,
    colour: "bg-blue-500",
    title: "Your number stays private",
    text: "Buyers message you in the app.",
  },
  {
    icon: Share2,
    colour: "bg-orange-500",
    title: "One link to share",
    text: "Share your advert on Facebook, WhatsApp and more.",
  },
];

function SellFreePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [text, setText] = useState("");
  const [ready, setReady] = useState(false);
  const textBox = useRef<HTMLTextAreaElement>(null);

  // Keep anything pasted while the page was still loading, or saved earlier on
  // this phone, so Continue never comes back with an empty box.
  useEffect(() => {
    const saved = readPendingAdvertDetails();
    setText(textBox.current?.value || (saved?.kind === "sell" ? saved.text : ""));
    setReady(true);
  }, []);

  // Saved as they type, so a reload or a slow first tap loses nothing.
  useEffect(() => {
    if (ready && text.trim()) savePendingAdvert(text);
  }, [ready, text]);
  const found = useMemo(() => (text.trim() ? parsePastedAdvert(text) : null), [text]);

  useEffect(() => {
    countVisit("sell-free", getAttribution()?.source ?? "direct");
  }, []);

  const chips = found
    ? [
        found.price != null ? `£${found.price.toLocaleString("en-GB")}` : null,
        found.mileage != null ? `${found.mileage.toLocaleString("en-GB")} miles` : null,
        found.fuel_type ? FUEL_LABELS[found.fuel_type] : null,
        found.transmission ? TRANSMISSION_LABELS[found.transmission] : null,
      ].filter((c): c is string => !!c)
    : [];

  function carryOn() {
    if (!ready) return;
    if (text.trim()) savePendingAdvert(text);
    if (user) void navigate({ to: "/sell", search: { garageCarId: undefined, car: true } });
    else void navigate({ to: "/signup", search: { redirect: "/sell?car=true" } });
  }

  return (
    <main className="mx-auto max-w-md px-4 pb-12 pt-4">
      <InAppBrowserTip />

      <section className="relative mt-3 overflow-hidden rounded-3xl bg-gradient-to-br from-neutral-950 via-neutral-900 to-slate-800 p-6 text-white">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-blue-500/30 blur-3xl"
        />
        <img
          src="/brand/revmate-logo-dark.png"
          alt="RevMate"
          className="relative h-7 w-auto object-contain"
        />
        <h1 className="relative mt-6 text-[2rem] font-extrabold leading-tight tracking-tight">
          Sell your car free
        </h1>
        <p className="relative mt-2 text-white/80">
          Already posted it on Facebook? Paste the same advert here and it's ready in seconds.
        </p>
      </section>

      <section className="mt-5 rounded-3xl border border-border bg-card p-4">
        <label htmlFor="advert" className="flex items-center gap-2 text-sm font-semibold">
          <ClipboardPaste className="size-4 text-primary" />
          Paste your advert
        </label>
        <textarea
          id="advert"
          ref={textBox}
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={6}
          maxLength={PENDING_ADVERT_MAX}
          placeholder={"e.g. 2015 Ford Fiesta ST-2\n£7,250 ono\n68k miles, petrol, manual…"}
          className="mt-2 w-full rounded-xl border border-input bg-background px-3 py-2.5 text-sm"
        />
        {chips.length > 0 && (
          <div className="mt-2" aria-live="polite">
            <p className="text-xs text-muted-foreground">We found</p>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {chips.map((c) => (
                <span key={c} className="rounded-full bg-muted px-3 py-1 text-xs font-medium">
                  {c}
                </span>
              ))}
            </div>
          </div>
        )}
        {found && found.removedContacts > 0 && (
          <p className="mt-2 flex items-start gap-1.5 text-xs text-muted-foreground">
            <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-emerald-500" />
            We'll leave out your phone number and email.
          </p>
        )}
        <button
          type="button"
          onClick={carryOn}
          disabled={!ready}
          className="mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-primary text-base font-bold text-primary-foreground disabled:opacity-60"
        >
          {user ? "Continue" : "Continue, it's free"} <ArrowRight className="size-5" />
        </button>
        <p className="mt-2 text-center text-xs text-muted-foreground">
          {text.trim()
            ? "Saved on this device only until you post it."
            : "No advert yet? Tap Continue and write one on RevMate."}
        </p>
      </section>

      <ul className="mt-6 space-y-3">
        {PERKS.map(({ icon: Icon, colour, title, text: body }) => (
          <li key={title} className="flex items-center gap-3">
            <span
              className={`app-icon flex size-10 shrink-0 items-center justify-center rounded-full text-white ${colour}`}
            >
              <Icon className="size-5" />
            </span>
            <span>
              <span className="block text-sm font-semibold">{title}</span>
              <span className="block text-xs text-muted-foreground">{body}</span>
            </span>
          </li>
        ))}
      </ul>

      <h2 className="mt-8 px-1 text-base font-bold">How it works</h2>
      <ol className="mt-3 space-y-2 text-sm">
        {[
          "Paste your advert, or skip and write one.",
          "Join free and add your car with a photo.",
          "Check the details we filled in, then post.",
        ].map((step, i) => (
          <li key={step} className="flex items-center gap-3 rounded-2xl bg-muted/60 p-3">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-foreground text-xs font-bold text-background">
              {i + 1}
            </span>
            {step}
          </li>
        ))}
      </ol>

      {!user && (
        <p className="mt-6 text-center text-sm text-muted-foreground">
          Already on RevMate?{" "}
          <Link
            to="/login"
            search={{ redirect: "/sell?car=true" }}
            className="font-medium underline"
          >
            Log in
          </Link>
        </p>
      )}
      <p className="mt-3 text-center text-xs text-muted-foreground">
        Only post your own car.{" "}
        <Link to="/marketplace" className="underline">
          See cars for sale
        </Link>
      </p>
    </main>
  );
}
