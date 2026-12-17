import { useEffect } from "react";
import { useRouter } from "@tanstack/react-router";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import {
  googleErrorToast,
  googleSignInPending,
  parseOAuthReturn,
  takeAfterGoogle,
} from "@/lib/googleSignIn";

/** Removes sign-in details from the address bar so they're never shared or bookmarked. */
function cleanAddress() {
  const url = new URL(window.location.href);
  for (const k of [
    "access_token",
    "refresh_token",
    "error",
    "error_description",
    "error_code",
    "state",
    "code",
  ]) {
    url.searchParams.delete(k);
  }
  window.history.replaceState(window.history.state, "", url.pathname + url.search);
}

/**
 * Coming back from Google: finishes the sign-in if the details are on the
 * address, explains any error, then sends them on to what they were doing
 * (e.g. their advert).
 */
export function AfterGoogleSignIn() {
  const { user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!googleSignInPending()) return;
    const back = parseOAuthReturn(window.location.hash, window.location.search);
    if (!back) return;
    if (back.kind === "tokens") {
      void supabase.auth
        .setSession({ access_token: back.access_token, refresh_token: back.refresh_token })
        .then(({ error }) => {
          cleanAddress();
          if (error) {
            takeAfterGoogle();
            {
              const t = googleErrorToast(error.message, "session");
              toast.error(t.message, { description: t.description, duration: 15000 });
            }
          }
        });
    } else {
      cleanAddress();
      takeAfterGoogle();
      {
        const t = googleErrorToast(back.message, "return");
        toast.error(t.message, { description: t.description, duration: 15000 });
      }
    }
  }, []);

  useEffect(() => {
    if (!user || !googleSignInPending()) return;
    const next = takeAfterGoogle();
    if (next && next !== window.location.pathname + window.location.search) {
      router.history.push(next);
    }
  }, [user, router]);

  return null;
}
