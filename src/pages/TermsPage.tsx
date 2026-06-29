import { SITE_CONFIG } from '@/lib/config'

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-10">
      <h2 className="text-xl font-semibold text-zinc-100 mb-3">{title}</h2>
      <div className="text-zinc-400 leading-relaxed space-y-3">{children}</div>
    </section>
  )
}

export default function TermsPage() {
  return (
    <main className="min-h-screen py-24 px-4">
      <div className="max-w-3xl mx-auto">
        <h1 className="text-4xl font-bold mb-3">Terms of Service</h1>
        <p className="text-zinc-500 text-sm mb-12">Last updated: June 2026</p>
        <Section title="1. Service Description">
          <p>{SITE_CONFIG.siteName} is a home-based 3D printing service operated by an individual. We print customer-supplied 3D designs in PLA and arrange delivery or self-collection.</p>
        </Section>
        <Section title="2. Orders and Pricing">
          <p>Price estimates on this website are indicative. The final confirmed price will be communicated by email before printing begins. We reserve the right to decline orders that are technically unprintable or that violate these terms.</p>
        </Section>
        <Section title="3. File Ownership">
          <p>By submitting a 3D file, you confirm that you own the rights to that file or have permission to have it printed. We take no responsibility for copyright infringement arising from customer-supplied files.</p>
        </Section>
        <Section title="4. Refunds and Reprints">
          <p>If a print fails or has a visible defect due to our equipment or process, we will reprint at no cost. We do not offer refunds for prints that accurately reproduce a customer-supplied file where that file was the source of the issue (e.g. unsupported geometry, thin walls, incorrect scale).</p>
          <p>Refund or reprint requests must be made within 7 days of receiving the item, with photographic evidence of the defect.</p>
        </Section>
        <Section title="5. Delivery">
          <p>Delivery fees are agreed at order confirmation. Delivery times are estimates and not guaranteed. We are not liable for delays caused by third-party couriers.</p>
        </Section>
        <Section title="6. Limitation of Liability">
          <p>Our liability is limited to the value of the order placed. We are not liable for any consequential, indirect, or special damages arising from the use of prints produced by this service.</p>
        </Section>
        <Section title="7. Contact">
          <p>For any questions, email us at <a href={`mailto:${SITE_CONFIG.ownerEmail}`} className="text-brand-400 underline">{SITE_CONFIG.ownerEmail}</a>.</p>
        </Section>
      </div>
    </main>
  )
}
