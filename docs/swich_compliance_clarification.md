# Curio (AltaServ (Private) Limited) — Card Payment Compliance Clarification

**Merchant:** AltaServ (Private) Limited (operating **Curio**, [https://curiopk.com](https://curiopk.com))  
**Subject:** Point-by-Point Clarification & Remediation for Card Payment Enablement  

Thank you for the detailed compliance review. Below is our point-by-point clarification along with the live policy and platform updates completed on **curiopk.com** to address every item raised by the acquiring bank / risk team.

---

### 1. Marketplace / Merchant-of-Record Model (Not an Open Payment Aggregator)
**Concern:** *Curio collects buyers' money and pays it out to other sellers, which makes it an aggregator.*  
**Clarification & Action Taken:**
- Curio is **not** an open payment aggregator or Payment Facilitator (PF). We do not provide payment gateway services, APIs, or checkout processing to external websites or third-party merchants.
- **AltaServ (Private) Limited acts as the Merchant of Record (MoR) and authorized commercial marketplace facilitator** solely for orders placed on `curiopk.com` (operating under the standard C2C marketplace model used by Vinted and Depop).
- AltaServ (Private) Limited controls checkout pricing, collects buyer funds into its corporate settlement account, enforces unified Refund/Return/Buyer Protection policies, manages all customer disputes and chargeback representment, and settles net proceeds to verified individual sellers strictly after confirmed delivery under a binding Seller Agreement.
- Updated in [https://curiopk.com/terms](https://curiopk.com/terms) (Section 3) and [https://curiopk.com/seller-agreement](https://curiopk.com/seller-agreement) (Section 1).

---

### 2. Formal Seller Agreement
**Concern:** *There is no seller agreement.*  
**Action Taken:**
- Published a comprehensive, dedicated **Seller Agreement & Payout Policy** at [https://curiopk.com/seller-agreement](https://curiopk.com/seller-agreement), linked directly in the global site footer and referenced in our Terms of Service.
- Covers Merchant-of-Record structure, mandatory seller KYC, fee transparency, brand authenticity, dispatch SLAs, payout schedules, settlement reserves, 120-day chargeback liability & clawback, and anti-circumvention.

---

### 3. Seller Payout Timing & Method
**Concern:** *It doesn't say how or when sellers get paid.*  
**Action Taken:**
- Explicitly documented in [https://curiopk.com/seller-agreement](https://curiopk.com/seller-agreement) (Section 6):
  - Funds are held in AltaServ's settlement account throughout transit and are **never released prior to delivery**.
  - Net seller proceeds (`agreed_amount + PKR 250 shipping`) are credited to the seller's internal wallet only upon buyer delivery confirmation (or 7 days post-tracked shipment with no open dispute).
  - For new sellers, high-value items, or card-funded orders, Curio reserves a **7–14 day settlement hold/reserve** before payout release.
  - Payouts are disbursed via bank transfer to the seller's verified Pakistani bank account/IBAN (matching their verified CNIC name) within **3–5 business days** of withdrawal request after manual operations review.

---

### 4 & 5. Chargeback Policy, Liability & 48-Hour vs. 120-Day Window
**Concern:** *There is no chargeback policy, so Curio carries full liability; buyers get a 48-hour dispute window, while card chargebacks can arrive up to 120 days later.*  
**Action Taken:**
- Added explicit **Chargeback Policy & Seller Liability** clauses in both [https://curiopk.com/terms](https://curiopk.com/terms) (Section 6) and [https://curiopk.com/seller-agreement](https://curiopk.com/seller-agreement) (Section 7):
  - Clarified that the **48-hour Buyer Protection window** is solely a fast-track in-platform dispute mechanism to freeze seller payout immediately and does **not** restrict cardholder chargeback rights (up to 120 days under Visa/Mastercard rules).
  - **Representment Controls:** Curio retains courier tracking numbers, Proof of Delivery (POD), timestamped listing photos, buyer delivery confirmations, seller KYC records, and on-platform chat logs to contest invalid or friendly-fraud chargebacks.
  - **Seller Liability & Clawback:** Sellers are contractually liable for valid chargebacks caused by non-delivery, counterfeit goods, or materially not-as-described items (including applicable chargeback fees). Curio is authorized to recover chargeback amounts from the seller's wallet balance, settlement reserves, pending payouts, or direct recovery against the verified seller.

---

### 6. Seller KYC Controls
**Concern:** *Sellers have no KYC.*  
**Clarification & Action Taken:**
- All sellers on Curio are blocked at the application and database layer from publishing any listing until they complete **Pakistani CNIC (13-digit National ID) verification**.
- Each CNIC is enforced as strictly unique in our database (`cnic_unique` constraint) and locked once verified.
- Payouts are manually reviewed by Curio operations and disbursed only to Pakistani bank accounts/IBANs whose account title matches the seller's verified CNIC identity.
- Documented clearly in [https://curiopk.com/seller-agreement](https://curiopk.com/seller-agreement) (Section 2) and [https://curiopk.com/privacy](https://curiopk.com/privacy) (Section 1).

---

### 7. Transparent Fee Disclosures (Removed "Zero Fees" Ambiguity)
**Concern:** *It says "zero fees" but charges buyers a hidden fee.*  
**Action Taken:**
- Replaced ambiguous `"Zero fees"` / `"Zero Listing Fees"` wording across the homepage and How It Works page with **"0% Seller Commission"** / **"Free to list"** so it is unmistakable that zero commission applies strictly to sellers.
- **Curio Fees** (charged to buyers) are never hidden: every product card on the homepage/search displays both the item price and the `incl.` total, every item page displays a breakdown tooltip + Buyer Protection modal, and the checkout Order Summary itemizes **Item Price**, **Curio Fees**, **Shipping (PKR 250)**, and **Total** before payment.
- Documented explicitly in [https://curiopk.com/terms](https://curiopk.com/terms) (Section 3) and [https://curiopk.com/seller-agreement](https://curiopk.com/seller-agreement) (Section 3).

---

### 8. Brand Authenticity & Anti-Counterfeit Policy
**Concern:** *There's no authenticity check on branded used items.*  
**Action Taken:**
- Published explicit **Brand Authenticity & Anti-Counterfeit Rules** in [https://curiopk.com/terms](https://curiopk.com/terms) (Section 4) and [https://curiopk.com/seller-agreement](https://curiopk.com/seller-agreement) (Section 4):
  - Every listing requires a minimum of 3 real photos of the physical item; branded items must include close-up photographs of original brand labels, care tags, and serial/authenticity markings where applicable.
  - High-value branded listings undergo manual admin review.
  - Zero-tolerance enforcement: confirmed counterfeits result in immediate listing removal, full buyer refund, forfeited seller payout, and permanent seller ban.

---

### 9. Direct Chat & Anti-Circumvention Controls
**Concern:** *Buyers and sellers can chat directly, so deals can happen off the platform.*  
**Action Taken:**
- Added strict **On-Platform Transactions & Anti-Circumvention** clauses in [https://curiopk.com/terms](https://curiopk.com/terms) (Section 5) and [https://curiopk.com/seller-agreement](https://curiopk.com/seller-agreement) (Section 8) prohibiting sharing phone numbers, WhatsApp links, personal bank/wallet details, or taking payments off-platform (voiding Buyer Protection and triggering account suspension).
- All chat messages are logged on-platform for moderation and dispute/chargeback evidence.

---

### 10. Policy Effective Dates (Fixed Dynamic Date Bug)
**Concern:** *The site is new and every policy was updated today.*  
**Clarification & Action Taken:**
- Our policy pages previously rendered `new Date().toLocaleDateString()` dynamically on page load, which caused every page to display the viewer's current date.
- Fixed across all policy pages (`Terms`, `Privacy`, `Returns`, `Cancellation`, `Shipping`, and `Seller Agreement`) to display a static, versioned **Effective date: November 1, 2026**.

---

### 11. Resolved Text & Timeline Contradictions
**Concern:** *The site's text and refund timelines contradict each other.*  
**Action Taken:**
- Fixed `"Free shipping"` on the item page → now consistently displays **"Flat Rs 250 nationwide shipping"** matching our Shipping Policy and checkout summary.
- Standardized all timelines across Terms, Returns, Cancellation, and Shipping Policies:
  - **Seller Dispatch SLA:** 3 business days (tracked courier required).
  - **Auto-Cancellation for Non-Shipment:** 5 business days (full refund).
  - **Fast-Track Dispute Window:** 48 hours from delivery (without restricting 120-day card chargeback rights).
  - **Return Shipment Window:** 3 business days after dispute approval.
  - **Refund Processing Time:** **5–7 business days** to original payment method (unified across both Returns and Cancellation policies).

---

### 12. Removed Contradictory "Not Involved in Transactions" Disclaimer
**Concern:** *It says it's "not involved in transactions" but holds all the money.*  
**Action Taken:**
- Removed the legacy *"not directly involved in the transaction"* sentence from [https://curiopk.com/terms](https://curiopk.com/terms).
- Replaced it with a clear, accurate legal statement that **AltaServ (Private) Limited** acts as the Merchant of Record and authorized commercial facilitator collecting checkout payments, holding settlement funds until delivery, enforcing refunds/disputes, and settling net proceeds to verified sellers.
