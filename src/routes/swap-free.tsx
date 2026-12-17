import { useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeftRight,
  ArrowRight,
  ClipboardPaste,
  Handshake,
  Search,
  Share2,
  ShieldCheck,
} from "lucide-react";
import { InAppBrowserTip } from "@/components/InAppBrowserTip";
import { useAuth } from "@/hooks/useAuth";
import { countVisit, getAttribution } from "@/lib/attribution";
import { parsePastedAdvert } from "@/lib/advertPaste";
import {
  PENDING_ADVERT_MAX,
  readPendingAdvertDetails,
  savePendingAdvert,
} from "@/lib/pendingAdvert";
import { MAX_SWAP_WANTED } from "@/lib/swaps";
import { seo } from "@/lib/seo";

// Shareable "swap your car" link: revmate.co.uk/swap-free. Like /sell-free,
// but it also asks what they'd swap for and opens the swap advert wizard.
// What they type stays on this device until they post it themselves.
export const Route = createFileRoute("/swap-free")({
  head: () =>
    seo({
      title: "Swap your car — RevMate",
      description:
        "Post your car for a swap in a couple of minutes. Say what you'd swap for, get swap offers from UK car owners, and agree everything in the app. Free.",
      path: "/swap-free",
      image: "/og-swap-free.png",
      imageAlt: "Swap your car on RevMate",
      extraMeta: [
        { property: "og:image:width", content: "1200" },
        { property: "og:image:height", content: "630" },
      ],
    }),
  component: SwapFreePage,
});

const PERKS = [
  {
    icon: ArrowLeftRight,
    colour: "bg-violet-500",
    title: "Swap, sell, or both",
    text: "Pick Swap only, Sale or swap, or Just looking.",
  },
  {
    icon: Handshake,
    colour: "bg-blue-500",
    title: "Offers come to you",
    text: "People offer their car. Accept, decline or chat.",
  },
  {
    icon: Share2,
    colour: "bg-orange-500",
    title: "One link to share",
    text: "Share your advert on Facebook, WhatsApp and more.",
  },
];

function SwapFreePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [text, setText] = useState("");
  const [wanted, setWanted] = useState("");
  const [ready, setReady] = useState(false);
  const textBox = useRef<HTMLTextAreaElement>(null);
  const wantedBox = useRef<HTMLInputElement>(null);

  // Keep anything typed while the page was still loading, or saved earlier on
  // this phone, so Continue never comes back with empty boxes.
  useEffect(() => {
    const saved = readPendingAdvertDetails();
    const typedText = textBox.current?.value ?? "";
    const typedWanted = wantedBox.current?.value ?? "";
    setText(typedText || (saved?.kind === "swap" ? saved.text : ""));
    setWanted(typedWanted || (saved?.kind === "swap" ? saved.wanted : ""));
    setReady(true);
  }, []);

  // Saved as they type, so a reload or a slow first tap loses nothing.
  useEffect(() => {
    if (ready && (text.trim() || wanted.trim())) savePendingAdvert(text, { wanted, kind: "swap" });
  }, [ready, text, wanted]);
  const found = useMemo(() => (text.trim() ? parsePastedAdvert(text) : null), [text]);

  useEffect(() => {
    countVisit("swap-free", getAttribution()?.source ?? "direct");
  }, []);

  function carryOn() {
    if (!ready) return;
    if (text.trim() || wanted.trim()) savePendingAdvert(text, { wanted, kind: "swap" });
    if (user) void navigate({ to: "/sell", search: { garageCarId: undefined, swap: true } });
    else void navigate({ to: "/signup", search: { redirect: "/sell?swap=true" } });
  }

  return (
    <main className="mx-auto max-w-md px-4 pb-12 pt-4">
      <InAppBrowserTip />

      <section className="relative mt-3 overflow-hidden rounded-3xl bg-gradient-to-br from-neutral-950 via-neutral-900 to-violet-950 p-6 text-white">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-violet-500/30 blur-3xl"
        />
        <img
          src="/brand/revmate-logo-dark.png"
          alt="RevMate"
          className="relative h-7 w-auto object-contain"
        />
        <h1 className="relative mt-6 text-[2rem] font-extrabold leading-tight tracking-tight">
          Swap your car
        </h1>
        <p className="relative mt-2 text-white/80">
          Fancy something different? Post your car, say what you'd swap for, and let offers come to
          you.
        </p>
      </section>

      <section className="mt-5 space-y-4 rounded-3xl border border-border bg-card p-4">
        <label className="block">
          <span className="flex items-center gap-2 text-sm font-semibold">
            <ArrowLeftRight className="size-4 text-violet-500" />
            What would you swap for?
          </span>
          <input
            ref={wantedBox}
            value={wanted}
            onChange={(e) => setWanted(e.target.value)}
            maxLength={MAX_SWAP_WANTED}
            placeholder="e.g. Golf GTI, a 4x4, or open to ideas"
            className="mt-2 w-full rounded-xl border border-input bg-background px-3 py-2.5 text-sm"
          />
        </label>
        <label className="block">
          <span className="flex items-center gap-2 text-sm font-semibold">
            <ClipboardPaste className="size-4 text-primary" />
            Paste your advert <span className="font-normal text-muted-foreground">(optional)</span>
          </span>
          <textarea
            ref={textBox}
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={5}
            maxLength={PENDING_ADVERT_MAX}
            placeholder={"e.g. 2012 BMW 320d M Sport\n98k miles, full history…"}
            className="mt-2 w-full rounded-xl border border-input bg-background px-3 py-2.5 text-sm"
          />
        </label>
        {found && found.removedContacts > 0 && (
          <p className="-mt-2 flex items-start gap-1.5 text-xs text-muted-foreground">
            <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-emerald-500" />
            We'll leave out your phone number and email.
          </p>
        )}
        <button
          type="button"
          onClick={carryOn}
          disabled={!ready}
          className="flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-primary text-base font-bold text-primary-foreground disabled:opacity-60"
        >
          {user ? "Continue" : "Continue, it's free"} <ArrowRight className="size-5" />
        </button>
        <p className="-mt-2 text-center text-xs text-muted-foreground">
          Saved on this device only until you post it.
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
          "Say what you'd swap for. Paste your advert if you have one.",
          "Join free, pick your car and add photos.",
          "Get swap offers and agree the details in the app.",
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
            search={{ redirect: "/sell?swap=true" }}
            className="font-medium underline"
          >
            Log in
          </Link>
        </p>
      )}
      <p className="mt-3 text-center text-xs text-muted-foreground">
        Only post your own car. RevMate isn't part of the swap.{" "}
        <Link to="/swaps" className="underline">
          See cars up for swaps
        </Link>
      </p>
    </main>
  );
}
