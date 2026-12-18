import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  ChevronDown,
  BadgePoundSterling,
  MessageCircle,
  Search,
  Share2,
} from "lucide-react";
import { InAppBrowserTip } from "@/components/InAppBrowserTip";
import { useAuth } from "@/hooks/useAuth";
import { countVisit, getAttribution } from "@/lib/attribution";
import { isLinkOnly } from "@/lib/advertPaste";
import { AdvertTextBox } from "@/components/AdvertTextBox";
import {
  clearPendingAdvert,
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
    if (!ready) return;
    if (text.trim() && !isLinkOnly(text)) savePendingAdvert(text);
    else if (isLinkOnly(text)) clearPendingAdvert();
  }, [ready, text]);
  const usableText = !!text.trim() && !isLinkOnly(text);

  useEffect(() => {
    countVisit("sell-free", getAttribution()?.source ?? "direct");
  }, []);

  function carryOn() {
    if (!ready) return;
    // A bare Facebook link is never kept: they write the advert on RevMate instead.
    if (text.trim() && !isLinkOnly(text)) savePendingAdvert(text);
    else clearPendingAdvert();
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
          List your car in a couple of minutes. No fees, ever.
        </p>
      </section>

      <section className="mt-5 space-y-3">
        <button
          type="button"
          onClick={carryOn}
          disabled={!ready}
          className="flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-primary text-base font-bold text-primary-foreground disabled:opacity-60"
        >
          Start a listing <ArrowRight className="size-5" />
        </button>
        <p className="text-center text-xs text-muted-foreground">
          {user ? (
            "Free, takes a couple of minutes."
          ) : (
            <>
              Free. Join in a minute, then add your car. Already on RevMate?{" "}
              <Link
                to="/login"
                search={{ redirect: "/sell?car=true" }}
                className="font-medium underline"
              >
                Log in
              </Link>
            </>
          )}
        </p>
        <AdvertTextBox
          text={text}
          onText={setText}
          textRef={textBox}
          placeholder={"e.g. 2015 Ford Fiesta ST-2\n£7,250 ono\n68k miles, petrol, manual…"}
        />
        {usableText && (
          <p className="text-center text-xs text-muted-foreground">
            Saved on this device only until you post it.
          </p>
        )}
      </section>

      <details className="group mt-8 rounded-2xl bg-muted/40 p-3">
        <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between px-1 text-sm font-semibold">
          How it works
          <ChevronDown
            className="size-4 text-muted-foreground transition-transform group-open:rotate-180"
            aria-hidden
          />
        </summary>
        <ul className="mt-3 space-y-3">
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

        <ol className="mt-4 space-y-2 text-sm">
          {[
            "Tap Start a listing. Got an advert already? Paste its text to save typing.",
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
      </details>

      <p className="mt-3 text-center text-xs text-muted-foreground">
        Only post your own car.{" "}
        <Link to="/marketplace" className="underline">
          See cars for sale
        </Link>
      </p>
    </main>
  );
}
