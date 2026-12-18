import { useEffect, useState } from "react";
import { ClipboardPaste, ChevronDown, Link2Off } from "lucide-react";
import { isLinkOnly, parsePastedAdvert, type PastedAdvert } from "@/lib/advertPaste";
import { clearPendingAdvert, readPendingAdvert } from "@/lib/pendingAdvert";

/**
 * "Already posted it somewhere else?" — the member pastes their own advert
 * and the form fills itself. Runs on the device only; nothing is sent.
 */
export function PasteAdvertBox({ onFill }: { onFill: (advert: PastedAdvert) => void }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [fromEarlier, setFromEarlier] = useState(false);
  const linkOnly = isLinkOnly(text);

  // An advert pasted on /sell-free before joining: open it ready to use.
  useEffect(() => {
    const pending = readPendingAdvert();
    if (pending) {
      setText(pending);
      setOpen(true);
      setFromEarlier(true);
    }
  }, []);

  async function pasteFromClipboard() {
    try {
      const clip = await navigator.clipboard.readText();
      if (clip) setText(clip);
    } catch {
      // Clipboard access refused — they can still long-press and paste.
    }
  }

  return (
    <div className="rounded-xl bg-muted/60">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex min-h-12 w-full items-center gap-3 px-3 py-2 text-left"
      >
        <span className="app-icon flex size-9 shrink-0 items-center justify-center rounded-full bg-blue-500 text-white">
          <ClipboardPaste className="size-4" />
        </span>
        <span className="flex-1">
          <span className="block text-sm font-semibold">
            {fromEarlier ? "Your advert text is ready" : "Use text from an existing advert"}
          </span>
          <span className="block text-xs text-muted-foreground">
            {fromEarlier
              ? "Tap Fill in for me to use it"
              : "Optional: paste it and we'll fill this in"}
          </span>
        </span>
        <ChevronDown
          className={`size-4 shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && (
        <div className="space-y-2 px-3 pb-3">
          <label htmlFor="paste-advert" className="block text-sm font-semibold">
            Paste your advert description
          </label>
          <p id="paste-advert-hint" className="-mt-1 text-xs text-muted-foreground">
            Paste the text, not the Facebook link.
          </p>
          <textarea
            id="paste-advert"
            aria-describedby="paste-advert-hint"
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={5}
            maxLength={5000}
            placeholder="e.g. 2015 Ford Fiesta ST-2, £7,250 ono, 68k miles…"
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
          />
          {linkOnly && (
            <p
              role="status"
              className="flex items-start gap-2 rounded-lg bg-amber-500/10 p-2.5 text-sm leading-snug"
            >
              <Link2Off className="mt-0.5 size-4 shrink-0 text-amber-600" aria-hidden />
              That's a link, and RevMate can't open Facebook adverts. Copy the advert's words
              instead, or just fill in the form below yourself.
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            {!text && typeof navigator !== "undefined" && "clipboard" in navigator && (
              <button
                type="button"
                onClick={pasteFromClipboard}
                className="min-h-10 rounded-full border border-input px-4 text-sm font-medium"
              >
                Paste
              </button>
            )}
            <button
              type="button"
              disabled={!text.trim() || linkOnly}
              onClick={() => {
                onFill(parsePastedAdvert(text));
                clearPendingAdvert();
                setFromEarlier(false);
                setOpen(false);
                setText("");
              }}
              className="min-h-10 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-50"
            >
              Fill in for me
            </button>
          </div>
          <p className="text-xs text-muted-foreground">
            Only paste your own advert. Phone numbers and emails are taken out so buyers message you
            safely here.
          </p>
        </div>
      )}
    </div>
  );
}
