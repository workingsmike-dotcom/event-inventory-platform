export const metadata = { title: "Terms & liability" };

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <h1 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl">
        Terms & liability waiver
      </h1>
      <p className="mt-2 text-sm text-[var(--muted-foreground)]">
        Last updated: August 5, 2026
      </p>

      <div className="prose-sm mt-8 space-y-6 text-[var(--foreground)]/90">
        <section className="space-y-2">
          <h2 className="text-lg font-semibold">1. Platform role</h2>
          <p>
            EventShare provides a catalog and payment facilitation for
            peer-to-peer rental and sale of casual event inventory. We are not a
            party to the underlying rental or purchase agreement between users.
            Logistics (pickup and delivery) are arranged solely via notes on
            listings; EventShare does not provide shipping or logistics in v1.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold">2. Assumption of risk</h2>
          <p>
            By renting or purchasing items, you acknowledge that event inventory
            may be used, imperfect, or unsuitable for your purpose. You assume
            all risk of loss, damage, injury, or dissatisfaction arising from
            use of items obtained through the platform, to the maximum extent
            permitted by law.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold">3. Condition & inspection</h2>
          <p>
            Renters and buyers are responsible for inspecting items at pickup
            (or upon delivery arranged with the host). Report damage or
            shortages to the host immediately. Security deposits for rentals are
            collected at checkout; refunds of deposits are processed manually by
            the platform or host via the Stripe Dashboard after the rental
            period (automated deposit refunds are out of scope for v1).
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold">4. Payments & fees</h2>
          <p>
            Payments are processed by Stripe. Sellers onboard via Stripe Connect
            Express. EventShare may charge an application fee on transactions as
            configured by the operator. Chargebacks and disputes are handled
            under Stripe&apos;s policies and applicable law.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold">5. Prohibited use</h2>
          <p>
            You may not list stolen, hazardous, or illegal goods; misrepresent
            quantity or condition; or circumvent platform payments for
            transactions initiated on EventShare.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold">6. Limitation of liability</h2>
          <p>
            To the fullest extent permitted by law, EventShare and its operators
            are not liable for indirect, incidental, special, or consequential
            damages, or for lost profits, arising from use of the service or any
            listing, booking, or purchase.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold">7. Checkout acknowledgment</h2>
          <p>
            Completing checkout requires checking a box confirming that you have
            read and agree to these Terms & liability waiver.
          </p>
        </section>
      </div>
    </div>
  );
}
