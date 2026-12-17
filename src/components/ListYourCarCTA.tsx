import { Link } from "@tanstack/react-router";
import { useAuth } from "@/hooks/useAuth";
import { ArrowLeftRight, BadgePoundSterling, ChevronRight, Wrench } from "lucide-react";

type Kind = "sell" | "swap" | "part";

const COPY: Record<
  Kind,
  { title: string; hint: string; icon: typeof BadgePoundSterling; tone: string }
> = {
  sell: {
    title: "Sell your car",
    hint: "Or a part · free · 2 minutes",
    icon: BadgePoundSterling,
    tone: "from-[#0a84ff] to-[#0060df] shadow-[0_10px_30px_-12px_rgba(10,132,255,0.7)]",
  },
  swap: {
    title: "Swap your car",
    hint: "Free · about 2 minutes",
    icon: ArrowLeftRight,
    tone: "from-[#30d158] to-[#15a34a] shadow-[0_10px_30px_-12px_rgba(48,209,88,0.7)]",
  },
  part: {
    title: "Sell a part",
    hint: "Free · parts, mods and more",
    icon: Wrench,
    tone: "from-[#ff9f0a] to-[#f97316] shadow-[0_10px_30px_-12px_rgba(255,159,10,0.7)]",
  },
};

/** The big, thumb-friendly "list something" button for Buy & Sell and the swap feed. */
export function ListYourCarCTA({
  kind,
  onClick,
  className = "",
}: {
  kind: Kind;
  /** e.g. open the sign-in prompt for visitors (call preventDefault to stop the link). */
  onClick?: (event: React.MouseEvent) => void;
  className?: string;
}) {
  const copy = COPY[kind];
  const { user, loading } = useAuth();
  // Visitors start on the friendly sell/swap page, which keeps what they type
  // and shows it at sign-up. Parts still go through the sign-in prompt.
  const visitorPage =
    !user && !loading && kind !== "part" ? (kind === "swap" ? "/swap-free" : "/sell-free") : null;
  if (visitorPage) {
    return (
      <Link
        to={visitorPage}
        className={`group block rounded-3xl bg-gradient-to-br p-4 text-white transition-transform active:scale-[0.98] ${copy.tone} ${className}`}
      >
        <CtaBody kind={kind} />
      </Link>
    );
  }
  return (
    <Link
      to="/sell"
      search={kind === "swap" ? { garageCarId: undefined, swap: true } : { garageCarId: undefined }}
      onClick={onClick}
      className={`group block rounded-3xl bg-gradient-to-br p-4 text-white transition-transform active:scale-[0.98] ${copy.tone} ${className}`}
    >
      <CtaBody kind={kind} />
    </Link>
  );
}

function CtaBody({ kind }: { kind: Kind }) {
  const copy = COPY[kind];
  const Icon = copy.icon;
  return (
    <>
      {kind === "swap" ? (
        // Swap: centred, so it reads as one clear button.
        <span className="flex flex-col items-center text-center">
          <span className="flex items-center gap-2.5">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-white/20 ring-1 ring-white/25 backdrop-blur">
              <Icon className="size-5" aria-hidden />
            </span>
            <span className="text-lg font-extrabold leading-tight">{copy.title}</span>
          </span>
          <span className="mt-1 text-sm text-white/85">{copy.hint}</span>
        </span>
      ) : (
        <span className="flex items-center gap-3.5">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-white/20 ring-1 ring-white/25 backdrop-blur">
            <Icon className="size-6" aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-lg font-extrabold leading-tight">{copy.title}</span>
            <span className="block text-sm text-white/80">{copy.hint}</span>
          </span>
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white/20 transition-transform group-hover:translate-x-0.5">
            <ChevronRight className="size-5" aria-hidden />
          </span>
        </span>
      )}
    </>
  );
}
