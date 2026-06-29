export const PLA_DENSITY_G_PER_CM3 = 1.24
export const PLA_COST_PER_GRAM_SGD = 0.05
export const MACHINE_HOURLY_RATE_SGD = 2.50
export const PRINT_SPEED_CM3_PER_HOUR = 10
export const SHELL_FRACTION = 0.15
export const MARGIN = 0.30

export interface PriceBreakdown {
  volumeCm3: number
  effectiveVolumeCm3: number
  weightG: number
  materialCostSGD: number
  machineCostSGD: number
  subtotalSGD: number
  finalPriceSGD: number
  printHours: number
}

export function calculatePrice(volumeCm3: number, infillFraction: number): PriceBreakdown {
  const effectiveVolumeCm3 = volumeCm3 * infillFraction + volumeCm3 * SHELL_FRACTION
  const weightG = effectiveVolumeCm3 * PLA_DENSITY_G_PER_CM3
  const materialCostSGD = weightG * PLA_COST_PER_GRAM_SGD
  const printHours = volumeCm3 / PRINT_SPEED_CM3_PER_HOUR
  const machineCostSGD = printHours * MACHINE_HOURLY_RATE_SGD
  const subtotalSGD = materialCostSGD + machineCostSGD
  const finalPriceSGD = subtotalSGD * (1 + MARGIN)
  return {
    volumeCm3,
    effectiveVolumeCm3,
    weightG,
    materialCostSGD,
    machineCostSGD,
    subtotalSGD,
    finalPriceSGD,
    printHours,
  }
}

export function generateOrderRef(): string {
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, '')
  const rand = Math.random().toString(36).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4).padEnd(4, '0')
  return `ORD-${date}-${rand}`
}
