# Quote Page UX Fixes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix scroll position on navigation, blank/clickable dropzone during file parsing, and overly sensitive 3D viewer orbit controls.

**Architecture:** Three independent fixes across four files. ScrollToTop is a new null-rendering component placed inside BrowserRouter. FileDropzone gets a `disabled` prop passed to useDropzone and removes the AnimatePresence `mode="wait"` that creates blank gaps. ModelViewer gets tuned OrbitControls props; QuotePage gets updated hint text.

**Tech Stack:** React 19, React Router DOM v7, Framer Motion, @react-three/drei OrbitControls, Vitest + Testing Library (jsdom)

## Global Constraints

- Branch: `feature/obj-3mf-support` — all commits go here, never to `master`
- `ScrollRestoration` from react-router-dom is NOT available with `BrowserRouter` — use the `ScrollToTop` component pattern instead
- No new dependencies — all fixes use existing libraries
- Run tests with: `npx vitest run`
- Run type check with: `npx tsc --noEmit`

---

### Task 1: Global scroll-to-top on navigation

**Files:**
- Create: `src/components/ScrollToTop.tsx`
- Modify: `src/App.tsx`
- Create: `tests/components/ScrollToTop.test.tsx`

**Interfaces:**
- Produces: `ScrollToTop` component (no props, renders null, exported as named export)

---

- [ ] **Step 1: Write the failing test**

Create `tests/components/ScrollToTop.test.tsx`:

```tsx
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { ScrollToTop } from '@/components/ScrollToTop'

describe('ScrollToTop', () => {
  beforeEach(() => {
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  })

  it('calls window.scrollTo(0, 0) on mount', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <ScrollToTop />
        <Routes>
          <Route path="/" element={<div />} />
        </Routes>
      </MemoryRouter>
    )
    expect(window.scrollTo).toHaveBeenCalledWith(0, 0)
  })

  it('renders nothing', () => {
    const { container } = render(
      <MemoryRouter>
        <ScrollToTop />
      </MemoryRouter>
    )
    expect(container.firstChild).toBeNull()
  })
})
```

- [ ] **Step 2: Run tests to verify they fail**

```
npx vitest run tests/components/ScrollToTop.test.tsx
```

Expected: FAIL — `ScrollToTop` module not found.

- [ ] **Step 3: Create ScrollToTop component**

Create `src/components/ScrollToTop.tsx`:

```tsx
import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

export function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}
```

- [ ] **Step 4: Add ScrollToTop to App.tsx**

Replace the entire contents of `src/App.tsx` with:

```tsx
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Header } from '@/components/layout/Header'
import { Footer } from '@/components/layout/Footer'
import { ScrollToTop } from '@/components/ScrollToTop'
import HomePage from '@/pages/HomePage'
import QuotePage from '@/pages/QuotePage'
import GalleryPage from '@/pages/GalleryPage'
import FAQPage from '@/pages/FAQPage'
import TermsPage from '@/pages/TermsPage'

export default function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <Header />
      <div className="pt-16">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/quote" element={<QuotePage />} />
          <Route path="/gallery" element={<GalleryPage />} />
          <Route path="/faq" element={<FAQPage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
      <Footer />
    </BrowserRouter>
  )
}
```

- [ ] **Step 5: Run tests to verify they pass**

```
npx vitest run tests/components/ScrollToTop.test.tsx
```

Expected: 2 tests PASS.

- [ ] **Step 6: Type check**

```
npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 7: Commit**

```
git add src/components/ScrollToTop.tsx src/App.tsx tests/components/ScrollToTop.test.tsx
git commit -m "feat: scroll to top on every route navigation"
```

---

### Task 2: Fix dropzone blank gap and clickable-while-parsing bug

**Files:**
- Modify: `src/components/quote/FileDropzone.tsx`

**Interfaces:**
- Consumes: nothing new — internal change only
- Produces: same `FileDropzoneProps` and `onFileParsed` callback — no interface change

---

- [ ] **Step 1: Write the failing test**

Create `tests/components/FileDropzone.test.tsx`:

```tsx
import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { FileDropzone } from '@/components/quote/FileDropzone'

