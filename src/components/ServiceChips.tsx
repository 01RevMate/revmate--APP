import { useState } from "react";
import { SERVICE_SUGGESTIONS } from "@/lib/businessSetup";
import { Check, Plus, X } from "lucide-react";
import {
  MAX_BUSINESS_SERVICES,
  normaliseService,
  parseBusinessServices,
  suggestServices,
} from "@/lib/businessServiceCatalog";

/** One multi-service editor shared by new businesses and existing profiles. */
export function ServiceChips({
  category,
  value,
  onChange,
}: {
  category: string;
  value: string;
  onChange: (next: string) => void;
}) {
  const [draft, setDraft] = useState("");
  const [limit, setLimit] = useState(false);
  const selected = parseBusinessServices(value);
  const has = (s: string) => selected.some((c) => normaliseService(c) === normaliseService(s));
  const suggestions = suggestServices(category, draft, SERVICE_SUGGESTIONS[category] ?? []);
  const add = (text: string) => {
    const next = parseBusinessServices([...selected, ...parseBusinessServices(text)].join(", "));
    if (next.length > MAX_BUSINESS_SERVICES) {
      setLimit(true);
      return;
    }
    onChange(next.join(", "));
    setDraft("");
    setLimit(false);
  };
  const remove = (s: string) => {
    onChange(selected.filter((c) => normaliseService(c) !== normaliseService(s)).join(", "));
    setLimit(false);
  };
  return (
    <div className="space-y-3" role="group" aria-label="Services you offer">
      <div>
        <p className="text-sm font-semibold">Services you offer</p>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Pick as many as you offer, even outside your main business type. We use these to help
          drivers find you.
        </p>
      </div>
      {selected.length > 0 && (
        <div className="flex flex-wrap gap-1.5" aria-label="Selected services">
          {selected.map((s) => (
            <button
              key={normaliseService(s)}
              type="button"
              onClick={() => remove(s)}
              aria-label={`Remove ${s}`}
              className="inline-flex min-h-9 items-center gap-1 rounded-full bg-primary px-3 text-xs font-semibold text-primary-foreground"
            >
              {s}
              <X className="size-3.5" aria-hidden />
            </button>
          ))}
        </div>
      )}
      <div className="flex gap-2">
        <input
          className="min-w-0 flex-1 rounded-lg border border-input bg-background px-3 py-2 text-sm"
          aria-label="Find or add a service"
          placeholder="Search or add a service, e.g. CarPlay"
          value={draft}
          maxLength={300}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              if (draft.trim()) add(draft);
            }
          }}
        />
        <button
          type="button"
          className="rounded-lg border border-input px-3 text-sm font-medium disabled:opacity-50"
          disabled={!draft.trim()}
          onClick={() => add(draft)}
        >
          Add
        </button>
      </div>
      <div className="flex flex-wrap gap-1.5" aria-label="Suggested services">
        {suggestions.map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={has(s)}
            onClick={() => (has(s) ? remove(s) : add(s))}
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
      {limit && (
        <p role="alert" className="text-xs text-destructive">
          You can add up to {MAX_BUSINESS_SERVICES} services. Remove one to add another.
        </p>
      )}
      <p className="text-xs text-muted-foreground">
        {selected.length}/{MAX_BUSINESS_SERVICES} selected · suggested services help automatic
        matching; custom services can be searched by name.
      </p>
    </div>
  );
}
