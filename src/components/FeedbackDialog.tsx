import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { MessageSquareHeart } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/useAuth";
import { FEEDBACK_KINDS, sendFeedback, type FeedbackKind } from "@/lib/launch";

/** Send a bug or idea straight to the RevMate team. */
export function FeedbackDialog({
  open,
  onOpenChange,
  purpose,
  resourceTitle,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  purpose?: "resource" | "collaboration" | "correction";
  resourceTitle?: string;
}) {
  const { user } = useAuth();
  const [kind, setKind] = useState<FeedbackKind>(purpose === "collaboration" ? "other" : purpose === "correction" ? "bug" : "idea");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const context = purpose ? (purpose === "collaboration" ? "Developer collaboration enquiry" : purpose === "correction" ? "Tech resource correction" : "Tech resource suggestion") + (resourceTitle ? ": " + resourceTitle : "") : "";
  const limit = 2000 - (context ? context.length + 2 : 0);
  const title = purpose === "collaboration" ? "Work with RevMate" : purpose === "correction" ? "Report resource information" : purpose === "resource" ? "Suggest a resource" : "Send feedback";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (sending || message.trim().length < 3 || message.length > limit) return;
    setSending(true);
    try {
      await sendFeedback(kind, context ? context + "\n\n" + message.trim() : message, window.location.pathname);
      toast.success("Thanks! We read every message.");
      setMessage("");
      setKind(purpose === "collaboration" ? "other" : purpose === "correction" ? "bug" : "idea");
      onOpenChange(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't send that. Try again.");
    } finally {
      setSending(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={purpose ? "max-w-md max-h-[85dvh] overflow-y-auto bg-card dark:bg-card" : "max-w-md"}>
        <DialogTitle className={purpose ? "flex items-center gap-2 pr-8" : "flex items-center gap-2"}>
          <MessageSquareHeart className="size-5 text-primary" /> {title}
        </DialogTitle>
        <DialogDescription>
          {purpose === "collaboration" ? "Tell the RevMate team who you are, your official project link, and how we could promote each other or help owners. This is a private enquiry, not an agreed partnership." : purpose === "correction" ? "Tell us what changed and include an official source if you can." : purpose === "resource" ? "Tell us the project name, official source and what it helps car owners do." : "Found a bug or got an idea? It goes straight to the people building RevMate."}
        </DialogDescription>

        {user ? (
          <form onSubmit={submit} className="space-y-3">
            {!purpose && <div role="radiogroup" aria-label="Type" className="flex flex-wrap gap-2">
              {FEEDBACK_KINDS.map((k) => (
                <button
                  key={k.value}
                  type="button"
                  role="radio"
                  aria-checked={kind === k.value}
                  onClick={() => setKind(k.value)}
                  className={`rounded-full px-3 py-1.5 text-sm font-semibold ${
                    kind === k.value
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {k.label}
                </button>
              ))}
            </div>}
            <Textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              maxLength={limit}
              rows={5}
              placeholder={
                purpose === "collaboration" ? "Project / company, official link, proposed collaboration…" : purpose === "resource" ? "Project and official link…" : kind === "bug"
                  ? "What happened, and what did you expect?"
                  : "Tell us what you'd like to see…"
              }
              aria-label="Your feedback"
              autoFocus
            />
            <Button
              type="submit"
              className="w-full"
              disabled={sending || message.trim().length < 3}
            >
              {sending ? "Sending…" : "Send"}
            </Button>
          </form>
        ) : (
          <Button asChild className="w-full">
            <Link to="/login" search={purpose ? { redirect: "/tech" } : {}} onClick={() => onOpenChange(false)}>
              Log in to send feedback
            </Link>
          </Button>
        )}
      </DialogContent>
    </Dialog>
  );
}
