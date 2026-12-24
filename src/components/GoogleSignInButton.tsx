import { clearGoogleState, GOOGLE_STATE_PARAM, startGoogleState } from "@/lib/authLinkGuard";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { lovable } from "@/integrations/lovable";
import { keepAttributionForSignIn, withAttribution } from "@/lib/attribution";
import { detectInAppBrowser, IN_APP_NAMES, type InAppBrowser } from "@/lib/inAppBrowser";
import { googleErrorToast, rememberAfterGoogle, takeAfterGoogle } from "@/lib/googleSignIn";

/** Google's own multi-colour "G", as their brand guidelines ask. */
function GoogleG() {
  return (
    <svg viewBox="0 0 48 48" className="size-5" aria-hidden>
      <path
        fill="#FFC107"
        d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"
      />
      <path
        fill="#FF3D00"
        d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"
      />
      <path
        fill="#4CAF50"
        d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"
      />
      <path
        fill="#1976D2"
        d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"
      />
    </svg>
  );
}

/**
 * "Continue with Google" through Lovable Cloud's sign-in. New Google accounts
 * still get the age and terms check (ConsentGate) before using the app.
 */
export function GoogleSignInButton({
  redirect,
  onSignedIn,
}: {
  redirect?: string | undefined;
  /** Called when sign-in finishes without leaving the page (popup flow). */
  onSignedIn?: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [inApp, setInApp] = useState<InAppBrowser>(null);
  const [showTip, setShowTip] = useState(false);
  useEffect(() => setInApp(detectInAppBrowser()), []);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(withAttribution(window.location.href));
      toast.success("Link copied. Paste it into Safari or Chrome.");
    } catch {
      toast.error("Couldn't copy. Use ••• then Open in browser instead.");
    }
  }

  async function start() {
    // Google refuses sign-ins inside Facebook, Instagram and TikTok's own browsers.
    if (inApp) {
      setShowTip(true);
      return;
    }
    setBusy(true);
    rememberAfterGoogle(redirect);
    keepAttributionForSignIn();
    try {
      // Single-use code for this tab; the return is only accepted if it matches.
      const state = startGoogleState();
      if (!state)
        throw new Error(
          "This browser blocked the sign-in check. Turn off private mode, or use your email.",
        );
      const result = await lovable.auth.signInWithOAuth("google", {
        redirect_uri: `${window.location.origin}/?${GOOGLE_STATE_PARAM}=${state}`,
      });
      if ("redirected" in result && result.redirected) return; // Off to Google.
      clearGoogleState(); // Popup sign-in finished here (its state was checked by the library).
      if (result.error) {
        takeAfterGoogle();
        {
          const t = googleErrorToast(result.error.message, "start");
          toast.error(t.message, { description: t.description, duration: 15000 });
        }
        setBusy(false);
        return;
      }
      onSignedIn?.();
    } catch (err) {
      takeAfterGoogle();
      {
        const t = googleErrorToast(err instanceof Error ? err.message : String(err), "start");
        toast.error(t.message, { description: t.description, duration: 15000 });
      }
      setBusy(false);
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => void start()}
        disabled={busy}
        className="flex h-11 w-full items-center justify-center gap-2.5 rounded-full border border-black/10 bg-white text-[15px] font-semibold text-[#1f1f1f] shadow-sm transition-colors hover:bg-neutral-50 disabled:opacity-60 dark:border-white/15"
      >
        {busy ? <Loader2 className="size-5 animate-spin" /> : <GoogleG />}
        Continue with Google
      </button>
      {showTip && inApp && (
        <div className="mt-2.5 rounded-2xl bg-[#0a84ff]/10 p-3 text-sm leading-snug">
          <p>
            Google doesn't allow sign-in inside {IN_APP_NAMES[inApp]}'s browser. Tap{" "}
            <strong>•••</strong> then <strong>Open in browser</strong>, or carry on with your email
            below.
          </p>
          <button
            type="button"
            onClick={() => void copyLink()}
            className="mt-2 text-sm font-semibold text-[#0a84ff]"
          >
            Copy link instead
          </button>
        </div>
      )}
    </div>
  );
}
