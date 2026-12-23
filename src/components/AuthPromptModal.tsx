import { Link, useRouterState } from "@tanstack/react-router";
import { safeRedirect } from "@/lib/authRedirect";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useAuthModal } from "@/hooks/useAuthModal";
import { BrandLogo } from "@/components/BrandLogo";
import { GoogleSignInButton } from "@/components/GoogleSignInButton";
import { Mail } from "lucide-react";
import { IN_APP_NAMES, useInAppBrowser } from "@/lib/inAppBrowser";

export function AuthPromptModal() {
  const { isOpen, reason, redirect: destination, close } = useAuthModal();
  // Bring people straight back to what they were doing once they've joined.
  const here = useRouterState({ select: (state) => state.location.href });
  const redirect = safeRedirect(destination ?? here);
  const search = redirect && redirect !== "/" ? { redirect } : {};
  // Google won't sign in inside Facebook, Instagram or TikTok's own browser,
  // so there email comes first and Google sits underneath.
  const inApp = useInAppBrowser();

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && close()}>
      <DialogContent variant="sheet" className="sm:max-w-sm">
        <DialogHeader>
          <BrandLogo className="mx-auto mb-2 h-14 w-28" />
          <DialogTitle>Join RevMate</DialogTitle>
          <DialogDescription>{reason ?? "Create a free account to continue."}</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-2.5">
          <div className={inApp ? "order-2" : undefined}>
            {inApp && (
              <p className="mb-1.5 text-center text-xs text-muted-foreground">
                Google sign-in needs Safari or Chrome, not {IN_APP_NAMES[inApp]}.
              </p>
            )}
            <GoogleSignInButton redirect={redirect} onSignedIn={close} />
          </div>
          <Link
            to="/signup"
            search={search}
            onClick={close}
            className={`flex h-11 items-center justify-center gap-2.5 rounded-full bg-primary text-[15px] font-semibold text-primary-foreground hover:bg-primary/90 ${inApp ? "order-1" : ""}`}
          >
            <Mail className="size-5" aria-hidden />
            Sign up with email
          </Link>
          <p className="order-3 pt-1 text-center text-sm text-muted-foreground">
            Already a member?{" "}
            <Link
              to="/login"
              search={search}
              onClick={close}
              className="font-semibold text-foreground underline underline-offset-2"
            >
              Log in
            </Link>
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
