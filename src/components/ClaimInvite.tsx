import { useEffect, useRef } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useProfile } from "@/hooks/useProfile";
import { claimPendingInvite } from "@/lib/invites";

/** After someone joins from a friend's invite link, credit the friend once. */
export function ClaimInvite() {
  const { user } = useAuth();
  const { data: profile } = useProfile();
  const done = useRef(false);
  useEffect(() => {
    if (!user || !profile || done.current) return;
    done.current = true;
    void claimPendingInvite(profile.username).catch(() => undefined);
  }, [user, profile]);
  return null;
}
