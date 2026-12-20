import { parseHomeSearch } from "@/lib/communityHome";
import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate, useRouterState } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  ArrowLeftRight,
  BadgePoundSterling,
  Check,
  Hand,
  Images,
  Loader2,
  MessageCircle,
  MessageCircleQuestion,
  Search,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { setHomeMode } from "@/hooks/useHomeMode";
import { useAuth } from "@/hooks/useAuth";
import { useProfile } from "@/hooks/useProfile";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { completeOnboarding } from "@/lib/engagement";
import { readNudges } from "@/lib/nudgeStages";
import { useEngagementFeatures } from "@/lib/features";
import { TERMS_VERSION, useAccountConsents } from "@/lib/legal";
import {
  isSwapAdvertResume,
  ONBOARDING_GOALS,
  onboardingDestination,
  type OnboardingGoal,
} from "@/lib/onboardingGoals";

const GOAL_ICONS = {
  swaps: ArrowLeftRight,
  sell: BadgePoundSterling,
  buy: Search,
  community: Users,
  help: MessageCircleQuestion,
};
const GUIDE_ICONS = [Images, Hand, MessageCircle];

/** People who arrive to sell or swap get straight to their advert; the welcome waits for their next page. */
const SELLING_PATHS = /^\/(sell|sell-free|swap-free)\/?$/;
/** Someone on an advert (often just back from joining to make an offer) stays on it; the welcome waits for their next page. */
const ADVERT_PATH = /^\/marketplace\/[^/]+\/?$/;

