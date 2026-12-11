import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy | Curio",
  description: "Curio's Privacy Policy and data handling practices.",
};

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-surface font-sans flex flex-col">
      <Header showSearch={true} />

      <div className="flex-1 max-w-4xl mx-auto px-6 py-12 md:py-20 animate-fade-in w-full">
        <h1 className="text-4xl md:text-5xl font-serif font-medium text-primary mb-4 tracking-tight">Privacy Policy</h1>
        <p className="text-surface-tint mb-12">Effective date: November 1, 2026</p>

        <div className="prose prose-p:text-on-surface-variant prose-headings:text-primary prose-headings:font-serif prose-headings:font-bold max-w-none space-y-6">
          <h2>1. Information We Collect</h2>
          <p>
            When you use Curio (operated by AltaServ (Private) Limited), we collect information you provide directly,
            including your name, email address, phone number, shipping address, and — for sellers — identity verification
            details (13-digit Pakistani CNIC) and Pakistani bank account/IBAN details required for KYC and payout disbursement.
            Payment card and wallet credentials are processed directly by our licensed payment gateway partners (Swich);
            Curio never stores card numbers or CVVs.
          </p>

          <h2>2. How We Use Your Information</h2>
          <p>
            We use your information to operate the Curio marketplace, verify seller identities (KYC/anti-fraud), facilitate
            orders and tracked shipping, process payouts and refunds, resolve disputes or card chargebacks, and send order notifications.
          </p>

          <h2>3. Information Sharing</h2>
          <p>
            We share only the minimum information required to fulfill orders (such as providing the buyer&apos;s delivery address
            to the seller and courier) or to comply with payment gateway, acquiring bank, and regulatory compliance requests.
            We never sell your personal data to third parties.
          </p>

          <h2>4. Data Security &amp; Retention</h2>
          <p>
            All platform traffic is encrypted via HTTPS/TLS, and database access is protected with Row Level Security (RLS).
            Transaction, courier tracking, and KYC records are retained as required for dispute resolution, chargeback representment,
            and applicable Pakistani legal obligations.
          </p>

          <h2>5. Your Rights</h2>
          <p>
            You may review or update your account details in Profile Settings, or contact{" "}
            <a href="mailto:support@altaserv.co.uk" className="text-primary underline">support@altaserv.co.uk</a>{" "}
            for privacy requests.
          </p>
        </div>
      </div>

      <Footer />
    </main>
  );
}
