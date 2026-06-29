import { Link } from 'react-router-dom'
import { SITE_CONFIG } from '@/lib/config'

export function Footer() {
  return (
    <footer className="border-t border-zinc-800 bg-zinc-950 py-10 mt-24">
      <div className="max-w-6xl mx-auto px-4 flex flex-col md:flex-row items-center justify-between gap-6 text-sm text-zinc-500">
        <div className="flex flex-col items-center md:items-start gap-1">
          <span className="text-zinc-100 font-semibold">{SITE_CONFIG.siteName}</span>
          <a
            href={`mailto:${SITE_CONFIG.ownerEmail}`}
            className="hover:text-zinc-100 transition-colors"
          >
            {SITE_CONFIG.ownerEmail}
          </a>
        </div>

        <div className="flex items-center gap-6">
          <a
            href={SITE_CONFIG.marketplaceLinks.shopee}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-zinc-100 transition-colors"
          >
            Shopee
          </a>
          <a
            href={SITE_CONFIG.marketplaceLinks.carousell}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-zinc-100 transition-colors"
          >
            Carousell
          </a>
          <Link to="/terms" className="hover:text-zinc-100 transition-colors">
            Terms
          </Link>
        </div>

        <p>© {new Date().getFullYear()} {SITE_CONFIG.siteName}. All rights reserved.</p>
      </div>
    </footer>
  )
}
