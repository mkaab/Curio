import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Return & Refund Policy | Curio",
  description: "Curio's Return, Refund, and Buyer Protection Policy.",
};

export default function ReturnsPage() {
  return (
    <main className="min-h-screen bg-surface font-sans flex flex-col">
      <Header showSearch={true} />

      <div className="flex-1 max-w-4xl mx-auto px-6 py-12 md:py-20 animate-fade-in w-full">
        <h1 className="text-4xl md:text-5xl font-serif font-medium text-primary mb-4 tracking-tight">Return &amp; Refund Policy</h1>
        <p className="text-surface-tint mb-12">Effective date: November 1, 2026</p>

        <div className="prose prose-p:text-on-surface-variant prose-headings:text-primary prose-headings:font-serif prose-headings:font-bold max-w-none space-y-6">
          <h2>1. Eligibility for Returns &amp; Refunds</h2>
          <p>
            Because Curio is a pre-loved peer-to-peer marketplace, purchases are generally final once delivered as described.
            We do not accept returns solely for sizing preference or change of mind.
          </p>

          <h2>2. Buyer Protection (When You Get a Full Refund)</h2>
          <p>
            You are eligible for a full refund (including the item price, PKR 250 shipping fee, and Curio Fees) if the item you receive is:
          </p>
          <ul>
            <li>Significantly not as described in the listing.</li>
            <li>Damaged during transit.</li>
            <li>Counterfeit or inauthentic.</li>
            <li>Never shipped by the seller within 5 business days or lost in transit by the courier.</li>
          </ul>

          <h2>3. Fast-Track Dispute Window (48 Hours)</h2>
          <p>
            To freeze seller payout immediately, open a <strong>Dispute</strong> within <strong>48 hours</strong> of the item
            being delivered via <strong>Profile &gt; Orders &gt; Open Dispute</strong> with supporting photos and details.
            This 48-hour window enables fast in-platform resolution and does not limit your statutory or card-issuer chargeback rights.
          </p>

          <h2>4. Return Shipping &amp; Refund Timeline</h2>
          <p>
            Once Curio approves your dispute, we provide return instructions. You must ship the item back via a trackable courier
            within <strong>3 business days</strong> and upload the tracking number. Once return delivery is confirmed (or immediately
            for non-delivery/lost-in-transit claims), your refund is processed back to your <strong>original payment method within 5–7 business days</strong>.
          </p>
        </div>
      </div>

      <Footer />
    </main>
  );
}
