import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import type { PriceBreakdown as PriceBreakdownType } from '@/lib/pricing'
import type { ParsedModel } from '@/lib/stl-parser'

interface PriceBreakdownProps {
  model: ParsedModel
  pricing: PriceBreakdownType
  onPlaceOrder: () => void
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between text-sm">
      <span className="text-zinc-400">{label}</span>
      <span className="text-zinc-200 font-medium">{value}</span>
    </div>
  )
}

export function PriceBreakdown({ model, pricing, onPlaceOrder }: PriceBreakdownProps) {
  return (
    <div className="p-6 rounded-xl border border-zinc-800 bg-zinc-900/50 space-y-4">
      <h3 className="font-semibold text-zinc-100">Price Estimate</h3>
      <div className="space-y-2.5">
        <Row label="Dimensions" value={`${model.dimensions.x.toFixed(1)} × ${model.dimensions.y.toFixed(1)} × ${model.dimensions.z.toFixed(1)} mm`} />
        <Row label="Volume" value={`${pricing.volumeCm3.toFixed(2)} cm³`} />
        <Row label="Est. Weight" value={`${pricing.weightG.toFixed(1)} g`} />
        <Row label="Est. Print Time" value={`${(pricing.printHours * 60).toFixed(0)} min`} />
      </div>
      <Separator />
      <div className="space-y-2.5">
        <Row label="Material (PLA)" value={`SGD ${pricing.materialCostSGD.toFixed(2)}`} />
        <Row label="Machine Time" value={`SGD ${pricing.machineCostSGD.toFixed(2)}`} />
        <Row label="Service Fee (30%)" value={`SGD ${(pricing.finalPriceSGD - pricing.subtotalSGD).toFixed(2)}`} />
      </div>
      <Separator />
      <div className="flex justify-between items-center">
        <span className="text-zinc-300 font-semibold">Estimated Total</span>
        <span className="text-2xl font-bold text-brand-400">SGD {pricing.finalPriceSGD.toFixed(2)}</span>
      </div>
      <p className="text-zinc-600 text-xs">* Final price may vary for complex geometries. Contact us for a detailed quote.</p>
      <Button onClick={onPlaceOrder} className="w-full bg-brand-600 hover:bg-brand-700 text-white" size="lg">
        Place Order
      </Button>
    </div>
  )
}
