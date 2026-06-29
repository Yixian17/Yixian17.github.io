import { CheckCircle2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { SITE_CONFIG } from '@/lib/config'

interface OrderConfirmationProps {
  orderRef: string
  customerEmail: string
  onReset: () => void
}

export function OrderConfirmation({ orderRef, customerEmail, onReset }: OrderConfirmationProps) {
  return (
    <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="text-center py-16 px-4 max-w-md mx-auto space-y-6">
      <div className="w-20 h-20 rounded-full bg-green-900/40 border border-green-700/50 flex items-center justify-center mx-auto">
        <CheckCircle2 className="w-10 h-10 text-green-400" />
      </div>
      <div>
        <h2 className="text-2xl font-bold mb-2">Order Received!</h2>
        <p className="text-zinc-400">Your order reference is <span className="font-mono font-bold text-brand-400">{orderRef}</span>.</p>
      </div>
      <p className="text-zinc-500 text-sm">
        We&apos;ll review your design and follow up at <strong className="text-zinc-300">{customerEmail}</strong> within 1 business day.
        For urgent enquiries, email us at <a href={`mailto:${SITE_CONFIG.ownerEmail}`} className="text-brand-400 underline">{SITE_CONFIG.ownerEmail}</a>.
      </p>
      <div className="flex flex-col sm:flex-row gap-3 justify-center">
        <Button onClick={onReset} variant="outline" className="border-zinc-700">Submit Another File</Button>
        <Button asChild className="bg-brand-600 hover:bg-brand-700 text-white">
          <Link to="/gallery">View Our Portfolio</Link>
        </Button>
      </div>
    </motion.div>
  )
}
