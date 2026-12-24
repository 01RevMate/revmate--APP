// Entry for the inline <head> script (built by scripts/build-auth-guard.mjs).
import { runAuthLinkGuard } from "./authLinkGuard";

try {
  runAuthLinkGuard(window);
} catch {
  // Fail closed: if anything goes wrong, sign-in tokens never stay on the address.
  if (/(access|refresh)_token=/.test(location.search + location.hash))
    history.replaceState(history.state, "", location.pathname);
}
