import { motion } from 'framer-motion'
import { Upload, Calculator, Package } from 'lucide-react'

const STEPS = [
  {
    icon: Upload,
    title: 'Upload Your File',
    description: 'Drop your STL, OBJ, or 3MF file onto our quote page. We support all major 3D file formats.',
  },
  {
    icon: Calculator,
    title: 'Get an Instant Estimate',
    description: 'Our tool reads your file dimensions and calculates a transparent price estimate in seconds.',
  },
  {
    icon: Package,
    title: 'We Print & Deliver',
    description: 'Place your order via email. We print in PLA and offer home delivery or self-collection.',
  },
]

export function HowItWorks() {
  return (
    <section className="py-24 px-4">
      <div className="max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <h2 className="text-3xl md:text-4xl font-bold mb-4">How It Works</h2>
          <p className="text-zinc-400 text-lg">Three simple steps from file to finished print.</p>
        </motion.div>

        <div className="grid md:grid-cols-3 gap-8">
          {STEPS.map((step, i) => (
            <motion.div
              key={step.title}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.15 }}
              className="relative flex flex-col items-center text-center p-8 rounded-2xl border border-zinc-800 bg-zinc-900/50"
            >
              <div className="w-14 h-14 rounded-xl bg-brand-900/60 border border-brand-700/40 flex items-center justify-center mb-6">
                <step.icon className="w-7 h-7 text-brand-500" />
              </div>
              <span className="absolute top-4 right-4 text-5xl font-black text-zinc-800 select-none">
                {i + 1}
              </span>
              <h3 className="text-xl font-semibold mb-3">{step.title}</h3>
              <p className="text-zinc-400 leading-relaxed">{step.description}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