vi.mock('@/lib/stl-parser', () => ({
  parseModelFile: vi.fn(),
}))

describe('FileDropzone', () => {
  it('renders the upload area', () => {
    render(<FileDropzone onFileParsed={vi.fn()} />)
    expect(screen.getByText(/drag & drop your 3d file/i)).toBeDefined()
  })
})
```

- [ ] **Step 2: Run test to verify it passes baseline**

```
npx vitest run tests/components/FileDropzone.test.tsx
```

Expected: 1 test PASS. (This establishes the component renders correctly before we change it.)

- [ ] **Step 3: Apply the two fixes to FileDropzone.tsx**

Replace the entire contents of `src/components/quote/FileDropzone.tsx` with:

```tsx
import { useCallback, useState } from 'react'
import { useDropzone } from 'react-dropzone'
import { motion, AnimatePresence } from 'framer-motion'
import { Upload, AlertCircle, Loader2 } from 'lucide-react'
import { parseModelFile, type ParsedModel } from '@/lib/stl-parser'

interface FileDropzoneProps {
  onFileParsed: (model: ParsedModel, file: File) => void
}

const ACCEPTED_TYPES = { 'model/stl': ['.stl'], 'model/obj': ['.obj'], 'model/3mf': ['.3mf'] }
const MAX_SIZE_BYTES = 50 * 1024 * 1024

