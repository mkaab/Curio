import { SupabaseClient } from '@supabase/supabase-js';
import { pushLogToLoki } from '@/lib/loki-logger';

export type PaymentEventType =
  | 'initiate'
  | 'initiate_error'
  | 'webhook_received'
  | 'webhook_confirmed'
  | 'webhook_duplicate'
  | 'callback_received'
  | 'callback_confirmed'
  | 'checksum_failed'
  | 'amount_mismatch'
  | 'error';

export interface PaymentLogInput {
  transactionId?: number | null;
  gateway?: string;
  eventType: PaymentEventType;
  gatewayTxId?: string | null;
  customerTxId?: string | null;
  status?: string | null;
  amount?: number | null;
  checksumValid?: boolean | null;
  errorMessage?: string | null;
  durationMs?: number;
  payload?: Record<string, unknown> | null;
}

/**
 * Two-tier fail-safe payment audit logger (Stripe / Airbnb pattern):
 * 1. Emits single-line structured JSON to Railway stdout/stderr for fast filtering.
 * 2. Appends an immutable record to `public.payment_event` in Supabase.
 * Never throws — a logging error must never interrupt a live payment flow.
 */
export async function logPaymentEvent(
  supabaseAdmin: SupabaseClient,
  input: PaymentLogInput
): Promise<void> {
  const entry = {
    ts: new Date().toISOString(),
    scope: `payment.${input.gateway || 'swich'}`,
    eventType: input.eventType,
    transactionId: input.transactionId ?? null,
    gatewayTxId: input.gatewayTxId ?? null,
    customerTxId: input.customerTxId ?? null,
    status: input.status ?? null,
    amount: input.amount ?? null,
    checksumValid: input.checksumValid ?? null,
    durationMs: input.durationMs ?? null,
    error: input.errorMessage ?? null,
  };

  const isError =
    input.eventType === 'error' ||
    input.eventType === 'initiate_error' ||
    input.eventType === 'checksum_failed' ||
    input.eventType === 'amount_mismatch';

  if (isError) {
    console.error(JSON.stringify(entry));
  } else {
    console.log(JSON.stringify(entry));
  }

  pushLogToLoki(isError ? 'error' : 'info', entry.scope, entry);

  try {
    const parsedTxId =
      typeof input.transactionId === 'number' && Number.isInteger(input.transactionId)
        ? input.transactionId
        : null;

    await supabaseAdmin.from('payment_event').insert({
      transaction_id: parsedTxId,
      gateway: input.gateway || 'swich',
      event_type: input.eventType,
      gateway_tx_id: input.gatewayTxId ?? null,
      customer_tx_id: input.customerTxId ?? null,
      status: input.status ?? null,
      amount: typeof input.amount === 'number' && Number.isFinite(input.amount) ? input.amount : null,
      currency: 'PKR',
      checksum_valid: input.checksumValid ?? null,
      error_message: input.errorMessage ?? null,
      payload: input.payload ?? null,
    });
  } catch (err) {
    console.error(
      JSON.stringify({
        ts: new Date().toISOString(),
        scope: 'payment.logger_failure',
        error: err instanceof Error ? err.message : String(err),
      })
    );
  }
}
