import { useEffect } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useAuth } from "@/hooks/useAuth";
import { countVisit, getAttribution } from "@/lib/attribution";
import { cleanInviter, rememberInviter } from "@/lib/invites";
import { PRIMARY_ORIGIN } from "@/lib/siteDomains";

// A member's invite link: revmate.co.uk/i/<username>. One clear button.
export const Route = createFileRoute("/i/$username")({
  head: ({ params }) => {
    const handle = cleanInviter(params.username);
    const title = handle ? `@${handle} invited you to RevMate` : "Join RevMate";
    return {
      meta: [
        { title },
        { name: "robots", content: "noindex, follow" },
        {
          name: "description",
          content: "The free UK car app: buy, sell and swap cars, cheap fuel, meets and more.",
        },
        { property: "og:title", content: title },
        {
          property: "og:description",
          content: "The free UK car app: buy, sell and swap cars, cheap fuel, meets and more.",
        },
        { property: "og:image", content: `${PRIMARY_ORIGIN}/og-sell-free.png` },
      ],
    };
  },
  component: InvitePage,
});

function InvitePage() {
  const { username } = Route.useParams();
  const { user, loading } = useAuth();
  const handle = cleanInviter(username);

  useEffect(() => {
    if (!handle) return;
    rememberInviter(handle);
    countVisit("invite", getAttribution()?.source ?? "direct");
  }, [handle]);

  return (
    <main className="mx-auto flex min-h-[calc(100dvh-9rem)] max-w-sm flex-col items-center justify-center px-6 py-10 text-center">
      <img
        src="/icon-192.png"
        alt=""
        className="size-20 rounded-[1.4rem] bg-neutral-900 shadow-lg"
      />
      <h1 className="mt-6 text-[1.75rem] font-extrabold leading-tight tracking-tight">
        {handle ? (
          <>
            @{handle} invited you
            <br />
            to RevMate
          </>
        ) : (
          "Join RevMate"
        )}
      </h1>
      <p className="mt-3 text-muted-foreground">
        The free UK car app. Buy, sell and swap cars, find cheap fuel and meet other drivers.
      </p>

      {!loading && user ? (
        <Link
          to="/"
          className="mt-8 flex min-h-12 w-full items-center justify-center rounded-2xl bg-primary text-base font-bold text-primary-foreground"
        >
          You're already in. Go to RevMate
        </Link>
      ) : (
        <>
          <Link
            to="/signup"
            className="mt-8 flex min-h-12 w-full items-center justify-center rounded-2xl bg-primary text-base font-bold text-primary-foreground"
          >
            Join free
          </Link>
          <Link
            to="/login"
            className="mt-2 flex min-h-12 w-full items-center justify-center rounded-2xl border border-border bg-background text-base font-semibold"
          >
            Log in
          </Link>
          <Link
            to="/"
            search={{ view: "community" }}
            className="mt-2 flex min-h-12 w-full items-center justify-center rounded-2xl border border-border bg-background text-base font-semibold"
          >
            Continue as guest
          </Link>
        </>
      )}
    </main>
  );
}
