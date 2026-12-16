import { useEffect, useState } from "react";
import { ClipboardPaste, ChevronDown } from "lucide-react";
import { parsePastedAdvert, type PastedAdvert } from "@/lib/advertPaste";
import { clearPendingAdvert, readPendingAdvert } from "@/lib/pendingAdvert";

/**
 * "Already posted it somewhere else?" — the member pastes their own advert
 * and the form fills itself. Runs on the device only; nothing is sent.
 */
export function PasteAdvertBox({ onFill }: { onFill: (advert: PastedAdvert) => void }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [fromEarlier, setFromEarlier] = useState(false);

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
            {fromEarlier ? "Your advert is ready" : "Posted it somewhere else?"}
          </span>
          <span className="block text-xs text-muted-foreground">
            {fromEarlier
              ? "Tap Fill in for me to use it"
              : "Paste your advert and we'll fill this in"}
          </span>
        </span>
        <ChevronDown
          className={`size-4 shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && (
        <div className="space-y-2 px-3 pb-3">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={5}
            maxLength={5000}
            placeholder="Paste the text from your Facebook or other advert…"
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
          />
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
              disabled={!text.trim()}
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
