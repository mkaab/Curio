-- Payment reconciliation columns on transaction + immutable payment_event audit ledger

ALTER TABLE public.transaction
  ADD COLUMN IF NOT EXISTS buyer_protection_fee numeric(12, 2),
  ADD COLUMN IF NOT EXISTS gateway_transaction_id text,
  ADD COLUMN IF NOT EXISTS gateway_customer_tx_id text,
  ADD COLUMN IF NOT EXISTS paid_amount numeric(12, 2),
  ADD COLUMN IF NOT EXISTS paid_at timestamptz;

-- Prevent a single gateway transaction ID from ever settling two different orders
CREATE UNIQUE INDEX IF NOT EXISTS transaction_gateway_tx_id_unique
  ON public.transaction (gateway_transaction_id)
  WHERE gateway_transaction_id IS NOT NULL;

-- Immutable append-only payment audit log (Stripe / Airbnb ledger pattern)
CREATE TABLE IF NOT EXISTS public.payment_event (
  id bigserial PRIMARY KEY,
  transaction_id integer REFERENCES public.transaction(id) ON DELETE SET NULL,
  gateway text NOT NULL DEFAULT 'swich',
  event_type text NOT NULL, -- initiate | webhook_received | webhook_confirmed | callback_received | callback_confirmed | checksum_failed | amount_mismatch | error
  gateway_tx_id text,
  customer_tx_id text,
  status text,
  amount numeric(12, 2),
  currency text NOT NULL DEFAULT 'PKR',
  checksum_valid boolean,
  error_message text,
  payload jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_payment_event_tx_id
  ON public.payment_event (transaction_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_payment_event_gateway_tx_id
  ON public.payment_event (gateway_tx_id)
  WHERE gateway_tx_id IS NOT NULL;

-- Service-role only: lock down from browser clients
ALTER TABLE public.payment_event ENABLE ROW LEVEL SECURITY;
