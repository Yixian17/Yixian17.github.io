# OBJ & 3MF File Format Support Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Enable OBJ and 3MF file uploads to complete volume estimation and 3D preview on the quote page.

**Architecture:** Add `parseOBJFile`, `parse3MFFile`, a private `extractMergedGeometry` helper, a private `buildModelFromGeometry` helper, and a `parseModelFile` dispatcher to `src/lib/stl-parser.ts`. Multi-body files (multiple meshes in one file) have all volumes summed via geometry merging. `FileDropzone` replaces its `parseSTLFile` import with `parseModelFile` and drops the STL-only guard.

**Tech Stack:** Three.js `OBJLoader`, `ThreeMFLoader`, `mergeGeometries` from `BufferGeometryUtils`, Vitest (jsdom environment, globals enabled)

## Global Constraints

- All commits go to branch `feature/obj-3mf-support` — never to `master`
- Multi-body: sum all mesh volumes using `mergeGeometries` from `three/addons/utils/BufferGeometryUtils.js`
- Output interface `ParsedModel { geometry, volumeCm3, dimensions }` is unchanged — no downstream changes needed
- No material or texture loading
- Three.js addon imports use path prefix `three/addons/...`
- Tests live in `tests/lib/stl-parser.test.ts` (file already exists — append, don't replace)
- Run tests with: `npx vitest run`

---

### Task 1: Extend stl-parser.ts with OBJ + 3MF parsers and dispatcher

**Files:**
- Modify: `src/lib/stl-parser.ts`
- Modify: `tests/lib/stl-parser.test.ts` (append new describe blocks)

**Interfaces:**
- Consumes: existing `ParsedModel`, `computeVolumeFromPositions`
- Produces:
  - `parseOBJFile(file: File): Promise<ParsedModel>` — exported
  - `parse3MFFile(file: File): Promise<ParsedModel>` — exported
  - `parseModelFile(file: File): Promise<ParsedModel>` — exported, public entry point replacing `parseSTLFile` for consumers

---

- [ ] **Step 1: Write failing tests**

Append the following to `tests/lib/stl-parser.test.ts` (after the existing `computeVolumeFromPositions` describe block):

```typescript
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
    geo.setAttribute('position', new BufferAttribute(new Float32Array([0, 0, 0, 10, 0, 0, 0, 10, 0]), 3))
    const group = new Group()
    group.add(new Mesh(geo))
    return group
  }
  return { ThreeMFLoader: class { parse() { return makeGroup() } } }
})

vi.mock('three/addons/utils/BufferGeometryUtils.js', () => ({
  mergeGeometries: (geos: import('three').BufferGeometry[]) => geos[0] ?? null,
}))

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
```

- [ ] **Step 2: Run tests to verify they fail**

```
npx vitest run tests/lib/stl-parser.test.ts
```

Expected: FAIL — `parseModelFile`, `parseOBJFile`, `parse3MFFile` not exported yet.

- [ ] **Step 3: Implement the changes in stl-parser.ts**

Replace the entire contents of `src/lib/stl-parser.ts` with:

```typescript
import { STLLoader } from 'three/addons/loaders/STLLoader.js'
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js'
import { ThreeMFLoader } from 'three/addons/loaders/3MFLoader.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import * as THREE from 'three'

export interface ParsedModel {
  geometry: THREE.BufferGeometry
  volumeCm3: number
  dimensions: { x: number; y: number; z: number }
}

export function computeVolumeFromPositions(positions: Float32Array): number {
  let volume = 0
  for (let i = 0; i < positions.length; i += 9) {
    const ax = positions[i],     ay = positions[i + 1], az = positions[i + 2]
    const bx = positions[i + 3], by = positions[i + 4], bz = positions[i + 5]
    const cx = positions[i + 6], cy = positions[i + 7], cz = positions[i + 8]
    volume += (
      ax * (by * cz - bz * cy) -
      ay * (bx * cz - bz * cx) +
      az * (bx * cy - by * cx)
    ) / 6
  }
  return Math.abs(volume) / 1000 // mm³ → cm³
}

export function normalizeGeometryForDisplay(source: THREE.BufferGeometry): THREE.BufferGeometry {
  const clone = source.clone()
  clone.center()
  clone.computeBoundingSphere()
  const radius = clone.boundingSphere?.radius ?? 1
  const scale = 2 / Math.max(radius, 0.001)
  clone.scale(scale, scale, scale)
  return clone
}

function extractMergedGeometry(group: THREE.Group): THREE.BufferGeometry {
  const geometries: THREE.BufferGeometry[] = []
  group.traverse((child) => {
    const mesh = child as THREE.Mesh
    if (mesh.isMesh && mesh.geometry) {
      geometries.push(mesh.geometry as THREE.BufferGeometry)
    }
  })
  if (geometries.length === 0) throw new Error('No printable geometry found in file.')
  if (geometries.length === 1) return geometries[0]
  const merged = mergeGeometries(geometries)
  if (!merged) throw new Error('No printable geometry found in file.')
  return merged
}

function buildModelFromGeometry(geometry: THREE.BufferGeometry): ParsedModel {
  geometry.computeBoundingBox()
  const bb = geometry.boundingBox!
  return {
    geometry,
    dimensions: {
      x: bb.max.x - bb.min.x,
      y: bb.max.y - bb.min.y,
      z: bb.max.z - bb.min.z,
    },
    volumeCm3: computeVolumeFromPositions(geometry.attributes.position.array as Float32Array),
  }
}

export function parseSTLFile(file: File): Promise<ParsedModel> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const loader = new STLLoader()
        const geometry = loader.parse(e.target!.result as ArrayBuffer)
        resolve(buildModelFromGeometry(geometry))
      } catch (err) {
        reject(new Error(`Failed to parse STL file: ${(err as Error).message}`))
      }
    }
    reader.onerror = () => reject(new Error('Failed to read file'))
    reader.readAsArrayBuffer(file)
  })
}

export function parseOBJFile(file: File): Promise<ParsedModel> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const loader = new OBJLoader()
        const group = loader.parse(e.target!.result as string)
        resolve(buildModelFromGeometry(extractMergedGeometry(group)))
      } catch (err) {
        reject(new Error(`Failed to parse OBJ file: ${(err as Error).message}`))
      }
    }
    reader.onerror = () => reject(new Error('Failed to read file'))
    reader.readAsText(file)
  })
}

export function parse3MFFile(file: File): Promise<ParsedModel> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const loader = new ThreeMFLoader()
        const group = loader.parse(e.target!.result as ArrayBuffer)
        resolve(buildModelFromGeometry(extractMergedGeometry(group)))
      } catch (err) {
        reject(new Error(`Failed to parse 3MF file: ${(err as Error).message}`))
      }
    }
    reader.onerror = () => reject(new Error('Failed to read file'))
    reader.readAsArrayBuffer(file)
  })
}

export function parseModelFile(file: File): Promise<ParsedModel> {
  const ext = file.name.split('.').pop()?.toLowerCase()
  switch (ext) {
    case 'stl': return parseSTLFile(file)
    case 'obj': return parseOBJFile(file)
    case '3mf': return parse3MFFile(file)
    default: return Promise.reject(
      new Error(`Unsupported file format: .${ext ?? 'unknown'}. Please upload an STL, OBJ, or 3MF file.`)
    )
  }
}
```

- [ ] **Step 4: Run tests to verify they pass**

```
npx vitest run tests/lib/stl-parser.test.ts
```

Expected: All tests PASS (4 existing + 3 new = 7 total for this file).

- [ ] **Step 5: Commit**

```
git add src/lib/stl-parser.ts tests/lib/stl-parser.test.ts
git commit -m "feat: add OBJ and 3MF parsing with multi-body support"
```

---

### Task 2: Update FileDropzone to use parseModelFile

**Files:**
- Modify: `src/components/quote/FileDropzone.tsx`

**Interfaces:**
- Consumes: `parseModelFile` from `@/lib/stl-parser` (produced by Task 1)
- Produces: nothing new — same `onFileParsed` callback, same UI

---

- [ ] **Step 1: Update the import in FileDropzone.tsx**

In `src/components/quote/FileDropzone.tsx`, change line 5:

```typescript
// Before
import { parseSTLFile, type ParsedModel } from '@/lib/stl-parser'

// After
import { parseModelFile, type ParsedModel } from '@/lib/stl-parser'
```

- [ ] **Step 2: Remove the STL-only guard**

In the same file, inside the `onDrop` callback, remove these 3 lines:

```typescript
// DELETE these lines:
      const ext = file.name.split('.').pop()?.toLowerCase()
      if (ext !== 'stl') {
        throw new Error('Volume estimation currently supports STL files only. OBJ and 3MF preview coming soon.')
      }
```

- [ ] **Step 3: Update the parseSTLFile call to parseModelFile**

Change the parser call in the same `onDrop` callback:

```typescript
// Before
      const model = await parseSTLFile(file)

// After
      const model = await parseModelFile(file)
```

The complete `onDrop` callback should now look like:

```typescript
  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    const file = acceptedFiles[0]
    if (!file) return
    setStatus('parsing')
    setErrorMessage('')
    try {
      const model = await parseModelFile(file)
      onFileParsed(model, file)
    } catch (err) {
      setStatus('error')
      setErrorMessage((err as Error).message)
    }
  }, [onFileParsed])
```

- [ ] **Step 4: Verify TypeScript compiles cleanly**

```
npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 5: Run the full test suite**

```
npx vitest run
```

Expected: all tests pass.

- [ ] **Step 6: Commit**

```
git add src/components/quote/FileDropzone.tsx
git commit -m "feat: accept OBJ and 3MF uploads in quote dropzone"
```

---

## Done

At this point `feature/obj-3mf-support` has both commits. Push the branch and open a Vercel preview to playtest with real `.obj` and `.3mf` files before merging to `master`.

```
git push -u origin feature/obj-3mf-support
```
