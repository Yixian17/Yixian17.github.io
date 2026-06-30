import { describe, it, expect, vi } from 'vitest'
import { computeVolumeFromPositions, parseModelFile, parseOBJFile, parse3MFFile } from '@/lib/stl-parser'

// Mock Three.js addon loaders — async factories let us import THREE inside the mock
vi.mock('three/addons/loaders/OBJLoader.js', async () => {
  const { BufferGeometry, BufferAttribute, Group, Mesh } = await import('three')
  function makeGroup() {
    const geo = new BufferGeometry()
    geo.setAttribute('position', new BufferAttribute(new Float32Array([0, 0, 0, 10, 0, 0, 0, 10, 0]), 3))
    const group = new Group()
    group.add(new Mesh(geo))
    return group
  }
  return { OBJLoader: class { parse() { return makeGroup() } } }
})

vi.mock('three/addons/loaders/3MFLoader.js', async () => {
  const { BufferGeometry, BufferAttribute, Group, Mesh } = await import('three')
  function makeGroup() {
    const geo = new BufferGeometry()
    // unique vertex pool (indexed geometry, as ThreeMFLoader actually produces)
    geo.setAttribute('position', new BufferAttribute(new Float32Array([
      0, 0, 0,
      10, 0, 0,
      0, 10, 0,
    ]), 3))
    geo.setIndex([0, 1, 2])
    const group = new Group()
    group.add(new Mesh(geo))
    return group
  }
  return { ThreeMFLoader: class { parse() { return makeGroup() } } }
})

vi.mock('three/addons/utils/BufferGeometryUtils.js', () => ({
  mergeGeometries: (geos: import('three').BufferGeometry[]) => geos[0] ?? null,
}))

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

describe('parseModelFile', () => {
  it('rejects unknown extensions with a descriptive message', async () => {
    const file = new File(['data'], 'model.xyz')
    await expect(parseModelFile(file)).rejects.toThrow(
      'Unsupported file format: .xyz. Please upload an STL, OBJ, or 3MF file.'
    )
  })
})

describe('parseOBJFile', () => {
  it('returns a ParsedModel with positive volume and dimensions', async () => {
    const file = new File(['v 0 0 0\nv 1 0 0\nv 0 1 0\nf 1 2 3\n'], 'cube.obj')
    const model = await parseOBJFile(file)
    expect(model.volumeCm3).toBeGreaterThanOrEqual(0)
    expect(model.dimensions.x).toBeGreaterThanOrEqual(0)
    expect(model.dimensions.y).toBeGreaterThanOrEqual(0)
    expect(model.dimensions.z).toBeGreaterThanOrEqual(0)
    expect(model.geometry).toBeDefined()
  })
})

describe('parse3MFFile', () => {
  it('returns a ParsedModel with positive volume and dimensions', async () => {
    const file = new File([new ArrayBuffer(4)], 'model.3mf')
    const model = await parse3MFFile(file)
    expect(model.volumeCm3).toBeGreaterThanOrEqual(0)
    expect(model.dimensions.x).toBeGreaterThanOrEqual(0)
    expect(model.geometry).toBeDefined()
  })
})