/** A goal choice, a short introduction, then the actual experience. */
export function OnboardingDialog({
  replay = false,
  onClose,
}: { replay?: boolean; onClose?: () => void } = {}) {
  const { user } = useAuth();
  const { data: profile } = useProfile();
  const enabled = useEngagementFeatures();
  const {
    available: consentsAvailable,
    consents,
    isLoading: consentsLoading,
  } = useAccountConsents();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const resumingSwap = useRouterState({
    select: (state) => isSwapAdvertResume(state.location.pathname, state.location.search["swap"]),
  });
  const resumingPost = useRouterState({
    select: (state) =>
      state.location.pathname === "/" && !!parseHomeSearch(state.location.search).compose,
  });
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [goal, setGoal] = useState<OnboardingGoal | null>(null);
  const [step, setStep] = useState<"goal" | "guide">("goal");
  const [saving, setSaving] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const selected = ONBOARDING_GOALS.find((item) => item.id === goal);
  const needsConsent =
    consentsLoading ||
    (consentsAvailable && (!consents?.birth_date || consents.terms_version !== TERMS_VERSION));
  const wouldOpen =
    !!user &&
    !!profile &&
    enabled &&
    (replay || !profile.onboarded_at) &&
    !dismissed &&
    !needsConsent &&
    !/^\/(legal\/|community-standards)/.test(pathname) &&
    (replay || (!SELLING_PATHS.test(pathname) && !ADVERT_PATH.test(pathname)));
  // They joined to sell and have already posted an advert: they've found their
  // way, so finish the welcome quietly instead of asking "What brings you here?"
  // (which could send them off to post the same car again).
  const postedAdvert = !!user && !replay && readNudges(user.id).activeReason === "advert";
  const open = wouldOpen && !postedAdvert;
  const quietlyDone = useRef(false);
  useEffect(() => {
    if (!wouldOpen || !postedAdvert || !user || quietlyDone.current) return;
    quietlyDone.current = true;
    void completeOnboarding(user.id, profile?.favourite_makes ?? [])
      .then(() => {
        setHomeMode("community");
        return queryClient.invalidateQueries({ queryKey: ["profile", user.id] });
      })
      .catch(() => {
        quietlyDone.current = false;
      });
  }, [wouldOpen, postedAdvert, user, profile?.favourite_makes, queryClient]);

  function openDestination(nextGoal: OnboardingGoal | null) {
    const destination = nextGoal ? onboardingDestination(nextGoal) : "/";
    return destination === "/?view=community"
      ? navigate({ to: "/", search: { view: "community" } })
      : navigate({ to: destination });
  }

  async function finish(skip: boolean) {
    if (!user || saving || (!skip && !goal)) return;
    if (replay) {
      setDismissed(true);
      onClose?.();
      if (!skip && goal) await openDestination(goal);
      return;
    }
    setSaving(true);
    try {
      await completeOnboarding(user.id, profile?.favourite_makes ?? []);
      // Keep the main feed on All Cars; the choice changes only this first destination.
      setHomeMode("community");
      setDismissed(true);
      await queryClient.invalidateQueries({ queryKey: ["profile", user.id] });
      void queryClient.invalidateQueries({ queryKey: ["feed"] });
      if (!resumingSwap && !resumingPost) {
        await openDestination(skip ? null : goal);
      }
    } catch (error) {
      setDismissed(false);
      toast.error(
        error instanceof Error ? error.message : "Couldn't finish welcome setup. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next && !saving) void finish(true);
      }}
    >
      <DialogContent
        className="max-h-[90dvh] max-w-[calc(100%-2rem)] gap-5 overflow-y-auto sm:max-w-md"
        onEscapeKeyDown={(event) => {
          if (saving) event.preventDefault();
        }}
        onPointerDownOutside={(event) => event.preventDefault()}
      >
        <DialogHeader className="text-left">
          <p className="text-xs font-medium text-muted-foreground">
            Welcome to RevMate · {step === "goal" ? "1" : "2"} of 2
          </p>
          <DialogTitle>{step === "goal" ? "What brings you here?" : selected?.label}</DialogTitle>
          <DialogDescription>
            {resumingSwap
              ? "Finish welcome setup, then continue posting your swap."
              : resumingPost
                ? "Finish welcome setup, then continue writing your post."
                : step === "goal"
                  ? "Choose where you'd like to start."
                  : "A quick look before you start."}
          </DialogDescription>
        </DialogHeader>
        {step === "goal" ? (
          <div className="grid gap-3">
            {ONBOARDING_GOALS.map((item) => {
              const Icon = GOAL_ICONS[item.id];
              const active = goal === item.id;
              return (
                <Button
                  key={item.id}
                  variant="outline"
                  aria-pressed={active}
                  disabled={saving}
                  onClick={() => setGoal(item.id)}
                  className={`h-auto min-h-14 w-full justify-start gap-3 whitespace-normal px-4 py-3 text-left ${active ? "border-primary bg-accent" : ""}`}
                >
                  <Icon className="text-primary" />
                  <span className="min-w-0 flex-1">{item.label}</span>
                  {active && <Check className="text-primary" />}
                </Button>
              );
            })}
          </div>
        ) : (
          <ol className="divide-y divide-border">
            {selected?.steps.map((text, index) => {
              const Icon = GUIDE_ICONS[index] ?? Hand;
              return (
                <li key={text} className="flex items-center gap-4 py-5 first:pt-2">
                  <Icon className="size-6 shrink-0 text-primary" aria-hidden="true" />
                  <div className="min-w-0 space-y-1">
                    <p className="text-xs text-muted-foreground">{index + 1}</p>
                    <p className="text-sm font-medium leading-relaxed">{text}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
        <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
          <Button
            variant="ghost"
            disabled={saving}
            onClick={() => (step === "guide" ? setStep("goal") : void finish(true))}
          >
            {step === "guide" ? (
              <>
                <ArrowLeft />
                Back
              </>
            ) : (
              "Skip"
            )}
          </Button>
          <Button
            disabled={saving || !goal}
            className="h-auto min-h-10 max-w-[75%] whitespace-normal py-2"
            onClick={() => (step === "goal" ? setStep("guide") : void finish(false))}
          >
            {saving && <Loader2 className="animate-spin" />}
            {saving
              ? "Opening…"
              : step === "goal"
                ? "Continue"
                : resumingSwap
                  ? "Continue to your swap"
                  : resumingPost
                    ? "Continue to your post"
                    : selected?.action}
            {!saving && <ArrowRight />}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
