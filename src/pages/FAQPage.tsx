import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { SITE_CONFIG } from '@/lib/config'

const FAQS = [
  { q: 'What file formats do you accept?', a: 'We accept STL, OBJ, and 3MF files. STL is recommended for the most accurate price estimate. Maximum file size is 50 MB.' },
  { q: 'What material do you print in?', a: 'We currently print exclusively in PLA. We offer multiple colours — check the quote page for available options. More materials may be added in future.' },
  { q: 'How long does printing take?', a: 'Most standard prints are completed within 2–5 business days depending on complexity and size. We will confirm the estimated turnaround when we confirm your order.' },
  { q: 'How much does delivery cost?', a: 'Delivery fees depend on your location and the size of the print. We will provide the exact delivery cost when confirming your order. Self-collection is available at no extra charge.' },
  { q: 'Is self-collection available?', a: `Yes! Self-collection is available. Please select the self-collection option in the order form and we will arrange a suitable time. Email us at ${SITE_CONFIG.ownerEmail} for details.` },
  { q: 'How is the price calculated?', a: 'The price is estimated based on the volume of your 3D model, the selected infill density, material cost, and machine time. A 30% service fee is applied. The estimate on the quote page is indicative — we will confirm the final price before printing.' },
  { q: 'Can I request a custom size or colour?', a: 'Yes. You can scale your model before uploading. PLA colour options are shown on the quote page. For requests not covered by the available options, include a note in the order form or email us.' },
  { q: 'What is your refund policy?', a: "If there is a print defect due to our error, we will reprint at no charge. We do not offer refunds for designs that printed correctly but did not meet expectations based on the customer's own file. See our Terms page for full details." },
]

export default function FAQPage() {
  return (
    <main className="min-h-screen py-24 px-4">
      <div className="max-w-3xl mx-auto">
        <h1 className="text-4xl md:text-5xl font-bold mb-4">Frequently Asked Questions</h1>
        <p className="text-zinc-400 text-lg mb-12">
          Can&apos;t find the answer you&apos;re looking for? Email us at{' '}
          <a href={`mailto:${SITE_CONFIG.ownerEmail}`} className="text-brand-400 underline">{SITE_CONFIG.ownerEmail}</a>.
        </p>
        <Accordion type="single" collapsible className="space-y-2">
          {FAQS.map((faq, i) => (
            <AccordionItem key={i} value={`faq-${i}`} className="border border-zinc-800 rounded-xl px-4 bg-zinc-900/50">
              <AccordionTrigger className="text-zinc-100 text-left font-medium hover:no-underline py-5">{faq.q}</AccordionTrigger>
              <AccordionContent className="text-zinc-400 leading-relaxed pb-5">{faq.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </main>
  )
}
