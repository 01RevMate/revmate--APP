import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { ChevronRight, Eye, EyeOff, KeyRound, Loader2, Trash2 } from "lucide-react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { GoogleSignInButton } from "@/components/GoogleSignInButton";
import {
  hasPassword,
  isIdentityError,
  isReauthError,
  markDeleteReauth,
  signedInRecently,
  takeDeleteReauth,
} from "@/lib/reauth";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { PasswordFields } from "@/components/PasswordFields";
import { deleteMyAccount, useAccountConsents } from "@/lib/legal";
import {
  BREACHED_MESSAGE,
  friendlyPasswordError,
  passwordSeenInLeak,
  passwordsReady,
} from "@/lib/passwordCheck";

const FIELD =
  "w-full rounded-xl border border-input bg-background px-3 py-2.5 text-[16px] sm:text-sm";

/** Checks the password they use now, so a borrowed unlocked phone can't change things. */
async function passwordIsRight(email: string, password: string): Promise<boolean> {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  return !error;
}

function CurrentPassword({
  value,
  onChange,
  label = "Current password",
}: {
  value: string;
  onChange: (value: string) => void;
  label?: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium">{label}</span>
      <span className="relative block">
        <input
          type={show ? "text" : "password"}
          autoComplete="current-password"
          required
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={`${FIELD} pr-11`}
        />
        <button
          type="button"
          onClick={() => setShow((v) => !v)}
          aria-label={show ? "Hide password" : "Show password"}
          aria-pressed={show}
          className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-muted-foreground"
        >
          {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </span>
    </label>
  );
}

function Row({
  icon: Icon,
  title,
  blurb,
  danger,
  onClick,
}: {
  icon: typeof KeyRound;
  title: string;
  blurb: string;
  danger?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-3 rounded-2xl bg-muted/50 px-3 py-3 text-left transition-colors hover:bg-muted dark:bg-white/[0.06]"
    >
      <span
        className={`flex size-9 shrink-0 items-center justify-center rounded-full ${
          danger ? "bg-destructive/10 text-destructive" : "bg-primary/10 text-primary"
        }`}
      >
        <Icon className="size-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className={`block font-semibold leading-tight ${danger ? "text-destructive" : ""}`}>
          {title}
        </span>
        <span className="block text-sm text-muted-foreground">{blurb}</span>
      </span>
      <ChevronRight className="size-5 shrink-0 text-muted-foreground" />
    </button>
  );
}

export function ChangePasswordRow({ email }: { email: string | undefined }) {
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [note, setNote] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function reset(next: boolean) {
    setOpen(next);
    if (!next) {
      setCurrent("");
      setPassword("");
      setConfirm("");
      setNote(null);
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!email || !current || !passwordsReady(password, confirm)) return;
    if (current === password) {
      setNote("Your new password needs to be different from your current one.");
      return;
    }
    setSaving(true);
    try {
      if (!(await passwordIsRight(email, current))) {
        toast.error("Your current password isn't right.");
        return;
      }
      if (await passwordSeenInLeak(password)) {
        setNote(BREACHED_MESSAGE);
        return;
      }
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        const friendly = friendlyPasswordError(error.message);
        if (friendly) setNote(friendly);
        else toast.error(error.message);
        return;
      }
      toast.success("Password changed. Use your new one next time you log in.");
      reset(false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Row
        icon={KeyRound}
        title="Change password"
        blurb="Check your current one, then pick a new one"
        onClick={() => setOpen(true)}
      />
      <Dialog open={open} onOpenChange={reset}>
        <DialogContent variant="sheet" className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Change password</DialogTitle>
            <DialogDescription>Tap the eye to see what you've typed.</DialogDescription>
          </DialogHeader>
          <form onSubmit={save} className="space-y-4">
            <CurrentPassword value={current} onChange={setCurrent} />
            <PasswordFields
              label="New password"
              password={password}
              confirm={confirm}
              onPassword={(value) => {
                setPassword(value);
                setNote(null);
              }}
              onConfirm={setConfirm}
              serverIssue={note}
              inputClassName={FIELD}
            />
            <button
              type="submit"
              disabled={saving || !current || !passwordsReady(password, confirm) || !!note}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-primary text-[15px] font-semibold text-primary-foreground disabled:opacity-50"
            >
              {saving && <Loader2 className="size-4 animate-spin" />}
              Change password
            </button>
            <p className="text-center text-sm">
              <Link to="/forgot-password" className="font-medium text-primary">
                Forgotten your current password?
              </Link>
            </p>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function DeleteAccountRow({
  email,
  user,
  confirmReturn = false,
  onConfirmReturnSeen,
}: {
  email: string | undefined;
  user: Pick<User, "id" | "app_metadata" | "identities"> | null;
  /** Back from "Confirm with Google" (settings?section=account&confirm=delete). */
  confirmReturn?: boolean;
  onConfirmReturnSeen?: () => void;
}) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { available } = useAccountConsents();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [typed, setTyped] = useState("");
  const [deleting, setDeleting] = useState(false);
  // Google-only members: has this session just been confirmed with Google?
  const [fresh, setFresh] = useState(false);
  const usesPassword = hasPassword(user);
  const ready = (usesPassword ? !!password : fresh) && typed.trim().toUpperCase() === "DELETE";

  async function checkFresh() {
    const { data } = await supabase.auth.getSession();
    setFresh(signedInRecently(data.session?.access_token));
  }

  // Back from Google: reopen the dialog, but only for the person who asked.
  useEffect(() => {
    if (!confirmReturn || !user) return;
    const asked = takeDeleteReauth();
    onConfirmReturnSeen?.();
    if (asked === null) return;
    if (asked !== user.id) {
      toast.error(
        "You came back signed in to a different Google account, so nothing was deleted. Check which account you're using.",
        { duration: 12000 },
      );
      return;
    }
    void checkFresh().then(() => setOpen(true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [confirmReturn, user?.id]);

  if (!available) return null;

  function reset(next: boolean) {
    setOpen(next);
    if (next && !usesPassword) void checkFresh();
    if (!next) {
      setPassword("");
      setTyped("");
    }
  }

  async function remove(e: React.FormEvent) {
    e.preventDefault();
    if (!ready || !user) return;
    setDeleting(true);
    try {
      if (usesPassword) {
        // Signing in with the password is the fresh sign-in the server asks for.
        if (!email || !(await passwordIsRight(email, password))) {
          toast.error("That password isn't right.");
          return;
        }
      }
      await deleteMyAccount(user.id);
      await supabase.auth.signOut();
      queryClient.clear();
      toast.success("Your account and data have been deleted.");
      navigate({ to: "/" });
    } catch (err) {
      // Supabase returns plain error objects (not Error instances) for RPC refusals.
      const message =
        typeof (err as { message?: unknown })?.message === "string"
          ? (err as { message: string }).message
          : "";
      if (isIdentityError(message)) {
        toast.error(
          "You're signed in to a different account, so nothing was deleted. Check which account you're using.",
          { duration: 12000 },
        );
      } else if (isReauthError(message)) {
        setFresh(false);
        toast.error(
          usesPassword
            ? "Please enter your password again, then delete."
            : "Please confirm with Google again, then delete. It's only valid for a few minutes.",
        );
      } else if (message.startsWith("DELETE_UNAVAILABLE")) {
        toast.error(message.replace("DELETE_UNAVAILABLE: ", ""), { duration: 12000 });
      } else {
        toast.error(message || "Couldn't delete your account.");
      }
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <Row
        icon={Trash2}
        title="Delete account"
        blurb="Remove your account and data for good"
        danger
        onClick={() => setOpen(true)}
      />
      <Dialog open={open} onOpenChange={reset}>
        <DialogContent variant="sheet" className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete your account?</DialogTitle>
            <DialogDescription>This can't be undone.</DialogDescription>
          </DialogHeader>
          <div className="rounded-2xl bg-muted/50 p-4 text-sm dark:bg-white/[0.06]">
            <p className="font-medium">This permanently removes:</p>
            <ul className="mt-1.5 list-disc space-y-0.5 pl-5 text-muted-foreground">
              <li>Your account and profile</li>
              <li>Your garage and car photos</li>
              <li>Your posts, comments and adverts</li>
              <li>Messages you sent</li>
            </ul>
            <p className="mt-2 text-muted-foreground">
              Groups you own pass to your longest-standing member. Want a copy first? Use Download
              my data in{" "}
              <Link
                to="/settings"
                search={{ section: "privacy" }}
                onClick={() => reset(false)}
                className="font-medium text-primary"
              >
                Privacy &amp; your data
              </Link>
              .
            </p>
          </div>
          <form onSubmit={remove} className="space-y-4">
            {usesPassword ? (
              <CurrentPassword label="Your password" value={password} onChange={setPassword} />
            ) : fresh ? (
              <p className="rounded-xl bg-emerald-500/10 px-3 py-2.5 text-sm text-emerald-700 dark:text-emerald-300">
                Confirmed with Google. You can delete for the next few minutes.
              </p>
            ) : (
              <div className="space-y-2">
                <p className="text-sm">
                  You sign in with Google, so confirm it&apos;s you with Google first. You&apos;ll
                  come straight back here.
                </p>
                <div onClickCapture={() => user && markDeleteReauth(user.id)}>
                  <GoogleSignInButton
                    redirect="/settings?section=account&confirm=delete"
                    onSignedIn={() => void checkFresh()}
                  />
                </div>
              </div>
            )}
            <label className="block space-y-1.5">
              <span className="text-sm font-medium">Type DELETE to confirm</span>
              <input
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                autoCapitalize="characters"
                autoComplete="off"
                className={FIELD}
              />
            </label>
            <button
              type="submit"
              disabled={deleting || !ready}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-destructive text-[15px] font-semibold text-destructive-foreground disabled:opacity-50"
            >
              {deleting && <Loader2 className="size-4 animate-spin" />}
              Delete my account for good
            </button>
            <button
              type="button"
              onClick={() => reset(false)}
              className="min-h-11 w-full rounded-full text-sm font-semibold text-primary"
            >
              Keep my account
            </button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
