import { useEffect } from "react";
import { useRouter } from "@tanstack/react-router";
import { useAuth } from "@/hooks/useAuth";
import { takeAfterGoogle } from "@/lib/googleSignIn";

/**
 * Coming back from Google lands on the home page; this sends them on to what
 * they were doing (e.g. their advert) once they're signed in.
 */
export function AfterGoogleSignIn() {
  const { user } = useAuth();
  const router = useRouter();
  useEffect(() => {
    if (!user) return;
    const next = takeAfterGoogle();
    if (next && next !== window.location.pathname + window.location.search) {
      router.history.push(next);
    }
  }, [user, router]);
  return null;
}
