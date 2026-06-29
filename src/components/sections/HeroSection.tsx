import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { HeroScene } from '@/components/scene/HeroScene'
import { SITE_CONFIG } from '@/lib/config'

export function HeroSection() {
  return (
    <section className="relative min-h-screen flex flex-col items-center justify-center text-center px-4 overflow-hidden">
      <HeroScene />

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: 'easeOut' }}
        className="relative z-10 max-w-3xl"
      >
        <span className="inline-block text-brand-500 text-sm font-semibold tracking-widest uppercase mb-4">
          Home-Based 3D Printing Service
        </span>
        <h1 className="text-5xl md:text-7xl font-extrabold leading-tight mb-6 bg-gradient-to-br from-white via-zinc-300 to-zinc-500 bg-clip-text text-transparent">
          {SITE_CONFIG.tagline}
        </h1>
        <p className="text-zinc-400 text-lg md:text-xl mb-10 max-w-xl mx-auto">
          Upload your STL file, get an instant price estimate, and we&apos;ll print and deliver it to you.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Button asChild size="lg" className="bg-brand-600 hover:bg-brand-700 text-white text-base px-8">
            <Link to="/quote">Get an Instant Quote</Link>
          </Button>
          <Button asChild variant="outline" size="lg" className="text-base px-8 border-zinc-700 text-zinc-300 hover:bg-zinc-800">
            <Link to="/gallery">View Portfolio</Link>
          </Button>
        </div>
      </motion.div>
    </section>
  )
}
