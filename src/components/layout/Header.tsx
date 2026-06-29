import { Link, useLocation } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { SITE_CONFIG } from '@/lib/config'

const NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/gallery', label: 'Gallery' },
  { to: '/faq', label: 'FAQ' },
]

export function Header() {
  const { pathname } = useLocation()

  return (
    <header className="fixed top-0 inset-x-0 z-50 border-b border-zinc-800 bg-zinc-950/80 backdrop-blur-md">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link to="/" className="text-xl font-bold text-brand-500 tracking-tight">
          {SITE_CONFIG.siteName}
        </Link>

        <nav className="hidden md:flex items-center gap-6">
          {NAV_LINKS.map(({ to, label }) => (
            <Link
              key={to}
              to={to}
              className={`text-sm transition-colors ${
                pathname === to
                  ? 'text-brand-500 font-medium'
                  : 'text-zinc-400 hover:text-zinc-100'
              }`}
            >
              {label}
            </Link>
          ))}
        </nav>

        <Button asChild size="sm" className="bg-brand-600 hover:bg-brand-700 text-white">
          <Link to="/quote">Get a Quote</Link>
        </Button>
      </div>
    </header>
  )
}
