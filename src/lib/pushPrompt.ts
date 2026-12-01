export function shouldOfferPush(input: {
  signedIn: boolean;
  onboarded: boolean;
  available: boolean;
  supported: boolean;
  needsInstall: boolean;
  enabled: boolean;
  dismissed: boolean;
  permission: NotificationPermission;
}): boolean {
  return input.signedIn && input.onboarded && input.available &&
    (input.supported || input.needsInstall) && !input.enabled &&
    !input.dismissed && input.permission !== "denied";
}

export function pushPromptDismissalKey(userId: string): string {
  return `revmate:push-prompt-dismissed:${userId}`;
}