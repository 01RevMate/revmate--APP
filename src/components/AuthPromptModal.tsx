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

export function AuthPromptModal() {
  const { isOpen, reason, redirect: destination, close } = useAuthModal();
  // Bring people straight back to what they were doing once they've joined.
  const here = useRouterState({ select: (state) => state.location.href });
  const redirect = safeRedirect(destination ?? here);
  const search = redirect && redirect !== "/" ? { redirect } : {};

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && close()}>
      <DialogContent variant="sheet" className="sm:max-w-sm">
        <DialogHeader>
          <BrandLogo className="mx-auto mb-2 h-14 w-28" />
          <DialogTitle>Join RevMate</DialogTitle>
          <DialogDescription>{reason ?? "Create a free account to continue."}</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-2.5">
          <GoogleSignInButton redirect={redirect} onSignedIn={close} />
          <Link
            to="/signup"
            search={search}
            onClick={close}
            className="flex h-11 items-center justify-center gap-2.5 rounded-full bg-primary text-[15px] font-semibold text-primary-foreground hover:bg-primary/90"
          >
            <Mail className="size-5" aria-hidden />
            Sign up with email
          </Link>
          <p className="pt-1 text-center text-sm text-muted-foreground">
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
