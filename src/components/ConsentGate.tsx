import { useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { acceptTerms, MIN_AGE, TERMS_VERSION, useAccountConsents } from "@/lib/legal";

/**
 * Asks signed-in people for anything sign-up didn't collect: agreement to the
 * current Terms and Privacy Policy, with a tick that they are 18 or over
 * (Google sign-ups, and whenever TERMS_VERSION changes). Asks nothing else.
 * Stays out of the way on the legal pages so they can be read first.
 */
export function ConsentGate() {
  const { user } = useAuth();
  const { available, consents, isLoading } = useAccountConsents();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const queryClient = useQueryClient();
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [agreePrivacy, setAgreePrivacy] = useState(false);
  const [marketingChoice, setMarketing] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);

  const marketing = marketingChoice ?? consents?.marketing_opt_in ?? false;
  const needsTerms = consents?.terms_version !== TERMS_VERSION;
  const onLegalPage = /^\/(legal\/|community-standards)/.test(pathname);
  const open =
    !!user && !isLoading && !!available && needsTerms && !onLegalPage;
  if (!open) return null;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!agreeTerms || !agreePrivacy) return;
    setSaving(true);
    try {
      await acceptTerms({ marketing });
      await queryClient.invalidateQueries({ queryKey: ["account-consents"] });
      toast.success("Thanks — you're all set.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't save. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open>
      <DialogContent
        className="max-h-[90vh] overflow-y-auto sm:max-w-md [&>button]:hidden"
        onEscapeKeyDown={(e) => e.preventDefault()}
        onPointerDownOutside={(e) => e.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle>{consents ? "We've updated our terms" : "One last thing"}</DialogTitle>
          <DialogDescription>
            {consents
              ? "Please review and agree to keep using RevMate."
              : "Please agree to how RevMate works to finish joining."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={save} className="space-y-4">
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
              , and I confirm I'm {MIN_AGE} or over.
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
              and understand how RevMate uses my information.
            </span>
          </label>
          <label className="flex items-start gap-3 text-sm text-muted-foreground">
            <input
              type="checkbox"
              checked={marketing}
              onChange={(e) => setMarketing(e.target.checked)}
              className="mt-0.5 size-5 shrink-0 accent-primary"
            />
            Optional: email me RevMate news, new features and offers.
          </label>
          <Button
            type="submit"
            className="w-full"
            disabled={saving || !agreeTerms || !agreePrivacy}
          >
            {saving ? "Saving…" : "Agree and continue"}
          </Button>
          <button
            type="button"
            onClick={() => void supabase.auth.signOut()}
            className="w-full text-center text-xs text-muted-foreground underline"
          >
            Log out instead
          </button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
