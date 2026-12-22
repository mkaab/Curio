'use server';

import { createClient, createAdminClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';
import { pushLogToLoki } from '@/lib/loki-logger';

export async function checkIsAdmin() {
  const userClient = await createClient();
  const { data: { user }, error: authError } = await userClient.auth.getUser();
  if (authError || !user) return false;

  const adminClient = await createAdminClient();
  const { data: dbUser } = await adminClient
    .from('user')
    .select('is_admin')
    .eq('id', user.id)
    .single();

  return dbUser?.is_admin === true;
}

export async function markWithdrawalCompleted(transactionId: string) {
  const isAdmin = await checkIsAdmin();
  if (!isAdmin) throw new Error("Unauthorized: Admin access required");

  const adminClient = await createAdminClient();

  const { data: tx, error: fetchError } = await adminClient
    .from('wallet_transaction')
    .select('*, wallet(user_id)')
    .eq('id', transactionId)
    .single();

  if (fetchError || !tx) throw new Error("Transaction not found");
  if (tx.type !== 'withdrawal') throw new Error("Not a withdrawal");
  if (tx.status !== 'pending') throw new Error(`Withdrawal is already ${tx.status}`);

  const { error: updateError } = await adminClient
    .from('wallet_transaction')
    .update({ status: 'completed', updated_at: new Date().toISOString() })
    .eq('id', transactionId);

  if (updateError) throw new Error(`Failed to update: ${updateError.message}`);

  await adminClient.from('notification').insert({
    user_id: tx.wallet.user_id,
    type: 'payout_completed',
    message: `Your withdrawal of Rs ${Math.abs(tx.amount).toLocaleString()} has been processed and transferred to your bank!`,
    link: '/profile?tab=wallet',
    is_read: false,
    created_at: new Date().toISOString()
  });

  revalidatePath('/admin');
  revalidatePath('/profile');
  pushLogToLoki('info', 'admin.payout', { event: 'withdrawal_completed', transactionId, amount: Math.abs(tx.amount) });
  return { success: true };
}

export async function rejectWithdrawal(transactionId: string, reason: string = 'Invalid bank details') {
  const isAdmin = await checkIsAdmin();
  if (!isAdmin) throw new Error("Unauthorized: Admin access required");

  const adminClient = await createAdminClient();

  const { data: tx, error: fetchError } = await adminClient
    .from('wallet_transaction')
    .select('*, wallet(user_id)')
    .eq('id', transactionId)
    .single();

  if (fetchError || !tx) throw new Error("Transaction not found");
  if (tx.type !== 'withdrawal') throw new Error("Not a withdrawal");
  if (tx.status !== 'pending') throw new Error(`Withdrawal is already ${tx.status}`);

  // Update status to failed
  const { error: updateError } = await adminClient
    .from('wallet_transaction')
    .update({ status: 'failed', updated_at: new Date().toISOString() })
    .eq('id', transactionId);

  if (updateError) throw new Error(`Failed to update: ${updateError.message}`);

  // Create refund transaction to return funds
  await adminClient.from('wallet_transaction').insert({
    wallet_id: tx.wallet_id,
    type: 'refund',
    amount: Math.abs(tx.amount), // positive amount to add back to balance
    status: 'completed',
    reference_id: tx.id.toString(),
    reference_note: `Refund for rejected withdrawal: ${reason}`
  });

  // Notify the user
  await adminClient.from('notification').insert({
    user_id: tx.wallet.user_id,
    type: 'payout_rejected',
    message: `Your withdrawal of Rs ${Math.abs(tx.amount).toLocaleString()} was rejected: ${reason}. Funds have been returned to your wallet.`,
    link: '/profile?tab=wallet',
    is_read: false,
    created_at: new Date().toISOString()
  });

  revalidatePath('/admin');
  revalidatePath('/profile');
  pushLogToLoki('warn', 'admin.payout', { event: 'withdrawal_rejected', transactionId, reason });
  return { success: true };
}

export async function resolveDispute(disputeId: number, decision: 'refund_buyer' | 'pay_seller', adminNotes: string) {
  const isAdmin = await checkIsAdmin();
  if (!isAdmin) throw new Error("Unauthorized: Admin access required");

  const adminClient = await createAdminClient();

  const { data: dispute, error: disputeError } = await adminClient
    .from('dispute')
    .select('*, transaction:transaction_id(*, listing:listing_id(title))')
    .eq('id', disputeId)
    .single();

  if (disputeError || !dispute) throw new Error("Dispute not found");
  if (dispute.status !== 'open') throw new Error("Dispute is already resolved");

  const tx = dispute.transaction;

  // 1. Update dispute status
  await adminClient.from('dispute').update({
    status: 'resolved',
    resolution_notes: adminNotes,
    updated_at: new Date().toISOString()
  }).eq('id', disputeId);

  // 2. Resolve transaction and handle funds
  if (decision === 'refund_buyer') {
    // Transaction cancelled
    await adminClient.from('transaction').update({ status: 'cancelled' }).eq('id', tx.id);
    
    // Credit buyer wallet
    if (tx.payment_gateway !== 'cod') {
      const { data: buyerWallet } = await adminClient.from('wallet').select('id').eq('user_id', tx.buyer_id).single();
      if (buyerWallet) {
        const shipping_fee = tx.shipping_fee || 250;
        const refundAmount = tx.agreed_amount + shipping_fee;

        await adminClient.from('wallet_transaction').insert({
          wallet_id: buyerWallet.id,
          type: 'refund',
          amount: refundAmount,
          status: 'completed',
          reference_id: tx.id.toString(),
          reference_note: `Refund for disputed order: ${tx.listing.title}`
        });
      }
    }
  } else {
    // Pay Seller
    await adminClient.from('transaction').update({ status: 'received' }).eq('id', tx.id);
    const { creditSellerEarning } = await import('@/app/actions/wallet');
    await creditSellerEarning(tx.id);
  }

  // 3. Notify both parties
  await adminClient.from('notification').insert([
    {
      user_id: tx.buyer_id,
      type: 'dispute_resolved',
      message: `Your dispute for ${tx.listing.title} has been resolved. Action: ${decision === 'refund_buyer' ? 'You have been refunded.' : 'Funds released to seller.'}`,
      link: `/chat/${tx.conversation_id}`,
      is_read: false,
      created_at: new Date().toISOString()
    },
    {
      user_id: tx.seller_id,
      type: 'dispute_resolved',
      message: `The dispute for ${tx.listing.title} has been resolved. Action: ${decision === 'pay_seller' ? 'Funds have been released to your wallet.' : 'Buyer has been refunded.'}`,
      link: `/chat/${tx.conversation_id}`,
      is_read: false,
      created_at: new Date().toISOString()
    }
  ]);

  revalidatePath('/admin');
  pushLogToLoki('info', 'admin.dispute', { event: 'dispute_resolved', disputeId, decision, transactionId: tx.id });
  return { success: true };
}

export async function getPendingListings() {
  const isAdmin = await checkIsAdmin();
  if (!isAdmin) throw new Error("Unauthorized: Admin access required");

  const adminClient = await createAdminClient();
  const { data, error } = await adminClient
    .from('listing')
    .select('id, title, description, price, brand, size, color, condition, department, subcategory, category, images, status, moderation_status, created_at, seller_id, seller:user!seller_id(name, email, verification_status)')
    .eq('moderation_status', 'pending')
    .eq('status', 'active')
    .order('created_at', { ascending: true })
    .limit(100);

  if (error) {
    // Fallback if foreign key alias differs
    const fallback = await adminClient
      .from('listing')
      .select('id, title, description, price, brand, size, color, condition, department, subcategory, category, images, status, moderation_status, created_at, seller_id')
      .eq('moderation_status', 'pending')
      .eq('status', 'active')
      .order('created_at', { ascending: true })
      .limit(100);
    if (fallback.error) throw new Error(`Failed to fetch listings: ${fallback.error.message}`);
    return fallback.data || [];
  }

  return data || [];
}

export async function approveListing(listingId: number) {
  const isAdmin = await checkIsAdmin();
  if (!isAdmin) throw new Error("Unauthorized: Admin access required");

  const adminClient = await createAdminClient();
  const { data: item, error: fetchError } = await adminClient
    .from('listing')
    .select('id, title, seller_id')
    .eq('id', listingId)
    .single();

  if (fetchError || !item) throw new Error("Listing not found");

  const { error: updateError } = await adminClient
    .from('listing')
    .update({ moderation_status: 'approved', status: 'active' })
    .eq('id', listingId);

  if (updateError) throw new Error(`Failed to approve listing: ${updateError.message}`);

  await adminClient.from('notification').insert({
    user_id: item.seller_id,
    type: 'listing_approved',
    message: `Your listing "${item.title}" has been approved by Curio moderation.`,
    link: `/item/${item.id}`,
    is_read: false,
    created_at: new Date().toISOString()
  });

  revalidatePath('/admin');
  revalidatePath('/');
  pushLogToLoki('info', 'admin.moderation', { event: 'listing_approved', listingId });
  return { success: true };
}

export async function rejectListing(listingId: number, reason: string = 'Does not meet Curio quality or authenticity guidelines') {
  const isAdmin = await checkIsAdmin();
  if (!isAdmin) throw new Error("Unauthorized: Admin access required");

  const adminClient = await createAdminClient();
  const { data: item, error: fetchError } = await adminClient
    .from('listing')
    .select('id, title, seller_id')
    .eq('id', listingId)
    .single();

  if (fetchError || !item) throw new Error("Listing not found");

  let { error: updateError } = await adminClient
    .from('listing')
    .update({ moderation_status: 'rejected', status: 'removed' })
    .eq('id', listingId);

  if (updateError) {
    // Fallback if listing.status enum uses 'deleted' or only allows moderation_status update
    const fallback = await adminClient
      .from('listing')
      .update({ moderation_status: 'rejected' })
      .eq('id', listingId);
    updateError = fallback.error;
  }

  if (updateError) throw new Error(`Failed to reject listing: ${updateError.message}`);

  await adminClient.from('notification').insert({
    user_id: item.seller_id,
    type: 'listing_rejected',
    message: `Your listing "${item.title}" was removed by moderation: ${reason}`,
    link: '/profile?tab=listings',
    is_read: false,
    created_at: new Date().toISOString()
  });

  revalidatePath('/admin');
  revalidatePath('/');
  pushLogToLoki('warn', 'admin.moderation', { event: 'listing_rejected', listingId, reason });
  return { success: true };
}

export async function getAdminConversations() {
  const isAdmin = await checkIsAdmin();
  if (!isAdmin) throw new Error("Unauthorized: Admin access required");

  const adminClient = await createAdminClient();
  const { data, error } = await adminClient
    .from('conversation')
    .select(`
      id,
      listing_id,
      buyer_id,
      seller_id,
      last_message,
      last_offer_status,
      last_message_at,
      created_at,
      listing:listing_id(id, title, price),
      buyer:buyer_id(id, name, email),
      seller:seller_id(id, name, email)
    `)
    .order('last_message_at', { ascending: false, nullsFirst: false })
    .limit(100);

  if (error) {
    const fallback = await adminClient
      .from('conversation')
      .select('id, listing_id, buyer_id, seller_id, last_message, last_offer_status, last_message_at, created_at')
      .order('created_at', { ascending: false })
      .limit(100);
    if (fallback.error) throw new Error(`Failed to fetch conversations: ${fallback.error.message}`);
    return fallback.data || [];
  }

  return data || [];
}

export async function getAdminConversationMessages(conversationId: number) {
  const isAdmin = await checkIsAdmin();
  if (!isAdmin) throw new Error("Unauthorized: Admin access required");

  const adminClient = await createAdminClient();
  const { data, error } = await adminClient
    .from('chat_message')
    .select('id, sender_id, type, text, offer_amount, offer_status, timestamp')
    .eq('conversation_id', conversationId)
    .order('timestamp', { ascending: true })
    .limit(300);

  if (error) throw new Error(`Failed to fetch messages: ${error.message}`);
  return data || [];
}
