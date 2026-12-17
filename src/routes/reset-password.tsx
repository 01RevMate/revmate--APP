import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { BrandLogo } from "@/components/BrandLogo";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { PasswordFields } from "@/components/PasswordFields";
import {
  BREACHED_MESSAGE,
  friendlyPasswordError,
  passwordSeenInLeak,
  passwordsReady,
} from "@/lib/passwordCheck";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { name: "robots", content: "noindex, nofollow" },
      { title: "Choose a new password — RevMate" },
      { name: "description", content: "Choose a new password for your RevMate account." },
      { property: "og:title", content: "Choose a new password — RevMate" },
      { property: "og:description", content: "Choose a new password for your RevMate account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [passwordNote, setPasswordNote] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [checking, setChecking] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const hashType = new URLSearchParams(window.location.hash.slice(1)).get("type");
    let active = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setReady(hashType === "recovery" || Boolean(data.session));
      setChecking(false);
    });

    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") {
        setReady(true);
        setChecking(false);
      }
    });

    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!passwordsReady(password, confirmation)) return;
    setSaving(true);
    if (await passwordSeenInLeak(password)) {
      setSaving(false);
      setPasswordNote(BREACHED_MESSAGE);
      return;
    }
    const { error } = await supabase.auth.updateUser({ password });
    setSaving(false);
    if (error) {
      const passwordError = friendlyPasswordError(error.message);
      if (passwordError) setPasswordNote(passwordError);
      else toast.error(error.message);
      return;
    }
    toast.success("Password updated");
    navigate({ to: "/login", replace: true });
  }

  return (
    <main className="mx-auto max-w-sm px-4 py-10">
      <Link to="/" aria-label="RevMate home" className="mx-auto block w-fit">
        <BrandLogo className="h-24 w-48" />
      </Link>
      <h1 className="mt-6 text-2xl font-semibold tracking-tight">Choose a new password</h1>
      {checking ? (
        <p className="mt-4 text-sm text-muted-foreground">Checking your reset link…</p>
      ) : !ready ? (
        <div className="mt-4 space-y-4">
          <p className="text-sm text-muted-foreground">
            This reset link is invalid or has expired.
          </p>
          <Link to="/forgot-password" className="text-sm font-medium underline underline-offset-4">
            Request another link
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <PasswordFields
            label="New password"
            password={password}
            confirm={confirmation}
            onPassword={(value) => {
              setPassword(value);
              setPasswordNote(null);
            }}
            onConfirm={setConfirmation}
            serverIssue={passwordNote}
            inputClassName="w-full rounded-md border border-input bg-background px-3 py-2.5 text-sm"
          />
          <Button
            type="submit"
            disabled={saving || !passwordsReady(password, confirmation) || !!passwordNote}
            className="w-full"
          >
            {saving ? "Updating…" : "Update password"}
          </Button>
        </form>
      )}
    </main>
  );
}
