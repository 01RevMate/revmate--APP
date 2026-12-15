import { useSyncExternalStore } from "react";
import { GUEST_BANNER_CLOSED_KEY, GUEST_WELCOME_SEEN_KEY } from "@/lib/guestWelcome";

const CHANGE_EVENT = "revmate:guestWelcomeChange";
// Fallbacks when storage is blocked, so choices still hold for this visit.
let memorySeen = false;
let memoryBannerClosed = false;

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

function readSeen(): boolean {
  try {
    if (localStorage.getItem(GUEST_WELCOME_SEEN_KEY)) return true;
  } catch {
    // fall through
  }
  return memorySeen;
}

function readBannerClosed(): boolean {
  try {
    if (sessionStorage.getItem(GUEST_BANNER_CLOSED_KEY)) return true;
  } catch {
    // fall through
  }
  return memoryBannerClosed;
}

/** Remembered on this device: the visitor chose to look around as a guest. */
export function dismissGuestWelcome() {
  memorySeen = true;
  try {
    localStorage.setItem(GUEST_WELCOME_SEEN_KEY, "1");
  } catch {
    // memorySeen keeps it for this visit.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/** Remembered for this visit only, so the invitation returns next time. */
export function closeGuestBanner() {
  memoryBannerClosed = true;
  try {
    sessionStorage.setItem(GUEST_BANNER_CLOSED_KEY, "1");
  } catch {
    // memoryBannerClosed keeps it for this visit.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function useGuestWelcomeDismissed(): boolean {
  return useSyncExternalStore(subscribe, readSeen, () => false);
}

export function useGuestBannerClosed(): boolean {
  return useSyncExternalStore(subscribe, readBannerClosed, () => false);
}
