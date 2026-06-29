import { Link } from 'react-router-dom'
import { ExternalLink, Printer } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import type { GalleryItem } from '@/data/gallery-items'

export function GalleryCard({ item }: { item: GalleryItem }) {
  return (
    <div className="rounded-xl overflow-hidden border border-zinc-800 bg-zinc-900 group hover:border-brand-700/60 transition-colors">
      <div className="aspect-square overflow-hidden bg-zinc-800">
        <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
      </div>
      <div className="p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="font-semibold text-sm text-zinc-100">{item.name}</p>
            <p className="text-zinc-500 text-xs mt-0.5">{item.material}</p>
          </div>
          <Badge variant="outline" className="text-xs capitalize shrink-0 border-zinc-700 text-zinc-400">{item.category}</Badge>
        </div>
        {item.description && <p className="text-zinc-400 text-xs leading-relaxed line-clamp-2">{item.description}</p>}
        <div className="flex gap-2 pt-1">
          <Button asChild size="sm" variant="outline" className="flex-1 border-zinc-700 text-xs">
            <Link to={`/quote?design=${encodeURIComponent(item.name)}`}>
              <Printer className="w-3 h-3 mr-1" />Print This
            </Link>
          </Button>
          {(item.shopeeUrl || item.carousellUrl) && (
            <Button asChild size="sm" variant="outline" className="flex-1 border-zinc-700 text-xs">
              <a href={item.shopeeUrl ?? item.carousellUrl} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="w-3 h-3 mr-1" />Buy Design
              </a>
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
