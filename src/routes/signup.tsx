import { createFileRoute, Link, useNavigate, useRouter } from "@tanstack/react-router";
import { PRIMARY_HOST } from "@/lib/siteDomains";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, Check, Loader2, Mail, ShieldCheck, Store } from "lucide-react";
import { PasswordFields } from "@/components/PasswordFields";
import {
  BREACHED_MESSAGE,
  friendlyPasswordError,
  passwordSeenInLeak,
  passwordsReady,
} from "@/lib/passwordCheck";
import { supabase } from "@/integrations/supabase/client";
import { BrandLogo } from "@/components/BrandLogo";
import { BirthDateSelect } from "@/components/BirthDateSelect";
import { Button } from "@/components/ui/button";
import { safeRedirect } from "@/lib/authRedirect";
import { GoogleSignInButton } from "@/components/GoogleSignInButton";
import { PendingAdvertPreview } from "@/components/PendingAdvertPreview";
import { readThen } from "@/lib/advertSteps";
import { isAdvertSignup } from "@/lib/pendingAdvert";
import { normalizeUsername, suggestUsername, usernameLookupCandidates } from "@/lib/usernames";
import { AGE_LIMITS, ageOn, MIN_AGE, PRIVACY_VERSION, TERMS_VERSION } from "@/lib/legal";
import { seo } from "@/lib/seo";
import { FoundingSpotsNote } from "@/components/FoundingMember";
import { getAttribution } from "@/lib/attribution";
import { trackAdEvent } from "@/lib/tiktokPixel";
import { markJoined } from "@/lib/siteAnalytics";
import { IN_APP_NAMES, useInAppBrowser } from "@/lib/inAppBrowser";
import { withAuthLock } from "@/lib/authSession";

const RESUME_TITLES = {
  swap: "Join free to send your swap",
  offer: "Join free to make your offer",
  message: "Join free to message the seller",
} as const;

export const Route = createFileRoute("/signup")({
  // ?redirect=/battles sends people back to what they were trying to open.
  validateSearch: (search: Record<string, unknown>): { redirect?: string } => {
    const redirect = safeRedirect(search["redirect"]);
    return redirect ? { redirect } : {};
  },
  head: () =>
    seo({
      title: "Join RevMate — free UK car community & marketplace",
      description:
        "Create a free RevMate account: build your garage, join car groups and meets, get help with faults and buy or sell cars and parts.",
      path: "/signup",
    }),
  component: SignupPage,
});

type Step = "start" | "birthday" | "account" | "username" | "agree" | "blocked" | "sent";
const STEPS: Step[] = ["birthday", "account", "username", "agree"];

// Someone told they're too young shouldn't be able to go straight back and
// pick an older birthday (ICO age-assurance guidance).
const AGE_BLOCK_KEY = "revmate:age-blocked-until";

function readAgeBlock(): boolean {
  try {
    return Number(localStorage.getItem(AGE_BLOCK_KEY) ?? 0) > Date.now();
  } catch {
    return false;
  }
}

