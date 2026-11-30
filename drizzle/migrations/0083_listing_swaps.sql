ALTER TABLE public.listings
  ADD COLUMN IF NOT EXISTS open_to_swaps boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS swap_wanted text;

ALTER TABLE public.listings
  ADD CONSTRAINT listings_swap_wanted_length_check
  CHECK (swap_wanted IS NULL OR char_length(btrim(swap_wanted)) BETWEEN 2 AND 600);

CREATE INDEX IF NOT EXISTS listings_active_swaps_idx
  ON public.listings (created_at DESC)
  WHERE status = 'active' AND open_to_swaps;

COMMENT ON COLUMN public.listings.open_to_swaps IS 'Seller invites member-arranged swap offers; RevMate is not a party to swaps.';
COMMENT ON COLUMN public.listings.swap_wanted IS 'Seller description of what they would swap for.';