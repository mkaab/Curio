import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import Link from "next/link";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Seller Agreement & Payout Policy | Curio",
  description: "Curio's Seller Agreement covering KYC, authenticity, payouts, reserves, and chargeback liability.",
};

export default function SellerAgreementPage() {
  return (
    <main className="min-h-screen bg-surface font-sans flex flex-col">
      <Header showSearch={true} />

      <div className="flex-1 max-w-4xl mx-auto px-6 py-12 md:py-20 animate-fade-in w-full">
        <h1 className="text-4xl md:text-5xl font-serif font-medium text-primary mb-4 tracking-tight">
          Seller Agreement &amp; Payout Policy
        </h1>
        <p className="text-surface-tint mb-12">Effective date: November 1, 2026</p>

        <div className="prose prose-p:text-on-surface-variant prose-headings:text-primary prose-headings:font-serif prose-headings:font-bold max-w-none space-y-6">
          <p>
            This Seller Agreement (&ldquo;Agreement&rdquo;) governs your participation as a seller on the Curio marketplace
            (<strong>curiopk.com</strong>), operated by <strong>AltaServ (Private) Limited</strong> (&ldquo;Curio&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;).
            By publishing a listing on Curio, you agree to be bound by this Agreement alongside our{" "}
            <Link href="/terms" className="text-primary underline">Terms of Service</Link>.
          </p>

          <h2>1. Role of Curio &amp; Transaction Structure</h2>
          <p>
            Curio operates a curated pre-loved fashion and lifestyle marketplace. For all online card and digital wallet
            purchases conducted on the platform, <strong>AltaServ (Private) Limited acts as the Merchant of Record and authorized
            commercial facilitator</strong>: we collect buyer payments at checkout, enforce Buyer Protection and refund policies,
            manage order disputes, and settle net seller proceeds to verified sellers strictly upon fulfillment and delivery.
            Curio is not an open payment aggregator and does not process payments for external websites or off-platform merchants.
          </p>

          <h2>2. Mandatory Seller KYC &amp; Verification</h2>
          <p>
            Before publishing any listing or receiving payouts, every seller must complete identity verification (KYC):
          </p>
          <ul>
            <li>Submit a valid, unique <strong>13-digit Pakistani CNIC</strong> (one CNIC per seller account; enforced at the database level).</li>
            <li>Provide a verified email address and mobile contact number.</li>
            <li>Register a Pakistani bank account / IBAN whose <strong>Account Title matches the seller&apos;s verified CNIC name</strong>.</li>
            <li>For high-value listings or risk reviews, Curio may require additional government ID photo verification and proof of purchase/ownership prior to payout release.</li>
          </ul>

          <h2>3. Fees &amp; Transparent Pricing</h2>
          <ul>
            <li><strong>Seller Commission:</strong> 0% commission — listing items on Curio is free for sellers.</li>
            <li><strong>Shipping Fee:</strong> Buyers pay a flat <strong>PKR 250</strong> shipping fee at checkout, which is passed through to the seller as part of the seller payout to cover tracked courier dispatch.</li>
            <li><strong>Curio Fees:</strong> Buyers pay a clearly itemized platform fee (&ldquo;Curio Fees&rdquo;) displayed on every product card, item page, and checkout summary prior to payment.</li>
          </ul>

          <h2>4. Brand Authenticity &amp; Anti-Counterfeit Rules</h2>
          <p>
            Counterfeit, replica, or unauthentic items are strictly prohibited on Curio.
          </p>
          <ul>
            <li>Every listing must include at least <strong>3 clear, original photos</strong> of the actual item in the seller&apos;s possession.</li>
            <li>For branded or designer items, sellers must include close-up photographs of <strong>brand labels, care tags, stitching, and serial/authenticity codes</strong> where applicable.</li>
            <li>Listings flagged as high-value branded items undergo manual admin review before or during active listing.</li>
            <li>If an item is found to be counterfeit or materially misrepresented, the buyer receives a <strong>full refund</strong>, the seller forfeits payout, and the seller&apos;s account is permanently suspended.</li>
          </ul>

          <h2>5. Fulfillment &amp; Shipping Obligations</h2>
          <p>
            Sellers must package items securely and dispatch within <strong>3 business days</strong> of payment confirmation
            using a trackable Pakistani courier (e.g., TCS, Leopards, PostEx, Trax) and upload the valid tracking ID on Curio.
            Orders not shipped within <strong>5 business days</strong> are automatically cancelled and refunded in full to the buyer.
          </p>

          <h2>6. How &amp; When Sellers Get Paid (Payout Schedule &amp; Holds)</h2>
          <ul>
            <li><strong>Delivery Hold:</strong> Buyer funds are held in Curio&apos;s settlement account during transit and are never released before delivery.</li>
            <li><strong>Wallet Credit:</strong> Seller proceeds (<code>agreed_amount + PKR 250 shipping</code>) are credited to the seller&apos;s Curio Wallet only after the buyer confirms receipt, or <strong>7 days after tracked shipment</strong> if no dispute is opened.</li>
            <li><strong>Settlement Reserve:</strong> For new sellers, high-value items, or card-funded orders, Curio reserves the right to apply a <strong>7 to 14 day settlement hold/reserve</strong> to cover potential returns or card disputes.</li>
            <li><strong>Bank Disbursement:</strong> Sellers request payouts from their Curio Wallet to their verified Pakistani bank account/IBAN. Curio&apos;s operations team verifies the bank details and processes disbursements via bank transfer within <strong>3–5 business days</strong>.</li>
          </ul>

          <h2>7. Chargeback Policy &amp; Seller Liability (120-Day Window)</h2>
          <p>
            While Curio provides buyers with a fast-track <strong>48-hour Buyer Protection dispute window</strong> after delivery,
            cardholders retain statutory and card-network (Visa/Mastercard) chargeback rights for up to <strong>120 days</strong> from the transaction or expected delivery date.
          </p>
          <ul>
            <li><strong>Evidence &amp; Representment:</strong> Curio retains courier proof of delivery (POD), tracking logs, listing photos, seller KYC records, and on-platform chat logs to contest invalid or friendly-fraud chargebacks.</li>
            <li><strong>Seller Liability &amp; Clawback:</strong> If a valid chargeback is upheld due to seller non-delivery, counterfeit goods, or items materially not as described, the seller is financially liable for the disputed transaction amount plus any applicable bank/card-network chargeback fee.</li>
            <li><strong>Recovery:</strong> Curio is authorized to deduct upheld chargeback amounts from the seller&apos;s Curio Wallet balance, pending payouts, or settlement reserve, and to invoice/recover any negative balance from the verified seller.</li>
          </ul>

          <h2>8. Anti-Circumvention (No Off-Platform Deals)</h2>
          <p>
            Curio&apos;s in-app chat is strictly for answering item questions and negotiating offers completed on Curio.
            Sharing phone numbers, WhatsApp links, personal bank/wallet details, or directing buyers to pay outside Curio
            is strictly prohibited, voids Buyer Protection, and results in immediate account suspension.
          </p>
        </div>
      </div>

      <Footer />
    </main>
  );
}
