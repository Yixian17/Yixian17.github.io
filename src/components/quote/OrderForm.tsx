import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Loader2 } from 'lucide-react'
import { sendOrderEmail, type OrderEmailParams, type SentOrder } from '@/lib/emailjs'
import type { ParsedModel } from '@/lib/stl-parser'
import type { PriceBreakdown } from '@/lib/pricing'
import type { ModelOptions } from './ModelConfig'

const schema = z.object({
  customerName: z.string().min(2, 'Name must be at least 2 characters'),
  customerEmail: z.string().email('Enter a valid email address'),
  customerPhone: z.string().optional().default(''),
  deliveryMethod: z.enum(['delivery', 'self-collection']),
  notes: z.string().optional().default(''),
})

type FormValues = z.infer<typeof schema>

interface OrderFormProps {
  open: boolean
  onClose: () => void
  onSubmitted: (order: SentOrder) => void
  model: ParsedModel
  fileName: string
  config: ModelOptions
  pricing: PriceBreakdown
}

export function OrderForm({ open, onClose, onSubmitted, model, fileName, config, pricing }: OrderFormProps) {
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')

  const { register, handleSubmit, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { deliveryMethod: 'delivery' },
  })

  const onSubmit = async (values: FormValues) => {
    setSubmitting(true)
    setSubmitError('')
    try {
      const params: OrderEmailParams = {
        customerName: values.customerName,
        customerEmail: values.customerEmail,
        customerPhone: values.customerPhone ?? '',
        deliveryMethod: values.deliveryMethod,
        notes: values.notes ?? '',
        fileName,
        dimensions: model.dimensions,
        config: { color: config.color, infillPercent: config.infillPercent, layerHeight: config.layerHeight },
        pricing,
      }
      const order = await sendOrderEmail(params)
      onSubmitted(order)
    } catch {
      setSubmitError('Failed to send your order. Please try again or contact us by email.')
    } finally {
      setSubmitting(false)
    }
  }

  const inputClass = 'w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-brand-500 transition-colors'
  const errorClass = 'text-red-400 text-xs mt-1'

  return (
    <Sheet open={open} onOpenChange={onClose}>
      <SheetContent side="right" className="w-full sm:max-w-md bg-zinc-950 border-zinc-800 overflow-y-auto">
        <SheetHeader className="mb-6">
          <SheetTitle className="text-zinc-100">Place Your Order</SheetTitle>
        </SheetHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div>
            <label className="text-sm text-zinc-400 mb-1.5 block">Full Name *</label>
            <input {...register('customerName')} className={inputClass} placeholder="Jane Doe" />
            {errors.customerName && <p className={errorClass}>{errors.customerName.message}</p>}
          </div>
          <div>
            <label className="text-sm text-zinc-400 mb-1.5 block">Email Address *</label>
            <input {...register('customerEmail')} type="email" className={inputClass} placeholder="jane@example.com" />
            {errors.customerEmail && <p className={errorClass}>{errors.customerEmail.message}</p>}
          </div>
          <div>
            <label className="text-sm text-zinc-400 mb-1.5 block">Phone Number (optional)</label>
            <input {...register('customerPhone')} type="tel" className={inputClass} placeholder="+65 9123 4567" />
          </div>
          <div>
            <label className="text-sm text-zinc-400 mb-1.5 block">Fulfilment Method *</label>
            <div className="space-y-2">
              {(['delivery', 'self-collection'] as const).map(method => (
                <label key={method} className="flex items-center gap-3 cursor-pointer">
                  <input {...register('deliveryMethod')} type="radio" value={method} className="accent-brand-500" />
                  <span className="text-sm text-zinc-300 capitalize">{method}</span>
                </label>
              ))}
            </div>
          </div>
          <div>
            <label className="text-sm text-zinc-400 mb-1.5 block">Notes (optional)</label>
            <textarea {...register('notes')} rows={3} className={inputClass} placeholder="Any special requests or questions…" />
          </div>
          {submitError && (
            <p className="text-red-400 text-sm p-3 bg-red-950/40 border border-red-800/60 rounded-lg">{submitError}</p>
          )}
          <Button type="submit" disabled={submitting} className="w-full bg-brand-600 hover:bg-brand-700 text-white" size="lg">
            {submitting ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
            {submitting ? 'Sending…' : 'Confirm Order'}
          </Button>
        </form>
      </SheetContent>
    </Sheet>
  )
}