export function FileDropzone({ onFileParsed }: FileDropzoneProps) {
  const [status, setStatus] = useState<'idle' | 'parsing' | 'error'>('idle')
  const [errorMessage, setErrorMessage] = useState('')
  const isParsing = status === 'parsing'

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

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: ACCEPTED_TYPES,
    maxFiles: 1,
    maxSize: MAX_SIZE_BYTES,
    disabled: isParsing,
  })

  return (
    <div className="w-full max-w-2xl mx-auto">
      <div
        {...getRootProps()}
        className={`relative rounded-2xl border-2 border-dashed p-16 text-center transition-all duration-200 ${
          isParsing
            ? 'border-brand-500 bg-brand-900/20 pointer-events-none opacity-60'
            : 'cursor-pointer ' + (isDragActive ? 'border-brand-500 bg-brand-900/20' : 'border-zinc-700 bg-zinc-900/50 hover:border-zinc-500 hover:bg-zinc-900')
        }`}
      >
        <input {...getInputProps()} />
        <AnimatePresence>
          {isParsing ? (
            <motion.div key="parsing" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center gap-4">
              <Loader2 className="w-12 h-12 text-brand-500 animate-spin" />
              <p className="text-zinc-300 font-medium">Analysing your model…</p>
            </motion.div>
          ) : (
            <motion.div key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center gap-4">
              <Upload className={`w-12 h-12 ${isDragActive ? 'text-brand-500' : 'text-zinc-500'}`} />
              <div>
                <p className="text-zinc-200 font-semibold text-lg mb-1">
                  {isDragActive ? 'Drop your file here' : 'Drag & drop your 3D file'}
                </p>
                <p className="text-zinc-500 text-sm">or click to browse</p>
              </div>
              <div className="flex gap-2 mt-2">
                {['.stl', '.obj', '.3mf'].map(ext => (
                  <span key={ext} className="px-2 py-1 rounded text-xs font-mono bg-zinc-800 text-zinc-400 border border-zinc-700">{ext}</span>
                ))}
              </div>
              <p className="text-zinc-600 text-xs">Max file size: 50 MB</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <AnimatePresence>
        {status === 'error' && (
          <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-4 flex items-start gap-3 p-4 rounded-lg bg-red-950/40 border border-red-800/60 text-red-300 text-sm">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{errorMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
```

Key changes from original:
1. `AnimatePresence` — removed `mode="wait"` (exit and enter now animate concurrently, no blank gap)
2. `useDropzone` — added `disabled: isParsing` (blocks all clicks/drags while parsing)
3. Container `className` — adds `pointer-events-none opacity-60` while parsing for visual feedback
4. `cursor-pointer` — only applied when not parsing (dropzone adds it to root props, so we remove it when disabled)

- [ ] **Step 4: Run tests to verify still passing**

```
npx vitest run tests/components/FileDropzone.test.tsx
```

Expected: 1 test PASS.

- [ ] **Step 5: Type check**

```
npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 6: Commit**

```
git add src/components/quote/FileDropzone.tsx tests/components/FileDropzone.test.tsx
git commit -m "fix: disable dropzone during parsing and remove animation blank gap"
```

---

### Task 3: Tune OrbitControls and update hint text

**Files:**
- Modify: `src/components/scene/ModelViewer.tsx`
- Modify: `src/pages/QuotePage.tsx`

**Interfaces:**
- No interface changes — visual/behavioural tuning only

---

- [ ] **Step 1: Update OrbitControls in ModelViewer.tsx**

Replace the entire contents of `src/components/scene/ModelViewer.tsx` with:

```tsx
import { Suspense, useMemo } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls, Environment, Center, GizmoHelper, GizmoViewport } from '@react-three/drei'
import * as THREE from 'three'
import { normalizeGeometryForDisplay } from '@/lib/stl-parser'

interface ModelViewerProps {
  geometry: THREE.BufferGeometry
}

function Model({ geometry }: { geometry: THREE.BufferGeometry }) {
  const normalized = useMemo(() => normalizeGeometryForDisplay(geometry), [geometry])
  return (
    <Center>
      <mesh geometry={normalized}>
        <meshStandardMaterial color="#8b5cf6" metalness={0.3} roughness={0.5} />
      </mesh>
    </Center>
  )
}

export function ModelViewer({ geometry }: ModelViewerProps) {
  return (
    <div className="w-full h-80 rounded-xl overflow-hidden border border-zinc-800 bg-zinc-900">
      <Canvas camera={{ position: [0, 0, 5], fov: 45 }} dpr={[1, 2]}>
        <ambientLight intensity={0.6} />
        <directionalLight position={[5, 10, 5]} intensity={1.2} castShadow />
        <pointLight position={[-5, -5, 5]} color="#8b5cf6" intensity={0.5} />
        <Suspense fallback={null}>
          <Model geometry={geometry} />
          <Environment preset="studio" />
        </Suspense>
        <OrbitControls
          makeDefault
          enableDamping
          dampingFactor={0.15}
          rotateSpeed={0.6}
          zoomSpeed={0.8}
          minDistance={1.5}
          maxDistance={12}
        />
        <GizmoHelper alignment="bottom-right" margin={[60, 60]}>
          <GizmoViewport />
        </GizmoHelper>
      </Canvas>
    </div>
  )
}
```

Changes from original:
- `dampingFactor`: `0.05` → `0.15` (smoother deceleration)
- Added `rotateSpeed={0.6}` (40% slower rotation)
- Added `zoomSpeed={0.8}` (20% slower zoom)
- Added `minDistance={1.5}` (can't zoom inside the mesh)
- Added `maxDistance={12}` (can't lose the model in empty space)

- [ ] **Step 2: Update hint text in QuotePage.tsx**

In `src/pages/QuotePage.tsx`, find line 64 and replace the hint text:

```tsx
// Before
<div className="text-sm text-zinc-500 text-center">Drag to rotate · Scroll to zoom · Right-click to pan</div>

// After
<div className="text-sm text-zinc-500 text-center">Left drag to rotate · Scroll to zoom · Right drag to pan</div>
```

- [ ] **Step 3: Type check**

```
npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 4: Run full test suite**

```
npx vitest run
```

Expected: all tests pass (existing + new from Tasks 1 and 2).

- [ ] **Step 5: Commit**

```
git add src/components/scene/ModelViewer.tsx src/pages/QuotePage.tsx
git commit -m "fix: tune orbit controls sensitivity and update hint text"
```
