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

    // Prefer pinned NEXT_PUBLIC_APP_URL to prevent spoofed x-forwarded-host open redirects
    const forwardedHost = request.headers.get('x-forwarded-host');
    const forwardedProto = request.headers.get('x-forwarded-proto') || 'https';
    const isLocalEnv = process.env.NODE_ENV === 'development';
    const rawAppUrl = process.env.NEXT_PUBLIC_APP_URL
      || (forwardedHost && !isLocalEnv ? `${forwardedProto}://${forwardedHost}` : 'http://localhost:3000');
    const appUrl = rawAppUrl.replace(/\/$/, '');

    // Case-insensitive param extraction
    const params = Object.fromEntries(searchParams.entries());
    const getParam = (key: string) => {
      const foundKey = Object.keys(params).find(k => k.toLowerCase() === key.toLowerCase());
      return foundKey ? params[foundKey] : null;
    };

    // Swich sends these parameters in the browser redirect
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

    // Tier-1 Black Box Log: record raw callback redirect
    await logPaymentEvent(supabaseAdmin, {
      transactionId: numericTxId,
      eventType: 'callback_received',
      gatewayTxId: transactionId,
      customerTxId: customerTransactionId,
      status,
      amount: parsedAmount,
      payload: params,
    });

    if (!customerTransactionId || !realCustomerTransactionId) {
      return NextResponse.redirect(`${appUrl}/`);
    }

    const secretKey = process.env.SWICH_SECRET_KEY;
    if (!secretKey) {
      console.error('Missing SWICH_SECRET_KEY');
      return NextResponse.json({ error: 'Server misconfiguration' }, { status: 500 });
    }

    // Strictly verify HMAC-SHA256 checksum before trusting any status/amount for DB updates
    let checksumVerified = false;
    if (checksum && transactionId && amount) {
      checksumVerified = verifySwichChecksum(
        checksum,
        customerTransactionId,
        transactionId,
        amount,
        consumerNumber,
        secretKey
      );

      if (!checksumVerified) {
        await logPaymentEvent(supabaseAdmin, {
          transactionId: numericTxId,
          eventType: 'checksum_failed',
          gatewayTxId: transactionId,
          customerTxId: customerTransactionId,
          status,
          amount: parsedAmount,
          checksumValid: false,
          errorMessage: 'Invalid Swich callback HMAC checksum',
          durationMs: Date.now() - startedAt,
        });
        return NextResponse.redirect(`${appUrl}/profile?tab=orders&payment=failed`);
      }
    }

    const isSuccessStatus = ['0', 'success'].includes((status || '').toLowerCase());

    const { data: tx, error: txErr } = await supabaseAdmin
      .from('transaction')
      .select('conversation_id, status, agreed_amount, shipping_fee, listing_id, buyer_id')
      .eq('id', realCustomerTransactionId)
      .single();

    if (!txErr && tx) {
      let paymentSucceeded = tx.status === 'placed';

      // Fallback: ONLY update DB if HMAC checksum was cryptographically verified and amount matches
      if (tx.status === 'pending' && checksumVerified && isSuccessStatus && amount && parsedAmount !== null) {
        const pricing = calculatePricing(tx.agreed_amount, tx.shipping_fee || 250);

        if (Number.isFinite(parsedAmount) && Math.abs(parsedAmount - pricing.totalBuyerPayment) < 0.01) {
          // Atomic + idempotent: only one of webhook/callback can win the pending -> placed transition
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

          if (!updateErr && updated && updated.length > 0) {
            paymentSucceeded = true;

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
              eventType: 'callback_confirmed',
              gatewayTxId: transactionId,
              customerTxId: customerTransactionId,
              status: 'placed',
              amount: parsedAmount,
              checksumValid: true,
              durationMs: Date.now() - startedAt,
            });
          } else if (!updateErr || updateErr.code === '23505') {
            // Webhook already transitioned it to placed
            paymentSucceeded = true;
          }
        } else {
          await logPaymentEvent(supabaseAdmin, {
            transactionId: numericTxId,
            eventType: 'amount_mismatch',
            gatewayTxId: transactionId,
            customerTxId: customerTransactionId,
            status,
            amount: parsedAmount,
            checksumValid: true,
            errorMessage: `Callback amount mismatch: received=${amount}, expected=${pricing.totalBuyerPayment}`,
            durationMs: Date.now() - startedAt,
          });
        }
      }

      const outcome = paymentSucceeded ? 'success' : 'failed';
      if (tx.conversation_id) {
        return NextResponse.redirect(`${appUrl}/chat/${tx.conversation_id}?payment=${outcome}`);
      }
      return NextResponse.redirect(`${appUrl}/profile?tab=orders&payment=${outcome}`);
    }

    return NextResponse.redirect(`${appUrl}/profile?tab=orders`);

  } catch (error) {
    await logPaymentEvent(supabaseAdmin, {
      eventType: 'error',
      errorMessage: error instanceof Error ? error.message : String(error),
      durationMs: Date.now() - startedAt,
    });
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
