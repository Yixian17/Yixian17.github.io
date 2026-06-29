import { useState, useMemo } from 'react'
import { GalleryFilter } from '@/components/gallery/GalleryFilter'
import { GalleryGrid } from '@/components/gallery/GalleryGrid'
import { galleryItems, type GalleryCategory } from '@/data/gallery-items'

type FilterValue = GalleryCategory | 'all'

export default function GalleryPage() {
  const [filter, setFilter] = useState<FilterValue>('all')
  const filtered = useMemo(
    () => filter === 'all' ? galleryItems : galleryItems.filter(i => i.category === filter),
    [filter],
  )
  return (
    <main className="min-h-screen py-24 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="mb-12">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">Portfolio</h1>
          <p className="text-zinc-400 text-lg max-w-2xl">Browse our completed prints. Like what you see? Click "Print This" to order your own, or "Buy Design" to purchase the file.</p>
        </div>
        <div className="mb-8"><GalleryFilter value={filter} onChange={setFilter} /></div>
        <GalleryGrid items={filtered} />
      </div>
    </main>
  )
}
