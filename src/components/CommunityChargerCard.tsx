import { Link } from "@tanstack/react-router";
import { ChevronRight, HeartHandshake, Zap } from "lucide-react";
import { CommunityChargerLogo } from "@/components/CommunityChargerLogo";
import { useIsChargerHost } from "@/lib/communityChargers";
import { Button } from "@/components/ui/button";

/** The standout entry point for the community home-charger network. */
export function CommunityChargerCard({ className = "", compact = false }: { className?: string; compact?: boolean }) {
  const isHost = useIsChargerHost();
  if (compact)
    return (
      <Link
        to="/ev-chargers/community"
        search={{ tab: undefined }}
        className={`flex items-center gap-3 rounded-2xl border bg-card px-3.5 py-2.5 active:scale-[0.99] ${className}`}
      >
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-foreground text-background">
          <CommunityChargerLogo className="size-full" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold">Lendawatt</span>
          <span className="block text-xs text-muted-foreground">EV drivers helping each other with home charging</span>
        </span>
        <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
      </Link>
    );
  return (
    <section aria-label="Lendawatt EV community" className={`charge-theme rounded-2xl border border-primary/40 p-5 ${className}`}>
      <Link to="/ev-chargers/community" search={{ tab: undefined }} className="flex items-start gap-4">
        <span className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-card">
          <CommunityChargerLogo className="size-full" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xl font-bold text-primary">
            Lendawatt
          </p>
          <h2 className="mt-1 text-base font-semibold">EV drivers helping EV drivers</h2>
        </div>
      </Link>
      <p className="mt-3 text-sm text-muted-foreground">
        {isHost ? "Thank you for sharing your home charger and supporting the EV community." : "Share your home charger or ask nearby members for a charge when you're low on range. Every host helps the EV community."}
      </p>
      <div className="mt-4 grid grid-cols-1 gap-2 min-[380px]:grid-cols-2">
        <Button asChild className="rounded-full">
          <Link to="/ev-chargers/community" search={{ tab: "need" }}><Zap /> Find a charge</Link>
        </Button>
        <Button asChild variant="outline" className="rounded-full">
          <Link to="/ev-chargers/community" search={{ tab: "host" }}><HeartHandshake /> {isHost ? "My charger" : "Offer my charger"}</Link>
        </Button>
      </div>
    </section>
  );
}
