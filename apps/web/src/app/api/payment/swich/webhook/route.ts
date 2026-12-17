import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { createClient } from '@supabase/supabase-js';
import { calculatePricing } from '@/lib/pricing';
import { logPaymentEvent } from '@/lib/payment-logger';

// Initialize Supabase Admin client to bypass RLS for server-side updates
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

function verifySwichChecksum(
  receivedChecksum: string,
  customerTransactionId: string,
  transactionId: string,
  amount: string,
  consumerNumber: string,
  secretKey: string
): boolean {
  const rawString = `SWCallback:${customerTransactionId}:${transactionId}:${amount}:${consumerNumber}`;
  const expected = crypto
    .createHmac('sha256', secretKey)
    .update(rawString)
    .digest('hex')
    .toUpperCase();

  const receivedBuf = Buffer.from(receivedChecksum.toUpperCase(), 'utf8');
  const expectedBuf = Buffer.from(expected, 'utf8');
  return receivedBuf.length === expectedBuf.length && crypto.timingSafeEqual(receivedBuf, expectedBuf);
}

export async function GET(request: Request) {
  const startedAt = Date.now();
  try {
    const requestUrl = new URL(request.url);
    const searchParams = requestUrl.searchParams;

    // Case-insensitive param extraction
    const params = Object.fromEntries(searchParams.entries());
    const getParam = (key: string) => {
      const foundKey = Object.keys(params).find(k => k.toLowerCase() === key.toLowerCase());
      return foundKey ? params[foundKey] : null;
    };

    // Swich sends these parameters in the server-to-server webhook
    const status = getParam('status');
    const transactionId = getParam('transactionid'); // Swich ID
    const customerTransactionId = getParam('customertransactionid'); // Our ID
    const checksum = getParam('checksum');
    const amount = getParam('amount');
    const consumerNumber = getParam('consumernumber') || '';

    const realCustomerTransactionId = customerTransactionId ? customerTransactionId.split('-')[0] : null;
    const numericTxId = realCustomerTransactionId && /^\d+$/.test(realCustomerTransactionId)
      ? Number(realCustomerTransactionId)
      : null;
    const parsedAmount = amount ? parseFloat(amount) : null;

    // Tier-1 Black Box Log: record raw incoming webhook before any processing
    await logPaymentEvent(supabaseAdmin, {
      transactionId: numericTxId,
      eventType: 'webhook_received',
      gatewayTxId: transactionId,
      customerTxId: customerTransactionId,
      status,
      amount: parsedAmount,
      payload: params,
    });

    if (!customerTransactionId || !status || !transactionId || !amount || !checksum) {
      await logPaymentEvent(supabaseAdmin, {
        transactionId: numericTxId,
        eventType: 'error',
        gatewayTxId: transactionId,
        customerTxId: customerTransactionId,
        status,
        amount: parsedAmount,
        errorMessage: 'Missing required webhook parameters',
        durationMs: Date.now() - startedAt,
      });
      return NextResponse.json({ error: 'Missing required parameters' }, { status: 400 });
    }

    const secretKey = process.env.SWICH_SECRET_KEY;
    if (!secretKey) {
      console.error('Missing SWICH_SECRET_KEY');
      return NextResponse.json({ error: 'Server misconfiguration' }, { status: 500 });
    }

    // Timing-safe HMAC-SHA256 verification
    const valid = verifySwichChecksum(
      checksum,
      customerTransactionId,
      transactionId,
      amount,
      consumerNumber,
      secretKey
    );

    if (!valid) {
      await logPaymentEvent(supabaseAdmin, {
        transactionId: numericTxId,
        eventType: 'checksum_failed',
        gatewayTxId: transactionId,
        customerTxId: customerTransactionId,
        status,
        amount: parsedAmount,
        checksumValid: false,
        errorMessage: 'Invalid Swich webhook HMAC checksum',
        durationMs: Date.now() - startedAt,
      });
      return NextResponse.json({ error: 'Invalid checksum' }, { status: 400 });
    }

    const isSuccessStatus = ['0', 'success'].includes(status.toLowerCase());
    if (isSuccessStatus && realCustomerTransactionId) {
      const { data: tx, error: fetchErr } = await supabaseAdmin
        .from('transaction')
        .select('agreed_amount, shipping_fee, status, conversation_id, buyer_id, listing_id')
        .eq('id', realCustomerTransactionId)
        .single();

      if (fetchErr || !tx) {
        await logPaymentEvent(supabaseAdmin, {
          transactionId: numericTxId,
          eventType: 'error',
          gatewayTxId: transactionId,
          customerTxId: customerTransactionId,
          status,
          amount: parsedAmount,
          checksumValid: true,
          errorMessage: `Transaction not found: ${fetchErr?.message || 'null'}`,
          durationMs: Date.now() - startedAt,
        });
        return NextResponse.json({ error: 'Transaction not found' }, { status: 404 });
      }

      // Verify exact paid amount matches DB total to prevent price tampering
      const pricing = calculatePricing(tx.agreed_amount, tx.shipping_fee || 250);

      if (parsedAmount === null || !Number.isFinite(parsedAmount) || Math.abs(parsedAmount - pricing.totalBuyerPayment) >= 0.01) {
        await logPaymentEvent(supabaseAdmin, {
          transactionId: numericTxId,
          eventType: 'amount_mismatch',
          gatewayTxId: transactionId,
          customerTxId: customerTransactionId,
          status,
          amount: parsedAmount,
          checksumValid: true,
          errorMessage: `Amount mismatch: received=${amount}, expected=${pricing.totalBuyerPayment}`,
          durationMs: Date.now() - startedAt,
        });
        return NextResponse.json({ error: 'Amount mismatch' }, { status: 400 });
      }

      // Idempotent + atomic: only update if status is still 'pending'
      if (tx.status === 'pending') {
        const { data: updated, error: updateErr } = await supabaseAdmin
          .from('transaction')
          .update({
            status: 'placed',
            payment_gateway: 'swich',
            gateway_transaction_id: transactionId,
            gateway_customer_tx_id: customerTransactionId,
            buyer_protection_fee: pricing.buyerProtectionFee,
            paid_amount: parsedAmount,
            paid_at: new Date().toISOString(),
          })
          .eq('id', realCustomerTransactionId)
          .eq('status', 'pending')
          .select('id');

        if (updateErr) {
          // 23505 on gateway_transaction_id means this exact gateway payment was already recorded
          if (updateErr.code === '23505') {
            await logPaymentEvent(supabaseAdmin, {
              transactionId: numericTxId,
              eventType: 'webhook_duplicate',
              gatewayTxId: transactionId,
              customerTxId: customerTransactionId,
              status,
              amount: parsedAmount,
              checksumValid: true,
              durationMs: Date.now() - startedAt,
            });
            return NextResponse.json({ status: 'success' });
          }

          await logPaymentEvent(supabaseAdmin, {
            transactionId: numericTxId,
            eventType: 'error',
            gatewayTxId: transactionId,
            customerTxId: customerTransactionId,
            status,
            amount: parsedAmount,
            checksumValid: true,
            errorMessage: `DB update failed: ${updateErr.message}`,
            durationMs: Date.now() - startedAt,
          });
          return NextResponse.json({ error: 'Database update failed' }, { status: 500 });
        }

        // Only lock inventory & notify chat if THIS request won the atomic transition
        if (updated && updated.length > 0) {
          if (tx.listing_id) {
            await supabaseAdmin
              .from('listing')
              .update({ status: 'sold' })
              .eq('id', tx.listing_id)
              .eq('status', 'active');
          }

          if (tx.conversation_id) {
            await supabaseAdmin.from('chat_message').insert({
              conversation_id: tx.conversation_id,
              sender_id: tx.buyer_id,
              type: 'system',
              text: 'Payment was successfully confirmed via Swich.',
              timestamp: new Date().toISOString()
            });
          }

          await logPaymentEvent(supabaseAdmin, {
            transactionId: numericTxId,
            eventType: 'webhook_confirmed',
            gatewayTxId: transactionId,
            customerTxId: customerTransactionId,
            status: 'placed',
            amount: parsedAmount,
            checksumValid: true,
            durationMs: Date.now() - startedAt,
          });
        }
      } else {
        await logPaymentEvent(supabaseAdmin, {
          transactionId: numericTxId,
          eventType: 'webhook_duplicate',
          gatewayTxId: transactionId,
          customerTxId: customerTransactionId,
          status: tx.status,
          amount: parsedAmount,
          checksumValid: true,
          durationMs: Date.now() - startedAt,
        });
      }
    }

    // Always return HTTP 200 JSON to acknowledge webhook so Swich stops retrying
    return NextResponse.json({ status: 'success' });

  } catch (error) {
    await logPaymentEvent(supabaseAdmin, {
      eventType: 'error',
      errorMessage: error instanceof Error ? error.message : String(error),
      durationMs: Date.now() - startedAt,
    });
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
