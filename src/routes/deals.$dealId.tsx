import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { ArrowLeftRight, Check, MessageCircle, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/useAuth";
import { fetchOrCreateConversation, sendMessage } from "@/lib/messages";
import { allowedActions, cashLabel, fetchDeal, fetchDealRatings, parseCash, rateSwap, respondSwap, STATUS_LABEL, type SwapAction } from "@/lib/swapDeals";
import { compareSwap } from "@/lib/swaps";

export const Route = createFileRoute("/deals/$dealId")({
  head: () => ({ meta: [{ title: "Swap invitation & agreement — RevMate" }, { name: "description", content: "Review a private car swap invitation, discuss it and agree the handover on RevMate." }, { property: "og:title", content: "Swap invitation & agreement — RevMate" }, { property: "og:description", content: "Your private car swap invitation and agreement." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }),
  component: DealPage,
});

const CHECKLIST = ["Both V5C logbooks present and names match", "All keys handed over", "Service history and MOT checked", "History check (HPI or similar) done on both cars", "Any cash paid on the day, in person or by bank transfer once keys are swapped", "Tell DVLA about the change of keeper for both cars"];

function DealPage() {
  const { dealId } = Route.useParams();
  const { user } = useAuth();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { data: d, isLoading } = useQuery({ queryKey: ["swap-deal", dealId], queryFn: () => fetchDeal(dealId), enabled: !!user });
  const { data: ratings } = useQuery({ queryKey: ["swap-ratings", dealId], queryFn: () => fetchDealRatings(dealId), enabled: !!user && d?.status === "completed" });
  const [cash, setCash] = useState("");
  const [meet, setMeet] = useState("");
  const [stars, setStars] = useState(0);
  const [review, setReview] = useState("");
  const [busy, setBusy] = useState(false);

  if (!user) return <p className="p-6 text-center">Sign in to see this swap.</p>;
  if (isLoading) return <p className="p-6 text-center text-muted-foreground">Loading…</p>;
  if (!d) return <p className="p-6 text-center">Swap not found.</p>;

  const me = user.id;
  const isOwner = me === d.owner_id;
  const other = isOwner ? d.proposer : d.owner;
  const proposerName = isOwner ? `@${d.proposer?.username}` : "You";
  const ownerName = isOwner ? "You" : `@${d.owner?.username}`;
  const actions = allowedActions(d, me);
  const myRating = ratings?.find((r) => r.rater_id === me);
  const theirRating = ratings?.find((r) => r.rater_id !== me);
  const refresh = () => Promise.all([qc.invalidateQueries({ queryKey: ["swap-deal", dealId] }), qc.invalidateQueries({ queryKey: ["swap-deals"] }), qc.invalidateQueries({ queryKey: ["swap-ratings", dealId] })]);

  async function act(a: SwapAction, extra: { cash?: number; meet?: string } = {}) {
    setBusy(true);
    try { await respondSwap(dealId, a, extra); await refresh(); toast.success("Updated"); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Something went wrong"); }
    finally { setBusy(false); }
  }
  async function counter() {
    const n = parseCash(cash);
    if (n === null) return void toast.error("Enter pounds. Use minus if the owner adds cash.");
    await act("counter", { cash: n });
  }
  async function message() {
    if (!other || !d || busy) return;
    setBusy(true);
    try {
      const c = await fetchOrCreateConversation(me, other.user_id);
      await sendMessage(c, me, `Let’s discuss this swap: ${d.offered_title} ⇄ ${d.listing?.title ?? "Car"}\n/deals/${dealId}\n#CarSwap`);
      void navigate({ to: "/messages/$username", params: { username: other.username } });
    } catch (e) { toast.error(e instanceof Error ? e.message : "Couldn’t open the conversation."); }
    finally { setBusy(false); }
  }
  async function rate() {
    if (!stars) return void toast.error("Pick some stars.");
    setBusy(true);
    try { await rateSwap(dealId, stars, review); await refresh(); toast.success("Thanks for rating"); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Couldn't save rating"); }
    finally { setBusy(false); }
  }
  const photo = (d.listing?.photos as string[] | null)?.[0];
  const comparison = compareSwap(d.offered_details, d.listing?.description);

  return (
    <div className="mx-auto max-w-2xl space-y-5 px-4 py-6">
      <Link to="/deals" className="text-sm text-muted-foreground">← My swaps</Link>
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-bold">Swap with @{other?.username}</h1>
        <span className="rounded-full bg-muted px-3 py-1 text-xs font-semibold">{STATUS_LABEL[d.status] ?? d.status}</span>
      </div>
      {d.status === "pending" && isOwner && <p className="rounded-md bg-muted p-4 text-sm font-medium">{other?.username} would like to swap with you. Look over their car, then approve, decline or discuss.</p>}

      <div className="grid items-center gap-3 sm:grid-cols-[1fr_auto_1fr]">
        <CarCard label={isOwner ? "They offer" : "You offer"} title={d.offered_title} photo={d.offered_photo} details={d.offered_details} />
        <ArrowLeftRight className="mx-auto size-5 text-muted-foreground" />
        <CarCard label={isOwner ? "Your car" : "Their car"} title={d.listing?.title ?? "Car"} photo={photo ?? null} details={d.listing?.mileage ? `${d.listing.mileage.toLocaleString("en-GB")} miles` : ""} link={d.listing_id} />
      </div>
      {(comparison.offered.length > 0 || comparison.wanted.length > 0) && <section className="rounded-md bg-muted p-4"><h2 className="text-sm font-semibold">Listed modifications</h2><div className="mt-3 grid gap-3 sm:grid-cols-2"><div><h3 className="text-xs font-semibold">{isOwner ? "Their car" : "Your car"}</h3><p className="mt-1 text-sm text-muted-foreground">{comparison.offered.join(" · ") || "None listed"}</p></div><div><h3 className="text-xs font-semibold">{isOwner ? "Your car" : "Their car"}</h3><p className="mt-1 text-sm text-muted-foreground">{comparison.wanted.join(" · ") || "None listed"}</p></div></div></section>}

      <div className="rounded-2xl bg-card p-4 shadow-sm">
        <p className="font-semibold">{cashLabel(d.cash_amount, proposerName, ownerName)}</p>
        {d.note && <p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">“{d.note}”</p>}
      </div>

      {(d.status === "accepted" || d.status === "agreed" || d.status === "completed") && (
        <section className="rounded-2xl bg-card p-4 shadow-sm">
          <h2 className="font-bold">Swap agreement</h2>
          <ul className="mt-2 space-y-1 text-sm">
            <li><b>{ownerName === "You" ? "You" : ownerName}</b> hand over: {d.listing?.title}</li>
            <li><b>{proposerName}</b> hand over: {d.offered_title}</li>
            <li>Cash: {cashLabel(d.cash_amount, proposerName, ownerName)}</li>
            <li>Handover: {d.meet_date ? new Date(d.meet_date).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }) : "not set yet"}</li>
          </ul>
          <p className="mt-3 text-sm font-semibold">On the day</p>
          <ul className="mt-1 space-y-1 text-sm text-muted-foreground">{CHECKLIST.map((c) => <li key={c} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0" />{c}</li>)}</ul>
          <div className="mt-3 flex flex-wrap gap-2 text-xs">
            <span className={`rounded-full px-2.5 py-1 ${d.owner_agreed_at ? "bg-primary/15" : "bg-muted"}`}>{ownerName} {d.owner_agreed_at ? "agreed" : "to agree"}</span>
            <span className={`rounded-full px-2.5 py-1 ${d.proposer_agreed_at ? "bg-primary/15" : "bg-muted"}`}>{proposerName} {d.proposer_agreed_at ? "agreed" : "to agree"}</span>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">This is a record between you two. RevMate isn’t part of the swap, doesn’t hold money and can’t guarantee either car. Meet somewhere public and never pay before you’ve seen the car.</p>
          <Button variant="outline" size="sm" className="mt-3" onClick={() => window.print()}>Save or print</Button>
        </section>
      )}

      <div className="space-y-3">
        {actions.includes("accept") && (
          <div className="grid grid-cols-2 gap-2">
            <Button disabled={busy} onClick={() => act("accept")}>Approve invitation</Button>
            <Button disabled={busy} variant="outline" onClick={() => act("decline")}>Decline</Button>
          </div>
        )}
        {actions.includes("counter") && (
          <div className="flex gap-2">
            <Input inputMode="numeric" value={cash} onChange={(e) => setCash(e.target.value)} placeholder="New cash: 1000, or -500 if owner adds" />
            <Button disabled={busy} variant="secondary" onClick={counter}>Counter</Button>
          </div>
        )}
        {actions.includes("meet") && (
          <div className="flex gap-2">
            <Input type="date" value={meet} min={new Date().toISOString().slice(0, 10)} onChange={(e) => setMeet(e.target.value)} />
            <Button disabled={busy || !meet} variant="secondary" onClick={() => act("meet", { meet })}>Set handover</Button>
          </div>
        )}
        {actions.includes("agree") && <Button className="w-full" disabled={busy} onClick={() => act("agree")}>I agree to these terms</Button>}
        {actions.includes("done") && <Button className="w-full" disabled={busy} onClick={() => act("done")}>Swap done — cars handed over</Button>}
        <Button variant="outline" className="w-full gap-2 whitespace-normal" disabled={busy} onClick={message}><MessageCircle className="size-4 shrink-0" />{d.status === "pending" || d.status === "countered" ? "Discuss in Messages" : `Message ${other?.username}`}</Button>
        {actions.includes("withdraw") && !isOwner && <Button variant="ghost" className="w-full" disabled={busy} onClick={() => act("withdraw")}>Withdraw proposal</Button>}
        {actions.includes("cancel") && <Button variant="ghost" className="w-full" disabled={busy} onClick={() => act("cancel")}>Call off swap</Button>}
      </div>

      {d.status === "completed" && (
        <section className="rounded-2xl bg-card p-4 shadow-sm">
          <h2 className="font-bold">Rate the swap</h2>
          <div className="mt-2 flex gap-1">
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} type="button" aria-label={`${n} stars`} onClick={() => setStars(n)}>
                <Star className={`size-7 ${(stars || myRating?.rating || 0) >= n ? "fill-primary text-primary" : "text-muted-foreground"}`} />
              </button>
            ))}
          </div>
          <Textarea className="mt-2" value={review} onChange={(e) => setReview(e.target.value)} maxLength={1000} rows={2} placeholder={myRating?.body || "How did it go?"} />
          <Button className="mt-2" disabled={busy} onClick={rate}>{myRating ? "Update rating" : "Save rating"}</Button>
          {theirRating && <p className="mt-3 text-sm text-muted-foreground">@{other?.username} rated you {theirRating.rating}/5{theirRating.body ? `: “${theirRating.body}”` : ""}</p>}
        </section>
      )}
    </div>
  );
}

function CarCard({ label, title, photo, details, link }: { label: string; title: string; photo: string | null; details: string; link?: string }) {
  const body = (
    <div className="overflow-hidden rounded-2xl bg-card shadow-sm">
      {photo ? <img src={photo} alt={title} className="aspect-[4/3] w-full object-cover" /> : <div className="aspect-[4/3] w-full bg-muted" />}
      <div className="p-2.5">
        <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{label}</p>
        <p className="line-clamp-2 text-sm font-semibold">{title}</p>
        {details && <p className="mt-1 whitespace-pre-wrap break-words text-sm text-muted-foreground">{details}</p>}
      </div>
    </div>
  );
  return link ? <Link to="/marketplace/$listingId" params={{ listingId: link }}>{body}</Link> : body;
}
