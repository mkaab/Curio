"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { Header } from "@/components/Header";
import { CurioLoader } from "@/components/CurioLoader";
import {
  markWithdrawalCompleted,
  rejectWithdrawal,
  resolveDispute,
  checkIsAdmin,
  getPendingListings,
  approveListing,
  rejectListing,
  getAdminConversations,
  getAdminConversationMessages,
} from "@/app/actions/admin";
import { parseListingImages, buildItemPath } from "@/lib/listings";
import { Button } from "@heroui/react";
import Link from "next/link";
import Image from "next/image";

type Tab = "listings" | "payouts" | "disputes" | "conversations";

interface AdminConversation {
  id: number;
  listing_id: number;
  buyer_id: string;
  seller_id: string;
  last_message?: string | null;
  last_offer_status?: string | null;
  last_message_at?: string | null;
  created_at: string;
  listing?: { id?: number; title?: string; price?: number } | { id?: number; title?: string; price?: number }[] | null;
  buyer?: { id?: string; name?: string; email?: string } | { id?: string; name?: string; email?: string }[] | null;
  seller?: { id?: string; name?: string; email?: string } | { id?: string; name?: string; email?: string }[] | null;
}

interface AdminChatMessage {
  id: number;
  sender_id: string;
  type: string;
  text?: string | null;
  offer_amount?: number | null;
  offer_status?: string | null;
  timestamp: string;
}