function SignupPage() {
  const navigate = useNavigate();
  const router = useRouter();
  const { redirect } = Route.useSearch();
  const [step, setStep] = useState<Step>("start");
  const [birthDate, setBirthDate] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordNote, setPasswordNote] = useState<string | null>(null);
  const [checkingPassword, setCheckingPassword] = useState(false);
  const [username, setUsername] = useState("");
  const [checkingName, setCheckingName] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [agreePrivacy, setAgreePrivacy] = useState(false);
  const [marketing, setMarketing] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (readAgeBlock()) setStep("blocked");
  }, []);

  function goOn() {
    if (redirect) router.history.push(redirect);
    // Joined from the feed or welcome: back to the feed, where the welcome asks what they want to do.
    else navigate({ to: "/" });
  }

  const age = birthDate ? ageOn(birthDate) : null;
  const handle = normalizeUsername(username);

  function submitBirthday(e: React.FormEvent) {
    e.preventDefault();
    if (!birthDate || age === null || age > 120) {
      toast.error("Enter your real date of birth.");
      return;
    }
    if (age < MIN_AGE) {
      try {
        localStorage.setItem(AGE_BLOCK_KEY, String(Date.now() + 24 * 3600_000));
      } catch {
        // Private browsing: the database still refuses under-13 sign-ups.
      }
      setStep("blocked");
      return;
    }
    setStep("account");
  }

  async function submitAccount(e: React.FormEvent) {
    e.preventDefault();
    if (!passwordsReady(password, confirmPassword)) return;
    // Catch a leaked password now, not at the last step.
    setCheckingPassword(true);
    const leaked = await passwordSeenInLeak(password);
    setCheckingPassword(false);
    if (leaked) {
      setPasswordNote(BREACHED_MESSAGE);
      return;
    }
    if (!username.trim()) setUsername(suggestUsername(email));
    setStep("username");
  }

  async function submitUsername(e: React.FormEvent) {
    e.preventDefault();
    if (!/^@[A-Za-z0-9_.]{3,30}$/.test(handle)) {
      toast.error("Use 3–30 letters, numbers, dots or underscores.");
      return;
    }
    setCheckingName(true);
    const { data } = await supabase
      .from("profiles")
      .select("user_id")
      .in("username", usernameLookupCandidates(handle))
      .limit(1);
    setCheckingName(false);
    if (data?.length) {
      toast.error(`${handle} is taken — try another.`);
      return;
    }
    setStep("agree");
  }

  async function createAccount(e: React.FormEvent) {
    e.preventDefault();
    if (!agreeTerms || !agreePrivacy || !birthDate) return;
    setSaving(true);
    const attribution = getAttribution();
    const { data, error } = await withAuthLock(() =>
      supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: window.location.origin + (redirect ?? ""),
          data: {
            username: handle,
            birth_date: birthDate,
            terms_version: TERMS_VERSION,
            privacy_version: PRIVACY_VERSION,
            marketing_opt_in: marketing,
            // Which campaign they came from, if any (see src/lib/attribution.ts).
            ...(attribution ? { attribution } : {}),
          },
        },
      }),
    );
    setSaving(false);
    if (error) {
      // A password the server won't accept goes back to the password step with
      // the reason shown there, keeping everything else they've filled in.
      const passwordError = friendlyPasswordError(error.message);
      if (passwordError) {
        setPasswordNote(passwordError);
        setPassword("");
        setConfirmPassword("");
        setStep("account");
        return;
      }
      toast.error(
        /13 or older/i.test(error.message)
          ? `RevMate is for people ${MIN_AGE} and over.`
          : error.message,
      );
      return;
    }
    // How long this visit took to join (Admin → Analytics). Counts only.
    markJoined();
    // Tells TikTok an ad led to a sign-up (only if the pixel was allowed; never for under-18s).
    if (birthDate && ageOn(birthDate) >= 18) trackAdEvent("CompleteRegistration");
    if (data.session) {
      goOn();
      return;
    }
    setStep("sent");
  }

  // Facebook and Instagram open the email link in Safari, which can't see
  // what was typed in their in-app browser. Logging in here, once the email is
  // confirmed, keeps them on this page with their advert still on the phone.
  async function continueAfterConfirm() {
    const { error } = await withAuthLock(() =>
      supabase.auth.signInWithPassword({ email, password }),
    );
    if (!error) return goOn();
    toast.error(
      /confirm/i.test(error.message)
        ? "Not confirmed yet. Tap the link in the email first, then come back here."
        : error.message,
    );
  }

  const stepIndex = STEPS.indexOf(step);
  const back =
    stepIndex > 0
      ? () => setStep(STEPS[stepIndex - 1]!)
      : step === "birthday"
        ? () => setStep("start")
        : null;
  const advertSignup = isAdvertSignup(redirect);
  // Google won't sign in inside Facebook, Instagram or TikTok's browser: email first there.
  const inApp = useInAppBrowser();
  // Joining to act on someone's advert: say so, and that they'll come back to it.
  const resumeAction = redirect?.startsWith("/marketplace/")
    ? readThen(redirect.slice(redirect.indexOf("?") + 1 || redirect.length))
    : null;
  const startTitle = resumeAction
    ? RESUME_TITLES[resumeAction]
    : redirect?.startsWith("/businesses")
      ? "Add your business free"
      : advertSignup
        ? /swap=true/.test(redirect ?? "")
          ? "Post your swap free"
          : "Post your car free"
        : "Join RevMate";
  const input = "w-full rounded-md border border-input bg-background px-3 py-2.5 text-sm";

  return (
    <div className="mx-auto max-w-sm px-4 py-8">
      <Link to="/" aria-label="RevMate home" className="mx-auto block w-fit">
        <BrandLogo className="h-20 w-40" />
      </Link>

      {stepIndex >= 0 && (
        <div className="mt-6">
          <div className="flex items-center gap-2">
            {back ? (
              <button
                type="button"
                onClick={back}
                aria-label="Back"
                className="-ml-2 rounded-full p-2 hover:bg-accent"
              >
                <ArrowLeft className="size-4" />
              </button>
            ) : (
              <span className="size-8" />
            )}
            <div
              className="flex flex-1 gap-1.5"
              role="progressbar"
              aria-valuemin={1}
              aria-valuemax={STEPS.length}
              aria-valuenow={stepIndex + 1}
              aria-label={`Step ${stepIndex + 1} of ${STEPS.length}`}
            >
              {STEPS.map((s, i) => (
                <span
                  key={s}
                  className={`h-1.5 flex-1 rounded-full ${i <= stepIndex ? "bg-primary" : "bg-muted"}`}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {step === "start" && (
        <div className="mt-6 text-center">
          <h1 className="text-[1.75rem] font-bold leading-tight tracking-tight">{startTitle}</h1>
          <p className="mt-1.5 text-[15px] text-muted-foreground">
            {resumeAction
              ? "Free, and takes about a minute. We'll bring you straight back to the advert."
              : "Free, and takes about a minute."}
          </p>
        </div>
      )}

      {(step === "start" || step === "birthday" || step === "sent") && (
        <PendingAdvertPreview redirect={redirect} joined={step === "sent"} />
      )}
      {(step === "start" || step === "birthday" || step === "sent") &&
        redirect?.startsWith("/businesses") && (
          <section
            aria-label="Your business"
            className="mt-5 flex items-start gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm"
          >
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[#0a84ff] text-white">
              <Store className="size-4" aria-hidden />
            </span>
            <span className="text-sm">
              <span className="block font-semibold">Setting up your business</span>
              <span className="mt-0.5 block text-muted-foreground">
                {step === "sent"
                  ? "Once you've confirmed, you'll go straight back to add your business."
                  : "Join free first, then you'll go straight to adding your business."}
              </span>
            </span>
          </section>
        )}

      {step === "start" && (
        <div className="mt-6 flex flex-col gap-3">
          <div className={inApp ? "order-2" : undefined}>
            {inApp && (
              <p className="mb-1.5 text-center text-xs text-muted-foreground">
                Google sign-in needs Safari or Chrome, not {IN_APP_NAMES[inApp]}.
              </p>
            )}
            <GoogleSignInButton redirect={redirect} onSignedIn={goOn} />
          </div>
          <button
            type="button"
            onClick={() => setStep("birthday")}
            className={`${inApp ? "order-1" : ""} flex h-11 w-full items-center justify-center gap-2.5 rounded-full bg-primary text-[15px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90`}
          >
            <Mail className="size-5" aria-hidden />
            Continue with email
          </button>
          <p className="order-3 pt-1 text-center text-xs leading-relaxed text-muted-foreground">
            By joining you agree to our{" "}
            <Link to="/legal/terms" className="underline underline-offset-2">
              Terms
            </Link>{" "}
            and{" "}
            <Link to="/legal/privacy" className="underline underline-offset-2">
              Privacy Policy
            </Link>
            . RevMate is for people {MIN_AGE} and over.
          </p>
        </div>
      )}

      {step === "birthday" && (
        <form onSubmit={submitBirthday} className="mt-6 space-y-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">When's your birthday?</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              We use this to keep RevMate right for your age. It won't be shown on your profile.
            </p>
          </div>
          <BirthDateSelect onChange={setBirthDate} />
          <Button type="submit" className="w-full" disabled={!birthDate}>
            Next
          </Button>
          <FoundingSpotsNote />
        </form>
      )}

      {step === "account" && (
        <form onSubmit={submitAccount} className="mt-6 space-y-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Your email and password</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              We'll send a link to confirm it's you.
            </p>
          </div>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">Email</span>
            <input
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value.trim())}
              className={input}
            />
          </label>
          <PasswordFields
            password={password}
            confirm={confirmPassword}
            onPassword={(value) => {
              setPassword(value);
              setPasswordNote(null);
            }}
            onConfirm={setConfirmPassword}
            serverIssue={passwordNote}
            inputClassName={input}
          />
          <Button
            type="submit"
            className="w-full"
            disabled={
              !email ||
              !passwordsReady(password, confirmPassword) ||
              !!passwordNote ||
              checkingPassword
            }
          >
            {checkingPassword && <Loader2 className="size-4 animate-spin" />}
            Next
          </Button>
        </form>
      )}

      {step === "username" && (
        <form onSubmit={submitUsername} className="mt-6 space-y-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Pick a username</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              This is how people find you. You can change it later.
            </p>
          </div>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">Username</span>
            <input
              required
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              maxLength={31}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="e.g. m3_dan"
              className={input}
            />
            {handle.length > 1 && (
              <span className="block text-xs text-muted-foreground">
                Your profile: {PRIMARY_HOST}/u/{handle.slice(1)}
              </span>
            )}
          </label>
          <Button type="submit" className="w-full" disabled={checkingName || handle.length < 4}>
            {checkingName ? "Checking…" : "Next"}
          </Button>
        </form>
      )}

      {step === "agree" && (
        <form onSubmit={createAccount} className="mt-6 space-y-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Nearly there</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Please read and agree to how RevMate works.
            </p>
          </div>
          <ul className="space-y-2 rounded-lg border border-border bg-muted/40 p-3 text-sm">
            {[
              "Be respectful. No harassment, hate, scams or illegal content — we remove it and may ban accounts.",
              "RevMate connects buyers and sellers but isn't part of any sale. Always check a car before paying.",
              "Your date of birth and email stay private. You can download or delete your data any time in Settings.",
            ].map((point) => (
              <li key={point} className="flex gap-2">
                <Check className="mt-0.5 size-4 shrink-0 text-primary" />
                <span>{point}</span>
              </li>
            ))}
          </ul>
          {age !== null && age < 18 && (
            <div className="flex gap-2 rounded-lg border border-primary/30 bg-primary/5 p-3 text-sm">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" />
              <p>
                <span className="font-medium">Because you're under 18</span>, selling on Buy &amp;
                Sell, hosting meets and adding your location to posts unlock at {AGE_LIMITS.selling}
                {age < AGE_LIMITS.messages
                  ? `, and direct messages unlock at ${AGE_LIMITS.messages}`
                  : ""}
                . Never meet someone from the internet alone.
              </p>
            </div>
          )}
          <label className="flex items-start gap-3 text-sm">
            <input
              type="checkbox"
              checked={agreeTerms}
              onChange={(e) => setAgreeTerms(e.target.checked)}
              className="mt-0.5 size-5 shrink-0 accent-primary"
            />
            <span>
              I agree to the{" "}
              <Link to="/legal/terms" target="_blank" className="font-medium underline">
                Terms of Service
              </Link>{" "}
              and{" "}
              <Link to="/community-standards" target="_blank" className="font-medium underline">
                Community Standards
              </Link>
              , and I'm {MIN_AGE} or older. <span className="text-destructive">*</span>
            </span>
          </label>
          <label className="flex items-start gap-3 text-sm">
            <input
              type="checkbox"
              checked={agreePrivacy}
              onChange={(e) => setAgreePrivacy(e.target.checked)}
              className="mt-0.5 size-5 shrink-0 accent-primary"
            />
            <span>
              I've read the{" "}
              <Link to="/legal/privacy" target="_blank" className="font-medium underline">
                Privacy Policy
              </Link>{" "}
              and{" "}
              <Link to="/legal/cookies" target="_blank" className="font-medium underline">
                Cookie Policy
              </Link>{" "}
              and understand how RevMate uses my information.{" "}
              <span className="text-destructive">*</span>
            </span>
          </label>
          <label className="flex items-start gap-3 text-sm">
            <input
              type="checkbox"
              checked={marketing}
              onChange={(e) => setMarketing(e.target.checked)}
              className="mt-0.5 size-5 shrink-0 accent-primary"
            />
            <span className="text-muted-foreground">
              Optional: email me RevMate news, new features and offers. You can unsubscribe any
              time.
            </span>
          </label>
          <Button
            type="submit"
            className="w-full"
            disabled={saving || !agreeTerms || !agreePrivacy}
          >
            {saving ? "Creating account…" : "Agree and create account"}
          </Button>
          <p className="text-center text-xs text-muted-foreground">
            <span className="text-destructive">*</span> Required
          </p>
        </form>
      )}

      {step === "blocked" && (
        <div className="mt-8 text-center">
          <h1 className="text-2xl font-semibold tracking-tight">Sorry, you can't join yet</h1>
          <p className="mt-3 text-sm text-muted-foreground">
            RevMate is for people aged {MIN_AGE} and over. You can still browse the feed and Buy
            &amp; Sell without an account.
          </p>
          <Link to="/" className="mt-6 inline-block text-sm font-medium text-primary underline">
            Back to RevMate
          </Link>
        </div>
      )}

      {step === "sent" && (
        <EmailSent
          email={email}
          redirectTo={window.location.origin + (redirect ?? "")}
          onContinue={continueAfterConfirm}
          backToAdvert={!!redirect && /^\/sell(\?|$)/.test(redirect)}
        />
      )}

      {(stepIndex >= 0 || step === "start") && (
        <p className="mt-6 text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link to="/login" search={redirect ? { redirect } : {}} className="font-medium underline">
            Log in
          </Link>
        </p>
      )}
    </div>
  );
}

/** After sign-up: the confirm-your-email screen, with a resend and a way to fix a typo. */
function EmailSent({
  email,
  redirectTo,
  onContinue,
  backToAdvert,
}: {
  email: string;
  redirectTo: string;
  onContinue: () => Promise<void>;
  backToAdvert: boolean;
}) {
  const [wait, setWait] = useState(30);
  const [sending, setSending] = useState(false);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  async function resend() {
    setSending(true);
    const { error } = await supabase.auth.resend({
      type: "signup",
      email,
      options: { emailRedirectTo: redirectTo },
    });
    setSending(false);
    if (error) {
      toast.error("Couldn't resend just now. Try again in a minute.");
      setWait(60);
      return;
    }
    toast.success("Sent again. Check your inbox and junk folder.");
    setWait(60);
  }

  return (
    <div className="mt-8 space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Check your email</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          We've sent a link to <span className="font-medium text-foreground">{email}</span>. Tap it
          to finish joining.
        </p>
      </div>
      <div className="space-y-2 rounded-xl border border-border p-4">
        <p className="text-sm font-medium">
          {backToAdvert
            ? "Then come back to this page and tap Continue. Your advert is waiting here."
            : "Then come back to this page and tap Continue."}
        </p>
        <Button
          type="button"
          className="w-full"
          disabled={checking}
          onClick={() => {
            setChecking(true);
            void onContinue().finally(() => setChecking(false));
          }}
        >
          {checking ? "Checking…" : "I've confirmed, continue"}
        </Button>
      </div>
      <ul className="space-y-2 rounded-xl bg-muted/60 p-4 text-sm">
        <li>Can't see it? Check your junk or spam folder.</li>
        <li>It can take a minute or two to arrive.</li>
      </ul>
      <Button
        type="button"
        variant="outline"
        className="w-full"
        disabled={sending || wait > 0}
        onClick={resend}
      >
        {sending ? "Sending…" : wait > 0 ? `Send it again (${wait}s)` : "Send it again"}
      </Button>
    </div>
  );
}
