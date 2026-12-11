import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import Link from "next/link";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service | Curio",
  description: "Curio's Terms of Service, fee disclosures, chargeback policy, and user agreement.",
};

export default function TermsPage() {
  return (
    <main className="min-h-screen bg-surface font-sans flex flex-col">
      <Header showSearch={true} />

      <div className="flex-1 max-w-4xl mx-auto px-6 py-12 md:py-20 animate-fade-in w-full">
        <h1 className="text-4xl md:text-5xl font-serif font-medium text-primary mb-4 tracking-tight">Terms of Service</h1>
        <p className="text-surface-tint mb-12">Effective date: November 1, 2026</p>

        <div className="prose prose-p:text-on-surface-variant prose-headings:text-primary prose-headings:font-serif prose-headings:font-bold max-w-none space-y-6">
          <h2>1. Acceptance of Terms</h2>
          <p>
            By accessing or using the Curio marketplace (<strong>curiopk.com</strong>), operated by{" "}
            <strong>AltaServ (Private) Limited</strong> (&ldquo;Curio&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;), you agree to be bound by these Terms of Service
            and, if you list items for sale, our{" "}
            <Link href="/seller-agreement" className="text-primary underline">Seller Agreement &amp; Payout Policy</Link>.
          </p>

          <h2>2. User Accounts &amp; Seller KYC</h2>
          <p>
            You are responsible for safeguarding your account credentials and all activity under your account.
            All sellers must complete mandatory identity verification (valid, unique 13-digit Pakistani CNIC and verified bank account details matching the seller&apos;s identity) before listing items or receiving payouts.
          </p>

          <h2>3. Marketplace Role, Payments &amp; Fees</h2>
          <p>
            Curio is a curated peer-to-peer marketplace for pre-loved fashion and lifestyle items. For all online orders,
            <strong> AltaServ (Private) Limited acts as the Merchant of Record and authorized commercial facilitator</strong>:
            we collect buyer payment at checkout via our licensed payment gateway partners, hold funds securely until delivery
            is confirmed, enforce refund and dispute policies, and settle net proceeds to verified sellers.
          </p>
          <ul>
            <li><strong>0% Seller Commission:</strong> Listing items on Curio is free for sellers, with no commission deducted from the agreed item price.</li>
            <li><strong>Curio Fees (Buyer Fee):</strong> Buyers pay a clearly itemized platform fee (&ldquo;Curio Fees&rdquo;) displayed upfront on every product card, listing page, and checkout summary to cover secure payment processing, escrow handling, and Buyer Protection.</li>
            <li><strong>Shipping Fee:</strong> Buyers pay a standardized flat <strong>PKR 250</strong> shipping fee at checkout, passed through to the seller for tracked courier delivery.</li>
          </ul>

          <h2>4. Brand Authenticity &amp; Prohibited Items</h2>
          <p>
            Users may not list illegal, stolen, counterfeit, or replica items. Branded items must include clear close-up photos
            of original brand tags, labels, and relevant authenticity markings. Curio moderates high-value branded listings and
            immediately removes suspected counterfeits, issues full buyer refunds, and permanently suspends offending accounts.
          </p>

          <h2>5. On-Platform Transactions &amp; Chat Rules (Anti-Circumvention)</h2>
          <p>
            Direct messaging is provided solely to answer product questions and negotiate offers completed through Curio&apos;s checkout.
            Sharing personal phone numbers, WhatsApp details, external payment links, or bank accounts to transact off-platform is
            strictly prohibited, voids all Buyer Protection, and may result in immediate account termination.
          </p>

          <h2>6. Disputes, Refunds &amp; Chargebacks</h2>
          <p>
            Buyers may open a fast-track Buyer Protection dispute within <strong>48 hours of delivery</strong> if an item is
            damaged, counterfeit, or significantly not as described. Approved refunds are issued to the original payment method
            within <strong>5–7 business days</strong>. See our{" "}
            <Link href="/returns" className="text-primary underline">Return &amp; Refund Policy</Link> and{" "}
            <Link href="/cancellation" className="text-primary underline">Cancellation Policy</Link>.
          </p>
          <p>
            <strong>Card Network Chargebacks (Up to 120 Days):</strong> Our 48-hour dispute window is a fast-track resolution
            mechanism and does not restrict statutory or card-network chargeback rights (up to 120 days). Curio maintains courier
            proof of delivery, tracking records, and platform logs to contest invalid chargebacks. Where a valid chargeback arises
            from seller non-delivery, counterfeit goods, or misrepresentation, liability rests with the seller under our{" "}
            <Link href="/seller-agreement" className="text-primary underline">Seller Agreement</Link>, and Curio may recover the
            disputed amount from the seller&apos;s wallet balance, reserves, or pending payouts.
          </p>
        </div>
      </div>

      <Footer />
    </main>
  );
}
