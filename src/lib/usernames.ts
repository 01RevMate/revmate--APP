export function normalizeUsername(input: string): string {
  const trimmed = input.trim();
  const withoutLeadingAt = trimmed.replace(/^@+/, "");
  return withoutLeadingAt ? `@${withoutLeadingAt}` : "";
}

export function displayUsername(input: string | null | undefined, fallback = "Unknown"): string {
  if (!input?.trim()) return fallback;
  return normalizeUsername(input);
}

export function displayUsernameWithoutAt(
  input: string | null | undefined,
  fallback = "Unknown",
): string {
  if (!input?.trim()) return fallback;
  return normalizeUsername(input).replace(/^@/, "");
}

export function usernameLookupCandidates(input: string): string[] {
  const trimmed = input.trim();
  const normalized = normalizeUsername(trimmed);
  const legacy = trimmed.replace(/^@+/, "");
  return Array.from(new Set([trimmed, normalized, legacy].filter(Boolean)));
}

/** A starting username from the email's first part ("dan.m3+x@…" → "dan.m3"), shown for them to keep or change. */
export function suggestUsername(email: string): string {
  const local = email.trim().split("@")[0]?.split("+")[0] ?? "";
  const clean = local.toLowerCase().replace(/[^a-z0-9_.]/g, "").replace(/\.{2,}/g, ".").replace(/^\.+|\.+$/g, "").slice(0, 24);
  return clean.length >= 3 ? clean : "";
}
