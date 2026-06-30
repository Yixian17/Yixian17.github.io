import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { FileDropzone } from '@/components/quote/FileDropzone'
import { ModelViewer } from '@/components/scene/ModelViewer'
import { ModelConfig, type ModelOptions } from '@/components/quote/ModelConfig'
import { PriceBreakdown } from '@/components/quote/PriceBreakdown'
import { OrderForm } from '@/components/quote/OrderForm'
import { OrderConfirmation } from '@/components/quote/OrderConfirmation'
import { calculatePrice } from '@/lib/pricing'
import type { ParsedModel } from '@/lib/stl-parser'
import type { SentOrder } from '@/lib/emailjs'

type Step = 'upload' | 'configure' | 'done'

const DEFAULT_OPTIONS: ModelOptions = { color: 'White', infillPercent: 20, layerHeight: 0.2 }

export default function QuotePage() {
  const [step, setStep] = useState<Step>('upload')
  const [model, setModel] = useState<ParsedModel | null>(null)
  const [fileName, setFileName] = useState('')
  const [options, setOptions] = useState<ModelOptions>(DEFAULT_OPTIONS)
  const [orderSheetOpen, setOrderSheetOpen] = useState(false)
  const [completedOrder, setCompletedOrder] = useState<SentOrder | null>(null)

  const pricing = model ? calculatePrice(model.volumeCm3, options.infillPercent / 100) : null

  const handleFileParsed = (parsedModel: ParsedModel, file: File) => {
    setModel(parsedModel)
    setFileName(file.name)
    setStep('configure')
  }

  const handleOrderSubmitted = (order: SentOrder) => {
    setOrderSheetOpen(false)
    setCompletedOrder(order)
    setStep('done')
  }

  const handleReset = () => {
    setStep('upload')
    setModel(null)
    setFileName('')
    setOptions(DEFAULT_OPTIONS)
    setCompletedOrder(null)
  }

  return (
    <main className="min-h-screen py-24 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">Get an Instant Quote</h1>
          <p className="text-zinc-400 text-lg">Upload your 3D file and we&apos;ll estimate the cost in seconds.</p>
        </div>
        <AnimatePresence mode="wait">
          {step === 'upload' && (
            <motion.div key="upload" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="flex justify-center">
              <FileDropzone onFileParsed={handleFileParsed} />
            </motion.div>
          )}
          {step === 'configure' && model && pricing && (
            <motion.div key="configure" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="grid lg:grid-cols-2 gap-8 items-start">
              <div className="space-y-6">
                <ModelViewer geometry={model.geometry} />
                <div className="text-sm text-zinc-500 text-center">Left drag to rotate · Scroll to zoom · Right drag to pan</div>
              </div>
              <div className="space-y-6">
                <ModelConfig value={options} onChange={setOptions} />
                <PriceBreakdown model={model} pricing={pricing} onPlaceOrder={() => setOrderSheetOpen(true)} />
              </div>
            </motion.div>
          )}
          {step === 'done' && completedOrder && (
            <motion.div key="done" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <OrderConfirmation orderRef={completedOrder.orderRef} customerEmail={completedOrder.emailParams.customerEmail} onReset={handleReset} />
            </motion.div>
          )}
        </AnimatePresence>
        {model && step === 'configure' && pricing && (
          <OrderForm open={orderSheetOpen} onClose={() => setOrderSheetOpen(false)} onSubmitted={handleOrderSubmitted} model={model} fileName={fileName} config={options} pricing={pricing} />
        )}
      </div>
    </main>
  )
}
