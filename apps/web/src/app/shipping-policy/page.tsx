import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Shipping Policy | Curio",
  description: "Curio's Shipping Policy and delivery guidelines.",
};

export default function ShippingPolicyPage() {
  return (
    <main className="min-h-screen bg-surface font-sans flex flex-col">
      <Header showSearch={true} />

      <div className="flex-1 max-w-4xl mx-auto px-6 py-12 md:py-20 animate-fade-in w-full">
        <h1 className="text-4xl md:text-5xl font-serif font-medium text-primary mb-4 tracking-tight">Shipping Policy</h1>
        <p className="text-surface-tint mb-12">Effective date: November 1, 2026</p>

        <div className="prose prose-p:text-on-surface-variant prose-headings:text-primary prose-headings:font-serif prose-headings:font-bold max-w-none space-y-6">
          <h2>1. Standardized Nationwide Shipping Fee</h2>
          <p>
            Curio applies a flat <strong>PKR 250 nationwide shipping fee</strong> on all orders across Pakistan.
            This fee is clearly displayed on every listing page and checkout summary, and is passed through to the seller
            upon delivery to cover tracked courier shipping.
          </p>

          <h2>2. Dispatch &amp; Tracking Requirements</h2>
          <p>
            Sellers must securely package the item and dispatch it within <strong>3 business days</strong> of payment confirmation
            using a trackable courier service (e.g., TCS, Leopards, PostEx, Trax) and upload the tracking number in{" "}
            <strong>Profile &gt; Orders</strong>. Typical delivery across major Pakistani cities takes 2–5 business days after dispatch.
          </p>

          <h2>3. Buyer Address Accuracy</h2>
          <p>
            Buyers must provide a complete, accurate shipping address and reachable phone number at checkout.
            Curio cannot be held responsible for delays or failed deliveries caused by an incorrect address submitted by the buyer.
          </p>

          <h2>4. Non-Shipment &amp; Lost Packages</h2>
          <p>
            If a seller does not ship and provide tracking within <strong>5 business days</strong>, the order is cancelled and
            refunded in full to your original payment method within <strong>5–7 business days</strong>.
            If a tracked parcel is confirmed lost in transit by the courier, Curio issues a full refund under Buyer Protection.
          </p>
        </div>
      </div>

      <Footer />
    </main>
  );
}
