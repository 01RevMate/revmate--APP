import { useEffect, useRef } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useProfile } from "@/hooks/useProfile";
import { claimPendingInvite } from "@/lib/invites";
import { saveSignupSourceIfNew } from "@/lib/attribution";

/**
 * After someone joins: credit the friend whose invite link they used, and
 * (for Google sign-ups) save which campaign they came from. Both run once.
 */
export function ClaimInvite() {
  const { user } = useAuth();
  const { data: profile } = useProfile();
  const done = useRef(false);
  useEffect(() => {
    if (!user || !profile || done.current) return;
    done.current = true;
    void claimPendingInvite(profile.username).catch(() => undefined);
    void saveSignupSourceIfNew(profile.created_at).catch(() => undefined);
  }, [user, profile]);
  return null;
}
