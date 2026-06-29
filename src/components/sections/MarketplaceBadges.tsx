import { ExternalLink } from 'lucide-react'
import { SITE_CONFIG } from '@/lib/config'

export function MarketplaceBadges() {
  return (
    <section className="py-10 px-4 border-y border-zinc-800 bg-zinc-900/30">
      <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-center gap-6 text-sm text-zinc-400">
        <span className="font-medium text-zinc-300">Also find us on:</span>
        <div className="flex items-center gap-4">
          <a
            href={SITE_CONFIG.marketplaceLinks.shopee}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 px-5 py-2.5 rounded-full border border-zinc-700 hover:border-brand-500 hover:text-brand-500 transition-colors"
          >
            <span className="font-semibold">Shopee</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
          <a
            href={SITE_CONFIG.marketplaceLinks.carousell}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 px-5 py-2.5 rounded-full border border-zinc-700 hover:border-brand-500 hover:text-brand-500 transition-colors"
          >
            <span className="font-semibold">Carousell</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </section>
  )
}
