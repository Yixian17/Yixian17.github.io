import emailjs from '@emailjs/browser'
import { generateOrderRef } from './pricing'
import type { PriceBreakdown } from './pricing'

export interface OrderEmailParams {
  customerName: string
  customerEmail: string
  customerPhone: string
  deliveryMethod: 'delivery' | 'self-collection'
  notes: string
  fileName: string
  dimensions: { x: number; y: number; z: number }
  config: { color: string; infillPercent: number; layerHeight: number }
  pricing: PriceBreakdown
}

export interface SentOrder {
  orderRef: string
  emailParams: OrderEmailParams
}

export async function sendOrderEmail(params: OrderEmailParams): Promise<SentOrder> {
  const orderRef = generateOrderRef()
  const now = new Date().toLocaleDateString('en-SG')

  const templateParams = {
    order_ref: orderRef,
    order_date: now,
    customer_name: params.customerName,
    customer_email: params.customerEmail,
    customer_phone: params.customerPhone || 'Not provided',
    delivery_method: params.deliveryMethod,
    notes: params.notes || 'None',
    file_name: params.fileName,
    dimensions: `${params.dimensions.x.toFixed(1)} × ${params.dimensions.y.toFixed(1)} × ${params.dimensions.z.toFixed(1)} mm`,
    volume: params.pricing.volumeCm3.toFixed(2),
    weight: params.pricing.weightG.toFixed(1),
    color: params.config.color,
    infill: `${params.config.infillPercent}%`,
    layer_height: `${params.config.layerHeight}mm`,
    estimated_price: `SGD ${params.pricing.finalPriceSGD.toFixed(2)}`,
  }

  await emailjs.send(
    import.meta.env.VITE_EMAILJS_SERVICE_ID,
    import.meta.env.VITE_EMAILJS_TEMPLATE_ID,
    templateParams,
    import.meta.env.VITE_EMAILJS_PUBLIC_KEY,
  )

  return { orderRef, emailParams: params }
}
