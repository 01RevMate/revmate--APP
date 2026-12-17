import { Check, Circle, Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { passwordProblems } from "@/lib/passwordCheck";

/**
 * Password and "type it again" boxes with a show/hide eye and a live checklist,
 * so any problem shows while typing rather than after pressing a button.
 */
export function PasswordFields({
  password,
  confirm,
  onPassword,
  onConfirm,
  serverIssue,
  inputClassName,
  label = "Password",
}: {
  password: string;
  confirm: string;
  onPassword: (value: string) => void;
  onConfirm: (value: string) => void;
  /** A problem found on Next (e.g. found in a data leak). */
  serverIssue?: string | null;
  inputClassName: string;
  label?: string;
}) {
  const [show, setShow] = useState(false);
  const issue = password ? passwordProblems(password) : null;
  const longEnough = password.length >= 8;
  const matches = confirm.length > 0 && confirm === password;
  const mismatch = confirm.length > 0 && !password.startsWith(confirm) && confirm !== password;

  const eye = (
    <button
      type="button"
      onClick={() => setShow((v) => !v)}
      aria-label={show ? "Hide password" : "Show password"}
      aria-pressed={show}
      className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-muted-foreground"
    >
      {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
    </button>
  );

  return (
    <div className="space-y-3">
      <label className="block space-y-1.5">
        <span className="text-sm font-medium">{label}</span>
        <span className="relative block">
          <input
            type={show ? "text" : "password"}
            autoComplete="new-password"
            required
            maxLength={72}
            value={password}
            onChange={(e) => onPassword(e.target.value)}
            aria-invalid={!!(issue || serverIssue) || undefined}
            className={`${inputClassName} pr-11`}
          />
          {eye}
        </span>
      </label>
      <label className="block space-y-1.5">
        <span className="text-sm font-medium">Type it again</span>
        <span className="relative block">
          <input
            type={show ? "text" : "password"}
            autoComplete="new-password"
            required
            maxLength={72}
            value={confirm}
            onChange={(e) => onConfirm(e.target.value)}
            aria-invalid={mismatch || undefined}
            className={`${inputClassName} pr-11`}
          />
          {eye}
        </span>
      </label>
      <ul className="space-y-1 text-xs" aria-live="polite">
        <Rule ok={longEnough && !issue} bad={!!issue}>
          {issue ?? "At least 8 characters. Three random words make a strong one."}
        </Rule>
        <Rule ok={matches} bad={mismatch}>
          {mismatch ? "The two passwords don't match yet" : "Both passwords match"}
        </Rule>
        {serverIssue && (
          <Rule ok={false} bad>
            {serverIssue}
          </Rule>
        )}
      </ul>
    </div>
  );
}

function Rule({ ok, bad, children }: { ok: boolean; bad: boolean; children: React.ReactNode }) {
  return (
    <li
      className={`flex items-start gap-1.5 ${
        bad
          ? "text-destructive"
          : ok
            ? "text-emerald-600 dark:text-emerald-400"
            : "text-muted-foreground"
      }`}
    >
      {ok ? (
        <Check className="mt-px size-3.5 shrink-0" strokeWidth={3} aria-hidden />
      ) : (
        <Circle className="mt-px size-3.5 shrink-0" aria-hidden />
      )}
      <span>{children}</span>
    </li>
  );
}
