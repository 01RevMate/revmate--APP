import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import {
  CONSENT_FEATURES,
  giveConsent,
  hasConsent,
  onConsentChange,
  withdrawConsent,
  type ConsentFeature,
} from "@/lib/featureConsent";

/** Live consent state for one feature on this device (false during SSR). */
export function useFeatureConsent(feature: ConsentFeature) {
  const [ok, setOk] = useState(false);
  useEffect(() => {
    const read = () => setOk(hasConsent(feature));
    read();
    return onConsentChange(read);
  }, [feature]);
  return ok;
}

/**
 * Wraps an AI button. The first tap shows what is sent and to whom, with
 * Send / Not now; only "Send" records consent and runs the action. Later taps
 * run straight away. `children` renders the trigger given an onClick.
 */
export function ConsentGate({
  feature,
  onConfirmed,
  children,
}: {
  feature: ConsentFeature;
  onConfirmed: () => void;
  children: (open: () => void) => ReactNode;
}) {
  const ok = useFeatureConsent(feature);
  const [asking, setAsking] = useState(false);
  const f = CONSENT_FEATURES[feature];
  const open = () => (ok ? onConfirmed() : setAsking(true));
  const boxRef = useRef<HTMLDivElement>(null);
  // Bring the question into view above the phone tab bar and put focus on it,
  // so it can't open unseen below the fold.
  useEffect(() => {
    if (!asking) return;
    boxRef.current?.scrollIntoView({ block: "nearest" });
    // Focus the question, not Send: a stray Enter must never count as consent.
    boxRef.current?.focus({ preventScroll: true });
  }, [asking]);
  return (
    <>
      {children(open)}
      {asking && (
        <div
          ref={boxRef}
          tabIndex={-1}
          role="group"
          aria-label={`Before using ${f.name}`}
          style={{ scrollMarginBottom: "calc(var(--bottom-nav-offset, 0px) + 12px)" }}
          className="mt-2 rounded-xl border border-border bg-card p-3 text-left text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <p>
            This sends {f.sends} to {f.to}. Don't include personal details.{" "}
            <Link to="/legal/privacy" className="font-medium text-primary underline">
              Privacy policy
            </Link>
          </p>
          <div className="mt-2 flex gap-2">
            <button
              type="button"
              className="min-h-11 flex-1 rounded-lg bg-primary px-3 text-sm font-semibold text-primary-foreground"
              onClick={() => {
                giveConsent(feature);
                setAsking(false);
                onConfirmed();
              }}
            >
              Send
            </button>
            <button
              type="button"
              className="min-h-11 flex-1 rounded-lg bg-muted px-3 text-sm font-semibold"
              onClick={() => setAsking(false)}
            >
              Not now
            </button>
          </div>
        </div>
      )}
    </>
  );
}

/** Settings → Privacy: the AI features allowed on this device, each with Turn off. */
export function AiConsentSettings() {
  const [, force] = useState(0);
  useEffect(() => onConsentChange(() => force((n) => n + 1)), []);
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const features = Object.keys(CONSENT_FEATURES) as ConsentFeature[];
  return (
    <div>
      <p className="text-sm font-semibold">AI features</p>
      <p className="mt-0.5 text-xs text-muted-foreground">
        Each AI feature asks before it sends anything. Your choice is kept on this device only.
      </p>
      <ul className="mt-2 divide-y divide-border">
        {features.map((f) => {
          const on = ready && hasConsent(f);
          return (
            <li key={f} className="flex min-h-11 items-center justify-between gap-3 py-1.5">
              <span className="min-w-0 text-sm">
                {CONSENT_FEATURES[f].name}
                <span className="block text-xs text-muted-foreground">
                  {on ? `Allowed — sends to ${CONSENT_FEATURES[f].to}` : "Asks first"}
                </span>
              </span>
              {on && (
                <button
                  type="button"
                  className="min-h-11 shrink-0 rounded-lg bg-muted px-3 text-sm font-semibold"
                  onClick={() => withdrawConsent(f)}
                >
                  Turn off
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
