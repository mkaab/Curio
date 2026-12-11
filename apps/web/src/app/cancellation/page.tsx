import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Cancellation Policy | Curio",
  description: "Curio's Order Cancellation Policy.",
};

export default function CancellationPage() {
  return (
    <main className="min-h-screen bg-surface font-sans flex flex-col">
      <Header showSearch={true} />

      <div className="flex-1 max-w-4xl mx-auto px-6 py-12 md:py-20 animate-fade-in w-full">
        <h1 className="text-4xl md:text-5xl font-serif font-medium text-primary mb-4 tracking-tight">Cancellation Policy</h1>
        <p className="text-surface-tint mb-12">Effective date: November 1, 2026</p>

        <div className="prose prose-p:text-on-surface-variant prose-headings:text-primary prose-headings:font-serif prose-headings:font-bold max-w-none space-y-6">
          <h2>1. Buyer Cancellations</h2>
          <p>
            You may cancel an order at any point <strong>before the seller marks the item as &ldquo;Shipped&rdquo;</strong>.
            Pre-shipment cancellations are processed immediately and refunded in full (including shipping and Curio Fees) to your original payment method.
          </p>
          <p>
            Once a seller has dispatched the parcel and uploaded a valid tracking number, the order <strong>cannot be cancelled</strong>.
            If an issue arises upon delivery, please follow our Return &amp; Refund Policy.
          </p>

          <h2>2. Seller Cancellations</h2>
          <p>
            Sellers may cancel an order prior to dispatch if the item is unavailable or damaged before shipping.
            Buyers receive an immediate full refund. Repeated seller cancellations result in account suspension.
          </p>

          <h2>3. Automatic Non-Shipment Cancellation</h2>
          <p>
            Sellers are required to ship within <strong>3 business days</strong>. If a seller fails to ship and upload valid tracking
            within <strong>5 business days</strong> of purchase, Curio automatically cancels the order and issues a full refund to the buyer.
          </p>

          <h2>4. Refund Processing Time</h2>
          <p>
            Once a cancellation is confirmed, Curio initiates the refund immediately. Depending on your bank or card issuer,
            funds reflect back to your <strong>original payment method within 5–7 business days</strong>.
          </p>
        </div>
      </div>

      <Footer />
    </main>
  );
}
