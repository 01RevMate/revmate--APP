import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { BrandLogo } from "@/components/BrandLogo";
import { useAuth } from "@/hooks/useAuth";

/**
 * The look of a shared link (like a Facebook group or WhatsApp invite):
 * a cover picture, a title, one line, one button. Nothing else to read.
 */
export function InviteShell({
  cover,
  title,
  tag,
  line,
  proof,
  action,
  note,
  loginRedirect,
  extra,
}: {
  /** Picture at the top: an icon tile or real photos (never the share card, it repeats the words). */
  cover: ReactNode;
  title: string;
  /** Small coloured line under the title, e.g. "#stancesunday". */
  tag?: string | undefined;
  line: string;
  /** Social proof, e.g. "12 cars entered". */
  proof?: ReactNode;
  action: ReactNode;
  /** Tiny line under the button. */
  note?: string | undefined;
  loginRedirect: string;
  /** Below the button, e.g. a strip of real cars. */
  extra?: ReactNode;
}) {
  const { user } = useAuth();
  return (
    <main className="mx-auto flex min-h-[calc(100dvh-4rem)] max-w-sm flex-col px-5 pb-6 pt-[max(env(safe-area-inset-top),1rem)] md:min-h-[80vh]">
      <Link to="/" className="mx-auto mt-2" aria-label="RevMate">
        <BrandLogo className="h-7 w-auto" />
      </Link>
      <div className="flex flex-1 flex-col justify-center py-6">
        <div className="flex justify-center">{cover}</div>
        <h1 className="mt-6 text-center text-[1.75rem] font-extrabold leading-tight tracking-tight">
          {title}
        </h1>
        {tag && <p className="mt-1 text-center font-semibold text-amber-600">{tag}</p>}
        <p className="mt-2 text-center text-muted-foreground">{line}</p>
        {proof && <div className="mt-4 flex justify-center">{proof}</div>}
        <div className="mt-7">{action}</div>
        {note && <p className="mt-2 text-center text-xs text-muted-foreground">{note}</p>}
        {extra}
      </div>
      {!user && (
        <p className="text-center text-sm text-muted-foreground">
          Already on RevMate?{" "}
          <Link
            to="/login"
            search={{ redirect: loginRedirect }}
            className="font-semibold text-foreground underline"
          >
            Log in
          </Link>
        </p>
      )}
    </main>
  );
}

/** A rounded app-icon style tile, like a group's picture on an invite. */
export function InviteIcon({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`flex size-24 items-center justify-center rounded-[1.75rem] shadow-lg ${className}`}
    >
      {children}
    </span>
  );
}

export const INVITE_BUTTON =
  "flex min-h-13 w-full items-center justify-center gap-2 rounded-2xl bg-primary py-3.5 text-lg font-bold text-primary-foreground active:scale-[0.99]";
