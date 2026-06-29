import { describe, it, expect } from 'vitest'
import { calculatePrice, generateOrderRef } from '@/lib/pricing'

describe('calculatePrice', () => {
  it('returns positive finalPrice for non-zero volume', () => {
    const result = calculatePrice(10, 0.20)
    expect(result.finalPriceSGD).toBeGreaterThan(0)
  })

  it('applies 30% margin', () => {
    const result = calculatePrice(10, 0.20)
    expect(result.finalPriceSGD).toBeCloseTo(result.subtotalSGD * 1.30, 2)
  })

  it('higher infill increases price', () => {
    const low = calculatePrice(10, 0.15)
    const high = calculatePrice(10, 0.30)
    expect(high.finalPriceSGD).toBeGreaterThan(low.finalPriceSGD)
  })

  it('returns zero finalPrice for zero volume', () => {
    const result = calculatePrice(0, 0.20)
    expect(result.finalPriceSGD).toBe(0)
  })
})

describe('generateOrderRef', () => {
  it('matches format ORD-YYYYMMDD-XXXX', () => {
    const ref = generateOrderRef()
    expect(ref).toMatch(/^ORD-\d{8}-[A-Z0-9]{4}$/)
  })

  it('generates unique references', () => {
    const refs = new Set(Array.from({ length: 100 }, generateOrderRef))
    expect(refs.size).toBe(100)
  })
})
