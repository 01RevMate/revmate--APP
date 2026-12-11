import { useRouterState } from "@tanstack/react-router";

/** True while someone is adding or managing a business (My business, or a business page in manage mode). */
function useInBusinessSetup(): boolean {
  return useRouterState({
    select: (state) =>
      state.location.pathname === "/businesses/manage" ||
      (state.location.pathname.startsWith("/businesses/") &&
        (state.location.search as { manage?: unknown }).manage === true),
  });
}

/**
 * Holds back pop-ups (welcome, install, notifications, announcements) while a business owner is in
 * the middle of setting up, so they aren't taken away from it. They show again on the next page.
 */
export function DeferDuringBusinessSetup({ children }: { children: React.ReactNode }) {
  return useInBusinessSetup() ? null : <>{children}</>;
}
