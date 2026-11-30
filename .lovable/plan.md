# Buy, Sell & Swap upgrade

Goal: make swapping cars as easy as Facebook Marketplace, but with a clear, safe trail from first message to a done deal.

## What members will get
1. **Easy listing with photos** – simpler steps on a phone: add up to 20 photos (reorder, pick a cover), choose Sell, Swap or Both, and say what you'd swap for (make/model, any car, or "plus cash").
2. **Swap proposals** – on a swap car, tap **Propose a swap**, pick one of your own garage cars or listed cars, add cash either way (e.g. "my Golf + £1,500"), and write a note. The other person sees both cars side by side, with the parts comparison.
3. **Counter, accept or decline** – the owner can accept, decline or counter (change the cash). Each change shows in the chat as a card.
4. **Messages** – every proposal opens a chat thread with photos, linked to the deal.
5. **Swap agreement** – once accepted, both members see a simple agreement: the two cars, regs, mileage, cash difference, meet-up date and a checklist (V5C, keys, service history, HPI check advised). Both tap **I agree**, then **Swap done** after the handover. It can be downloaded or shared. RevMate stays out of the deal and holds no money.
6. **Rate the swap** – after "Swap done", each member rates the other (1–5 stars plus a comment). This feeds the existing seller score and shows on profiles.
7. **My deals** – one page for all your offers, swap proposals, agreements and ratings, with notifications at each step.

## Safety
- Blocked members can't propose. Limits stop spam proposals.
- Only the two people involved can see a proposal or agreement.
- Friendly tips: meet in public, check documents, never send money first.

## Technical
- New tables: swap_proposals (listing, offered car/listing, cash difference, status, counter history), swap_agreements (terms, both agreements, completed time), swap_ratings. Only the two members can see them; every change goes through guarded database functions.
- Reuse messages/conversations, notifications, seller_reviews/seller_score and the existing swaps.ts comparison.
- Add tests for the cash/status rules and that only the two members can see a deal.
