import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { galleryItems } from '@/data/gallery-items'

export function FeaturedPrints() {
  const featured = galleryItems.slice(0, 4)
  if (featured.length === 0) return null
  return (
    <section className="py-24 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-end justify-between mb-12">
          <div>
            <h2 className="text-3xl md:text-4xl font-bold mb-2">Featured Prints</h2>
            <p className="text-zinc-400">Some of our recent work.</p>
          </div>
          <Button asChild variant="ghost" className="text-brand-500 hover:text-brand-400">
            <Link to="/gallery">View All →</Link>
          </Button>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {featured.map((item, i) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="rounded-xl overflow-hidden border border-zinc-800 bg-zinc-900"
            >
              <img src={item.imageUrl} alt={item.name} className="w-full aspect-square object-cover" />
              <div className="p-4">
                <p className="font-semibold text-sm">{item.name}</p>
                <p className="text-zinc-500 text-xs mt-1">{item.material}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
