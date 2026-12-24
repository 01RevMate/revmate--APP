import { useEffect, useState } from "react";

function useOnline() {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);
  return online;
}

/**
 * For a page that has nothing to show because it couldn't load, so a lost
 * connection never reads as "nothing here". Offline, it says it will load by
 * itself when the connection is back (paused requests resume on their own).
 */
export function LoadProblem({ what, onRetry }: { what: string; onRetry: () => unknown }) {
  const online = useOnline();
  const [trying, setTrying] = useState(false);
  async function retry() {
    setTrying(true);
    try {
      await onRetry();
    } finally {
      setTrying(false);
    }
  }
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col items-center gap-2 bg-background px-6 py-10 text-center"
    >
      <p className="text-lg font-semibold">Couldn&apos;t load {what}</p>
      <p className="text-sm text-muted-foreground">
        {online
          ? "Check your connection and try again."
          : "You're offline. It'll load as soon as you're back online."}
      </p>
      {online && (
        <button
          type="button"
          onClick={() => void retry()}
          disabled={trying}
          aria-busy={trying}
          className="mt-2 min-h-11 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
        >
          {trying ? "Trying…" : "Try again"}
        </button>
      )}
    </div>
  );
}
