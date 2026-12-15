import { Check, Plus } from "lucide-react";
import { SERVICE_SUGGESTIONS } from "@/lib/businessSetup";

/** Suggested services for this kind of business, tapped on or off; the list stays editable as text. */
export function ServiceChips({
  category,
  value,
  onChange,
}: {
  category: string;
  /** Comma-separated services. */
  value: string;
  onChange: (next: string) => void;
}) {
  const suggestions = SERVICE_SUGGESTIONS[category];
  if (!suggestions) return null;
  const current = value
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const has = (s: string) => current.some((c) => c.toLowerCase() === s.toLowerCase());
  const toggle = (s: string) =>
    onChange(
      (has(s) ? current.filter((c) => c.toLowerCase() !== s.toLowerCase()) : [...current, s]).join(
        ", ",
      ),
    );
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label="Suggested services">
      {suggestions.map((s) => (
        <button
          key={s}
          type="button"
          aria-pressed={has(s)}
          onClick={() => toggle(s)}
          className={`inline-flex min-h-9 items-center gap-1 rounded-full border px-3 text-xs font-semibold ${has(s) ? "border-primary bg-primary text-primary-foreground" : "border-input bg-background hover:bg-accent"}`}
        >
          {has(s) ? (
            <Check className="size-3.5" aria-hidden />
          ) : (
            <Plus className="size-3.5" aria-hidden />
          )}
          {s}
        </button>
      ))}
    </div>
  );
}
