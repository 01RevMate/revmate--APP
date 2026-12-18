import { useState } from "react";
import { ChevronDown, ClipboardPaste, Link2Off, ShieldCheck } from "lucide-react";
import { isLinkOnly, parsePastedAdvert } from "@/lib/advertPaste";
import { PENDING_ADVERT_MAX } from "@/lib/pendingAdvert";
import { FUEL_LABELS, TRANSMISSION_LABELS } from "@/lib/vehicleSpecs";

/**
 * Optional shortcut on the share links: paste the words of an advert you've
 * already written (e.g. on Facebook) and the sell form fills itself in later.
 * Nothing is fetched from the link and nothing is posted from here.
 */
export function AdvertTextBox({
  text,
  onText,
  textRef,
  placeholder,
}: {
  text: string;
  onText: (text: string) => void;
  textRef?: React.Ref<HTMLTextAreaElement>;
  placeholder: string;
}) {
  const [open, setOpen] = useState(false);
  const shown = open || !!text.trim();
  const linkOnly = isLinkOnly(text);
  const found = text.trim() && !linkOnly ? parsePastedAdvert(text) : null;
  const chips = found
    ? [
        found.price != null ? `£${found.price.toLocaleString("en-GB")}` : null,
        found.mileage != null ? `${found.mileage.toLocaleString("en-GB")} miles` : null,
        found.fuel_type ? FUEL_LABELS[found.fuel_type as keyof typeof FUEL_LABELS] : null,
        found.transmission
          ? TRANSMISSION_LABELS[found.transmission as keyof typeof TRANSMISSION_LABELS]
          : null,
      ].filter((c): c is string => !!c)
    : [];

  return (
    <div className="rounded-2xl bg-black/[0.04] dark:bg-white/[0.06]">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={shown}
        aria-controls="advert-text"
        className="flex min-h-12 w-full items-center gap-3 px-3.5 py-2 text-left"
      >
        <ClipboardPaste className="size-5 shrink-0 text-muted-foreground" aria-hidden />
        <span className="flex-1">
          <span className="block text-sm font-semibold">Use text from an existing advert</span>
          <span className="block text-xs text-muted-foreground">Optional shortcut</span>
        </span>
        <ChevronDown
          className={`size-4 shrink-0 text-muted-foreground transition-transform ${shown ? "rotate-180" : ""}`}
        />
      </button>
      {/* Kept in the page while closed so a paste during loading isn't lost. */}
      <div id="advert-text" hidden={!shown} className="px-3.5 pb-3.5">
        <label htmlFor="advert-text-box" className="block text-sm font-semibold">
          Paste your advert description
        </label>
        <p id="advert-text-hint" className="mt-0.5 text-xs text-muted-foreground">
          Paste the text, not the Facebook link.
        </p>
        <textarea
          id="advert-text-box"
          ref={textRef}
          value={text}
          onChange={(e) => onText(e.target.value)}
          rows={5}
          maxLength={PENDING_ADVERT_MAX}
          aria-describedby="advert-text-hint"
          placeholder={placeholder}
          className="mt-2 w-full rounded-xl border border-input bg-background px-3 py-2.5 text-[16px] sm:text-sm"
        />
        {linkOnly && (
          <div
            role="status"
            className="mt-2 flex items-start gap-2 rounded-xl bg-amber-500/10 p-3 text-sm leading-snug"
          >
            <Link2Off className="mt-0.5 size-4 shrink-0 text-amber-600" aria-hidden />
            <span>
              That's a link, and RevMate can't open Facebook adverts. Open your advert, copy its
              words and paste them here. Or{" "}
              <button
                type="button"
                onClick={() => onText("")}
                className="font-semibold underline underline-offset-2"
              >
                clear it
              </button>{" "}
              and tap Start a listing to write it fresh.
            </span>
          </div>
        )}
        {chips.length > 0 && (
          <div className="mt-2" aria-live="polite">
            <p className="text-xs text-muted-foreground">We found (you can change these later)</p>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {chips.map((c) => (
                <span key={c} className="rounded-full bg-background px-3 py-1 text-xs font-medium">
                  {c}
                </span>
              ))}
            </div>
          </div>
        )}
        {found && found.removedContacts > 0 && (
          <p className="mt-2 flex items-start gap-1.5 text-xs text-muted-foreground">
            <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-emerald-500" />
            We'll leave out your phone number and email.
          </p>
        )}
      </div>
    </div>
  );
}
