/**
 * For a page that has nothing to show because it couldn't load, so a lost
 * connection never reads as "nothing here".
 */
export function LoadProblem({ what, onRetry }: { what: string; onRetry: () => unknown }) {
  return (
    <div
      role="status"
      className="flex flex-col items-center gap-2 bg-background px-6 py-10 text-center"
    >
      <p className="text-lg font-semibold">Couldn't load {what}</p>
      <p className="text-sm text-muted-foreground">Check your connection and try again.</p>
      <button
        type="button"
        onClick={() => void onRetry()}
        className="mt-2 min-h-11 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
      >
        Try again
      </button>
    </div>
  );
}