interface PendingListing {
  id: number;
  title: string;
  description?: string | null;
  price: number;
  brand?: string | null;
  size?: string | null;
  color?: string | null;
  condition?: string | null;
  department?: string | null;
  subcategory?: string | null;
  category?: string | null;
  images: unknown;
  created_at: string;
  seller_id: string;
  seller?: { name?: string; email?: string } | { name?: string; email?: string }[] | null;
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const supabase = createClient();
  const [activeTab, setActiveTab] = useState<Tab>("listings");
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);

  const [pendingListings, setPendingListings] = useState<PendingListing[]>([]);
  const [withdrawals, setWithdrawals] = useState<any[]>([]);
  const [disputes, setDisputes] = useState<any[]>([]);
  const [conversations, setConversations] = useState<AdminConversation[]>([]);
  const [selectedConv, setSelectedConv] = useState<AdminConversation | null>(null);
  const [convMessages, setConvMessages] = useState<AdminChatMessage[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  useEffect(() => {
    async function init() {
      // Check admin status client-side (though page should be protected server-side too ideally)
      const adminRes = await checkIsAdmin();
      if (!adminRes) {
        router.push("/");
        return;
      }
      setIsAdmin(true);

      // Fetch pending withdrawals
      const { data: wData, error: wError } = await supabase
        .from("wallet_transaction")
        .select(`
          id,
          amount,
          created_at,
          status,
          wallet (
            user_id,
            user:user_id (
              id,
              name,
              email,
              bank_name,
              bank_account_title,
              bank_account_number
            )
          )
        `)
        .eq("type", "withdrawal")
        .eq("status", "pending")
        .order("created_at", { ascending: true });
        
      if (!wError && wData) setWithdrawals(wData);

      // Fetch open disputes
      const { data: dData, error: dError } = await supabase
        .from("dispute")
        .select(`
          id,
          reason,
          description,
          created_at,
          transaction:transaction_id (
            id,
            agreed_amount,
            buyer_id,
            seller_id,
            buyer:buyer_id (name, email),
            seller:seller_id (name, email),
            listing:listing_id (title)
          )
        `)
        .eq("status", "open")
        .order("created_at", { ascending: true });

      if (!dError && dData) setDisputes(dData);

      // Fetch pending listings & recent conversations for moderation
      try {
        const [lData, cData] = await Promise.all([
          getPendingListings(),
          getAdminConversations(),
        ]);
        setPendingListings(lData);
        setConversations(cData as AdminConversation[]);
      } catch (err) {
        console.error("Failed to fetch admin queues:", err);
      }
      
      setLoading(false);
    }
    init();
  }, [router, supabase]);

  if (isAdmin === null || loading) {
    return <CurioLoader label="Loading admin..." />;
  }

  const handleSelectConversation = async (conv: AdminConversation) => {
    setSelectedConv(conv);
    setLoadingMessages(true);
    try {
      const msgs = await getAdminConversationMessages(conv.id);
      setConvMessages(msgs as AdminChatMessage[]);
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : "Failed to load messages");
    } finally {
      setLoadingMessages(false);
    }
  };

  const handleApproveListing = async (id: number) => {
    setActionLoading(`approve-listing-${id}`);
    try {
      await approveListing(id);
      setPendingListings(prev => prev.filter(item => item.id !== id));
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : "Failed to approve listing");
    } finally {
      setActionLoading(null);
    }
  };

  const handleRejectListing = async (id: number) => {
    const reason = prompt(
      "Enter reason for removing this listing (sent to seller):",
      "Counterfeit / unclear photos / violates listing guidelines"
    );
    if (reason === null) return;

    setActionLoading(`reject-listing-${id}`);
    try {
      await rejectListing(id, reason);
      setPendingListings(prev => prev.filter(item => item.id !== id));
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : "Failed to reject listing");
    } finally {
      setActionLoading(null);
    }
  };

  const handleMarkTransferred = async (id: string) => {
    setActionLoading(`transfer-${id}`);
    try {
      await markWithdrawalCompleted(id);
      setWithdrawals(prev => prev.filter(w => w.id !== id));
    } catch (e: any) {
      alert(e.message);
    } finally {
      setActionLoading(null);
    }
  };

  const handleRejectPayout = async (id: string) => {
    const reason = prompt("Enter reason for rejecting this payout (e.g., Invalid IBAN):", "Invalid bank details");
    if (reason === null) return;
    
    setActionLoading(`reject-${id}`);
    try {
      await rejectWithdrawal(id, reason);
      setWithdrawals(prev => prev.filter(w => w.id !== id));
    } catch (e: any) {
      alert(e.message);
    } finally {
      setActionLoading(null);
    }
  };

  const handleResolveDispute = async (id: number, decision: "refund_buyer" | "pay_seller") => {
    const confirmMsg = decision === "refund_buyer" 
      ? "Are you sure you want to CANCEL this transaction and REFUND the buyer?" 
      : "Are you sure you want to dismiss this dispute and PAY the seller?";
      
    if (!confirm(confirmMsg)) return;

    const notes = prompt("Enter resolution notes for the database record:");
    if (notes === null) return;

    setActionLoading(`resolve-${id}`);
    try {
      await resolveDispute(id, decision, notes);
      setDisputes(prev => prev.filter(d => d.id !== id));
    } catch (e: any) {
      alert(e.message);
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <main className="min-h-screen bg-surface pb-24 font-sans selection:bg-primary selection:text-white">
      <Header showSearch={false} />
      
      <div className="max-w-7xl mx-auto px-4 md:px-10 pt-10">
        <div className="mb-8">
          <h1 className="text-3xl font-serif font-extrabold text-primary">Admin Command Center</h1>
          <p className="text-surface-tint mt-2">Review new listings, manage pending payouts, and resolve user disputes.</p>
        </div>

        {/* Tabs */}
        <div className="flex items-center space-x-2 border-b border-surface-container mb-8 overflow-x-auto">
          <button 
            onClick={() => setActiveTab("listings")}
            className={`px-6 py-3 text-sm font-bold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${activeTab === "listings" ? "border-primary text-primary" : "border-transparent text-surface-tint hover:text-on-surface hover:border-surface-container"}`}
          >
            Listing Approvals ({pendingListings.length})
          </button>
          <button 
            onClick={() => setActiveTab("payouts")}
            className={`px-6 py-3 text-sm font-bold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${activeTab === "payouts" ? "border-primary text-primary" : "border-transparent text-surface-tint hover:text-on-surface hover:border-surface-container"}`}
          >
            Pending Payouts ({withdrawals.length})
          </button>
          <button 
            onClick={() => setActiveTab("disputes")}
            className={`px-6 py-3 text-sm font-bold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${activeTab === "disputes" ? "border-primary text-primary" : "border-transparent text-surface-tint hover:text-on-surface hover:border-surface-container"}`}
          >
            Open Disputes ({disputes.length})
          </button>
          <button 
            onClick={() => setActiveTab("conversations")}
            className={`px-6 py-3 text-sm font-bold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${activeTab === "conversations" ? "border-primary text-primary" : "border-transparent text-surface-tint hover:text-on-surface hover:border-surface-container"}`}
          >
            Conversations ({conversations.length})
          </button>
        </div>

        {/* LISTING APPROVALS TAB */}
        {activeTab === "listings" && (
          <div className="bg-surface-bright border border-surface-container rounded-2xl overflow-hidden shadow-sm animate-slide-in">
            <div className="p-6 border-b border-surface-container bg-surface-dim/30 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-on-surface">Listing Moderation Queue</h2>
                <p className="text-xs text-surface-tint mt-1">New listings are live immediately. Approve clean items or remove counterfeits/low-quality listings.</p>
              </div>
            </div>

            {pendingListings.length === 0 ? (
              <div className="p-16 text-center">
                <div className="h-16 w-16 bg-surface-dim rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-brand-green"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
                </div>
                <h3 className="text-lg font-bold text-on-surface mb-1">All Caught Up!</h3>
                <p className="text-surface-tint text-sm">No listings are waiting for moderation review.</p>
              </div>
            ) : (
              <div className="p-6 grid grid-cols-1 gap-6">
                {pendingListings.map((item) => {
                  const photos = parseListingImages(item.images);
                  const seller = Array.isArray(item.seller) ? item.seller[0] : item.seller;

                  return (
                    <div key={item.id} className="border border-surface-container bg-white rounded-xl p-5 flex flex-col gap-4">
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div>
                          <div className="flex flex-wrap items-center gap-2 mb-1">
                            <span className="bg-amber-100 text-amber-800 text-[10px] font-bold uppercase px-2 py-0.5 rounded">Pending Review</span>
                            <span className="text-xs text-surface-tint">#{item.id} • {new Date(item.created_at).toLocaleString()}</span>
                          </div>
                          <Link href={buildItemPath(item.id, item.title)} target="_blank" className="text-lg font-bold text-primary hover:underline">
                            {item.title}
                          </Link>
                          <p className="text-sm text-surface-tint mt-1">
                            <strong className="text-on-surface">Rs {Number(item.price).toLocaleString()}</strong> • {item.brand || "Unbranded"} • Size {item.size || "OS"} • {item.condition}
                            {item.color ? ` • ${item.color}` : ""}
                          </p>
                          <p className="text-xs text-surface-tint mt-0.5">
                            {item.department} &gt; {item.subcategory} &gt; {item.category}
                          </p>
                        </div>

                        <div className="flex gap-2 shrink-0">
                          <Button
                            onPress={() => handleApproveListing(item.id)}
                            isDisabled={!!actionLoading}
                            className="font-bold text-xs bg-brand-green hover:bg-green-600 text-white shadow-sm border-none px-5"
                          >
                            {actionLoading === `approve-listing-${item.id}` ? "Approving..." : "Approve"}
                          </Button>
                          <Button
                            onPress={() => handleRejectListing(item.id)}
                            isDisabled={!!actionLoading}
                            variant="outline"
                            className="font-bold text-xs bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 shadow-sm px-5"
                          >
                            {actionLoading === `reject-listing-${item.id}` ? "Removing..." : "Reject & Remove"}
                          </Button>
                        </div>
                      </div>

                      {/* Photos strip — click any photo to open full-size */}
                      <div className="flex gap-3 overflow-x-auto pb-1">
                        {photos.map((url, idx) => (
                          <a
                            key={idx}
                            href={url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="relative h-28 w-24 rounded-lg overflow-hidden border border-surface-container shrink-0 bg-surface-dim hover:opacity-90 transition-opacity"
                          >
                            <Image src={url} alt={`${item.title} ${idx + 1}`} fill unoptimized={url.startsWith("data:")} className="object-cover" />
                          </a>
                        ))}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-surface-container/60 text-xs text-surface-tint">
                        <p className="max-w-2xl text-on-surface-variant line-clamp-2">{item.description}</p>
                        <div className="shrink-0 text-right">
                          <p className="font-bold text-on-surface">{seller?.name || "Seller"}</p>
                          <p>{seller?.email || item.seller_id}</p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* CONVERSATIONS TAB */}
        {activeTab === "conversations" && (
          <div className="bg-surface-bright border border-surface-container rounded-2xl overflow-hidden shadow-sm animate-slide-in">
            <div className="p-6 border-b border-surface-container bg-surface-dim/30">
              <h2 className="text-xl font-bold text-on-surface">Buyer &amp; Seller Conversations (Read-Only)</h2>
              <p className="text-xs text-surface-tint mt-1">Inspect chat threads for disputes, offers, or off-platform circumvention attempts.</p>
            </div>

            {conversations.length === 0 ? (
              <div className="p-16 text-center text-surface-tint text-sm">No conversations yet.</div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-12 min-h-[520px]">
                {/* Left: conversation list */}
                <div className="md:col-span-5 border-b md:border-b-0 md:border-r border-surface-container max-h-[600px] overflow-y-auto divide-y divide-surface-container">
                  {conversations.map((conv) => {
                    const listing = Array.isArray(conv.listing) ? conv.listing[0] : conv.listing;
                    const buyer = Array.isArray(conv.buyer) ? conv.buyer[0] : conv.buyer;
                    const seller = Array.isArray(conv.seller) ? conv.seller[0] : conv.seller;
                    const isSelected = selectedConv?.id === conv.id;

                    return (
                      <button
                        key={conv.id}
                        type="button"
                        onClick={() => handleSelectConversation(conv)}
                        className={`w-full text-left p-4 transition-colors cursor-pointer ${isSelected ? "bg-primary/5 border-l-4 border-l-primary" : "hover:bg-surface-dim/40"}`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="font-bold text-sm text-on-surface truncate">
                            {listing?.title || `Listing #${conv.listing_id}`}
                          </span>
                          {conv.last_offer_status && (
                            <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-surface-dim text-surface-tint shrink-0">
                              {conv.last_offer_status}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-surface-tint truncate">
                          Buyer: <strong className="text-on-surface">{buyer?.name || conv.buyer_id.slice(0, 8)}</strong> • Seller: <strong className="text-on-surface">{seller?.name || conv.seller_id.slice(0, 8)}</strong>
                        </p>
                        {conv.last_message && (
                          <p className="text-xs text-on-surface-variant truncate mt-1">{conv.last_message}</p>
                        )}
                        <p className="text-[11px] text-surface-tint mt-1">
                          #{conv.id} • {new Date(conv.last_message_at || conv.created_at).toLocaleString()}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {/* Right: thread messages */}
                <div className="md:col-span-7 flex flex-col bg-surface/40 max-h-[600px]">
                  {!selectedConv ? (
                    <div className="flex-1 flex items-center justify-center p-10 text-sm text-surface-tint">
                      Select a conversation on the left to inspect its messages.
                    </div>
                  ) : (
                    <>
                      <div className="p-4 border-b border-surface-container bg-white flex flex-wrap items-center justify-between gap-2">
                        {(() => {
                          const listing = Array.isArray(selectedConv.listing) ? selectedConv.listing[0] : selectedConv.listing;
                          const buyer = Array.isArray(selectedConv.buyer) ? selectedConv.buyer[0] : selectedConv.buyer;
                          const seller = Array.isArray(selectedConv.seller) ? selectedConv.seller[0] : selectedConv.seller;
                          return (
                            <>
                              <div>
                                <Link
                                  href={buildItemPath(selectedConv.listing_id, listing?.title || "")}
                                  target="_blank"
                                  className="font-bold text-sm text-primary hover:underline"
                                >
                                  {listing?.title || `Listing #${selectedConv.listing_id}`}
                                </Link>
                                <p className="text-xs text-surface-tint">
                                  Buyer: {buyer?.name || selectedConv.buyer_id} ({buyer?.email || "—"}) • Seller: {seller?.name || selectedConv.seller_id} ({seller?.email || "—"})
                                </p>
                              </div>
                              <span className="text-xs font-mono text-surface-tint">Conv #{selectedConv.id}</span>
                            </>
                          );
                        })()}
                      </div>

                      <div className="flex-1 overflow-y-auto p-4 space-y-3">
                        {loadingMessages ? (
                          <p className="text-sm text-surface-tint text-center py-8">Loading messages...</p>
                        ) : convMessages.length === 0 ? (
                          <p className="text-sm text-surface-tint text-center py-8">No messages in this conversation.</p>
                        ) : (
                          convMessages.map((msg) => {
                            const isBuyerMsg = msg.sender_id === selectedConv.buyer_id;
                            return (
                              <div key={msg.id} className={`flex flex-col ${isBuyerMsg ? "items-start" : "items-end"}`}>
                                <div className={`max-w-[82%] rounded-xl px-4 py-2.5 text-sm border ${isBuyerMsg ? "bg-white border-surface-container text-on-surface" : "bg-primary/10 border-primary/20 text-on-surface"}`}>
                                  <div className="flex items-center gap-2 mb-1">
                                    <span className={`text-[10px] font-bold uppercase ${isBuyerMsg ? "text-blue-600" : "text-primary"}`}>
                                      {isBuyerMsg ? "Buyer" : "Seller"}
                                    </span>
                                    <span className="text-[10px] text-surface-tint">
                                      {new Date(msg.timestamp).toLocaleString()}
                                    </span>
                                  </div>
                                  {msg.offer_amount ? (
                                    <p className="font-bold text-primary">
                                      Offer: Rs {Number(msg.offer_amount).toLocaleString()} {msg.offer_status ? `(${msg.offer_status})` : ""}
                                    </p>
                                  ) : null}
                                  {msg.text && <p className="whitespace-pre-wrap break-words">{msg.text}</p>}
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* PAYOUTS TAB */}
        {activeTab === "payouts" && (
          <div className="bg-surface-bright border border-surface-container rounded-2xl overflow-hidden shadow-sm animate-slide-in">
            <div className="p-6 border-b border-surface-container bg-surface-dim/30 flex items-center justify-between">
              <h2 className="text-xl font-bold text-on-surface">Payout Requests</h2>
            </div>

            {withdrawals.length === 0 ? (
               <div className="p-16 text-center">
                 <div className="h-16 w-16 bg-surface-dim rounded-full flex items-center justify-center mx-auto mb-4">
                   <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-brand-green"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
                 </div>
                 <h3 className="text-lg font-bold text-on-surface mb-1">All Caught Up!</h3>
                 <p className="text-surface-tint text-sm">There are no pending withdrawal requests at the moment.</p>
               </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-surface-dim/50 border-b border-surface-container text-xs uppercase font-bold text-surface-tint">
                    <tr>
                      <th className="px-6 py-4">Requested</th>
                      <th className="px-6 py-4">User</th>
                      <th className="px-6 py-4">Bank Details</th>
                      <th className="px-6 py-4 text-right">Amount</th>
                      <th className="px-6 py-4 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-surface-container">
                    {withdrawals.map((tx: any) => {
                      const user = Array.isArray(tx.wallet?.user) ? tx.wallet.user[0] : tx.wallet?.user;
                      const amount = Math.abs(tx.amount);
                      
                      return (
                        <tr key={tx.id} className="hover:bg-surface-dim/30 transition-colors group">
                          <td className="px-6 py-4 whitespace-nowrap text-surface-tint">
                            {new Date(tx.created_at).toLocaleString()}
                          </td>
                          <td className="px-6 py-4">
                            <p className="font-bold text-on-surface">{user?.name || 'Unknown'}</p>
                            <p className="text-xs text-surface-tint">{user?.email}</p>
                          </td>
                          <td className="px-6 py-4">
                            {user?.bank_account_number ? (
                              <div className="space-y-1">
                                <p className="text-xs font-bold text-primary uppercase">{user.bank_name}</p>
                                <p className="text-sm font-medium text-on-surface">{user.bank_account_title}</p>
                                <p className="text-sm font-mono text-surface-tint bg-surface-dim px-2 py-1 rounded inline-block">
                                  {user.bank_account_number}
                                </p>
                              </div>
                            ) : (
                              <span className="text-red-500 text-xs font-bold bg-red-50 px-2 py-1 rounded">No Bank Details</span>
                            )}
                          </td>
                          <td className="px-6 py-4 text-right">
                            <p className="font-bold text-lg text-on-surface">Rs {amount.toLocaleString()}</p>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex flex-col gap-2 items-center">
                              <Button 
                                onPress={() => handleMarkTransferred(tx.id)}
                                isDisabled={!user?.bank_account_number || actionLoading === `transfer-${tx.id}`}
                                className="w-full font-bold text-xs bg-brand-green hover:bg-green-600 text-white shadow-sm border-none disabled:opacity-50"
                              >
                                {actionLoading === `transfer-${tx.id}` ? 'Processing...' : 'Mark Transferred'}
                              </Button>
                              <Button 
                                onPress={() => handleRejectPayout(tx.id)}
                                isDisabled={actionLoading === `reject-${tx.id}`}
                                variant="outline"
                                className="w-full font-bold text-xs bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 shadow-sm disabled:opacity-50"
                              >
                                {actionLoading === `reject-${tx.id}` ? 'Processing...' : 'Reject & Refund'}
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* DISPUTES TAB */}
        {activeTab === "disputes" && (
          <div className="bg-surface-bright border border-surface-container rounded-2xl overflow-hidden shadow-sm animate-slide-in">
             <div className="p-6 border-b border-surface-container bg-surface-dim/30 flex items-center justify-between">
              <h2 className="text-xl font-bold text-on-surface">Open Disputes</h2>
            </div>

            {disputes.length === 0 ? (
               <div className="p-16 text-center">
                 <div className="h-16 w-16 bg-surface-dim rounded-full flex items-center justify-center mx-auto mb-4">
                   <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-brand-green"><path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z"/><path d="m9 12 2 2 4-4"/></svg>
                 </div>
                 <h3 className="text-lg font-bold text-on-surface mb-1">No Active Disputes</h3>
                 <p className="text-surface-tint text-sm">Buyers and sellers are resolving issues smoothly!</p>
               </div>
            ) : (
              <div className="p-6 grid grid-cols-1 gap-6">
                {disputes.map((d: any) => {
                  const tx = d.transaction;
                  const buyer = Array.isArray(tx.buyer) ? tx.buyer[0] : tx.buyer;
                  const seller = Array.isArray(tx.seller) ? tx.seller[0] : tx.seller;
                  const listingTitle = Array.isArray(tx.listing) ? tx.listing[0]?.title : tx.listing?.title;
                  
                  return (
                    <div key={d.id} className="border border-red-200 bg-red-50/30 rounded-xl p-6">
                      <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <span className="bg-red-100 text-red-700 text-[10px] font-bold uppercase px-2 py-0.5 rounded">Dispute #{d.id}</span>
                            <span className="text-xs text-surface-tint">{new Date(d.created_at).toLocaleString()}</span>
                          </div>
                          <h3 className="text-lg font-bold text-on-surface">{listingTitle}</h3>
                          <p className="text-sm font-medium text-surface-tint mt-1">Escrow Amount: <strong className="text-primary">Rs {tx.agreed_amount.toLocaleString()}</strong></p>
                        </div>
                        <div className="flex gap-2">
                           <Button 
                             onPress={() => handleResolveDispute(d.id, "refund_buyer")}
                             isDisabled={!!actionLoading}
                             className="font-bold bg-red-600 hover:bg-red-700 text-white shadow-sm border-none disabled:opacity-50"
                           >
                             Refund Buyer
                           </Button>
                           <Button 
                             onPress={() => handleResolveDispute(d.id, "pay_seller")}
                             isDisabled={!!actionLoading}
                             className="font-bold bg-primary hover:bg-primary-container text-on-primary shadow-sm border-none disabled:opacity-50"
                           >
                             Release to Seller
                           </Button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6 pt-6 border-t border-red-100">
                        <div>
                          <p className="text-xs font-bold text-surface-tint uppercase mb-2">Complaint Details</p>
                          <div className="bg-white border border-red-100 rounded-lg p-4">
                            <p className="text-sm font-bold text-on-surface mb-1">Reason: {d.reason}</p>
                            <p className="text-sm text-surface-tint">"{d.description}"</p>
                          </div>
                        </div>
                        <div className="flex gap-4">
                          <div className="flex-1">
                            <p className="text-xs font-bold text-surface-tint uppercase mb-2">Buyer</p>
                            <div className="bg-white border border-surface-container rounded-lg p-3">
                              <p className="text-sm font-bold text-on-surface">{buyer?.name}</p>
                              <p className="text-xs text-surface-tint">{buyer?.email}</p>
                            </div>
                          </div>
                          <div className="flex-1">
                            <p className="text-xs font-bold text-surface-tint uppercase mb-2">Seller</p>
                            <div className="bg-white border border-surface-container rounded-lg p-3">
                              <p className="text-sm font-bold text-on-surface">{seller?.name}</p>
                              <p className="text-xs text-surface-tint">{seller?.email}</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
