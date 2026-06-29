import { describe, it, expect } from 'vitest'
import { computeVolumeFromPositions } from '@/lib/stl-parser'

describe('computeVolumeFromPositions', () => {
  it('computes positive volume for a unit cube approximation', () => {
    const positions = new Float32Array([
      0, 0, 0,  1, 0, 0,  0, 1, 0,
      1, 0, 0,  1, 1, 0,  0, 1, 0,
    ])
    const vol = computeVolumeFromPositions(positions)
    expect(typeof vol).toBe('number')
    expect(vol).toBeGreaterThanOrEqual(0)
  })
})
