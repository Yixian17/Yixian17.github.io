import { motion } from 'framer-motion'
import { GalleryCard } from './GalleryCard'
import type { GalleryItem } from '@/data/gallery-items'

export function GalleryGrid({ items }: { items: GalleryItem[] }) {
  if (items.length === 0) {
    return (
      <div className="text-center py-24">
        <p className="text-zinc-500 text-lg">No prints yet — check back soon!</p>
        <p className="text-zinc-600 text-sm mt-2">We&apos;re building our portfolio. First orders welcome.</p>
      </div>
    )
  }
  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
      {items.map((item, i) => (
        <motion.div key={item.id} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.05 }}>
          <GalleryCard item={item} />
        </motion.div>
      ))}
    </div>
  )
}
