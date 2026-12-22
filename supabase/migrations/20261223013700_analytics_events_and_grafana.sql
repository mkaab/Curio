-- Lightweight append-only analytics events table for Grafana observability

CREATE TABLE IF NOT EXISTS public.analytics_event (
  id bigserial PRIMARY KEY,
  session_id text,
  user_id uuid,
  event_type text NOT NULL, -- page_view | listing_view | search | buy_click | offer_click | message_click | sell_step
  path text,
  listing_id integer,
  referrer text,
  device text, -- mobile | desktop
  metadata jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_analytics_event_created_at
  ON public.analytics_event (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_analytics_event_type_time
  ON public.analytics_event (event_type, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_analytics_event_listing_time
  ON public.analytics_event (listing_id, created_at DESC)
  WHERE listing_id IS NOT NULL;

-- Service-role only (written by /api/analytics, read by grafana_reader)
ALTER TABLE public.analytics_event ENABLE ROW LEVEL SECURITY;
