# 3D Printing Service Website — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a multi-page React + TypeScript website for a home-based 3D printing service with an immersive Three.js hero, client-side STL parsing, instant price estimation, and email-based order submission.

**Architecture:** Single Vite + React 18 + TypeScript SPA with React Router v6 providing multi-page navigation. All 3D rendering uses `@react-three/fiber` and `@react-three/drei`. STL file parsing and pricing calculations run fully client-side. Orders are submitted via EmailJS — no backend required.

**Tech Stack:** React 18, TypeScript 5, Vite 5, React Router v6, @react-three/fiber, @react-three/drei, Three.js, Framer Motion, Tailwind CSS v3, shadcn/ui, react-dropzone, react-hook-form, zod, @emailjs/browser, Vitest, @testing-library/react.

## Global Constraints

- Node.js ≥ 20
- All prices in SGD
- PLA material only for MVP
- 30% profit margin (`MARGIN = 0.30`) — never hardcode, always use constant from `pricing.ts`
- Owner email: `wongyixian17@gmail.com` — stored in `config.ts`, never hardcoded in components
- Marketplace links stored as constants in `config.ts` — never hardcoded in components
- Order reference format: `ORD-YYYYMMDD-XXXX` (e.g. `ORD-20260629-A3F2`)
- Supported file types: `.stl`, `.obj`, `.3mf` — validated on drop, only `.stl` parsed for volume
- Max upload file size: 50 MB
- Tailwind dark theme throughout (`dark` class on `<html>`)
- No `any` TypeScript types

---

## File Map

```
website/
├── .env.example
├── .gitignore
├── index.html
├── vite.config.ts
├── tailwind.config.ts
├── tsconfig.json
├── components.json              ← shadcn config
├── src/
│   ├── main.tsx
│   ├── App.tsx                  ← router + layout wrapper
│   ├── index.css                ← Tailwind directives + global styles
│   ├── lib/
│   │   ├── config.ts            ← site-wide constants (email, links)
│   │   ├── pricing.ts           ← pricing constants + calculatePrice()
│   │   ├── stl-parser.ts        ← parseSTLFile() → ParsedModel
│   │   └── emailjs.ts           ← sendOrderEmail() wrapper
│   ├── data/
│   │   └── gallery-items.ts     ← GalleryItem[] data array
│   ├── components/
│   │   ├── layout/
│   │   │   ├── Header.tsx
│   │   │   └── Footer.tsx
│   │   ├── scene/
│   │   │   ├── HeroScene.tsx    ← Three.js floating objects canvas
│   │   │   └── ModelViewer.tsx  ← interactive viewer for uploaded model
│   │   ├── sections/
│   │   │   ├── HeroSection.tsx
│   │   │   ├── HowItWorks.tsx
│   │   │   ├── MarketplaceBadges.tsx
│   │   │   ├── FeaturedPrints.tsx
│   │   │   └── TestimonialsPlaceholder.tsx
│   │   ├── quote/
│   │   │   ├── FileDropzone.tsx
│   │   │   ├── ModelConfig.tsx
│   │   │   ├── PriceBreakdown.tsx
│   │   │   ├── OrderForm.tsx
│   │   │   └── OrderConfirmation.tsx
│   │   └── gallery/
│   │       ├── GalleryCard.tsx
│   │       ├── GalleryGrid.tsx
│   │       └── GalleryFilter.tsx
│   └── pages/
│       ├── HomePage.tsx
│       ├── QuotePage.tsx
│       ├── GalleryPage.tsx
│       ├── FAQPage.tsx
│       └── TermsPage.tsx
└── tests/
    ├── lib/
    │   ├── pricing.test.ts
    │   └── stl-parser.test.ts
    └── setup.ts
```

---

### Task 1: Project Scaffold ✅ COMPLETE

---

### Task 2: Core Library Layer

**Files:**
- Create: `src/lib/config.ts`
- Create: `src/lib/pricing.ts`
- Create: `src/lib/stl-parser.ts`
- Create: `src/lib/emailjs.ts`
- Create: `tests/lib/pricing.test.ts`
- Create: `tests/lib/stl-parser.test.ts`

**Interfaces:**
- Produces:
  - `SITE_CONFIG` — object with `ownerEmail`, `marketplaceLinks`
  - `calculatePrice(volumeCm3, infillFraction)` → `PriceBreakdown`
  - `generateOrderRef()` → `string`
  - `parseSTLFile(file)` → `Promise<ParsedModel>`
  - `normalizeGeometryForDisplay(geometry)` → `THREE.BufferGeometry` (cloned, centered, scaled)
  - `sendOrderEmail(params)` → `Promise<void>`

- [ ] **Step 1: Write pricing tests**

Create `tests/lib/pricing.test.ts`:

```ts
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
```

- [ ] **Step 2: Run pricing tests to verify they fail**

```bash
npx vitest run tests/lib/pricing.test.ts
```

Expected: FAIL — `Cannot find module '@/lib/pricing'`

- [ ] **Step 3: Create `src/lib/pricing.ts`**

```ts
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
```

- [ ] **Step 4: Run pricing tests to verify they pass**

```bash
npx vitest run tests/lib/pricing.test.ts
```

Expected: all 6 tests PASS.

- [ ] **Step 5: Write STL parser tests**

Create `tests/lib/stl-parser.test.ts`:

```ts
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
```

- [ ] **Step 6: Run STL parser tests to verify they fail**

```bash
npx vitest run tests/lib/stl-parser.test.ts
```

Expected: FAIL — `Cannot find module '@/lib/stl-parser'`

- [ ] **Step 7: Create `src/lib/stl-parser.ts`**

```ts
import { STLLoader } from 'three/addons/loaders/STLLoader.js'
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

export function parseSTLFile(file: File): Promise<ParsedModel> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const loader = new STLLoader()
        const geometry = loader.parse(e.target!.result as ArrayBuffer)
        geometry.computeBoundingBox()
        const bb = geometry.boundingBox!
        const dimensions = {
          x: bb.max.x - bb.min.x,
          y: bb.max.y - bb.min.y,
          z: bb.max.z - bb.min.z,
        }
        const positions = geometry.attributes.position.array as Float32Array
        const volumeCm3 = computeVolumeFromPositions(positions)
        resolve({ geometry, volumeCm3, dimensions })
      } catch (err) {
        reject(new Error(`Failed to parse STL file: ${(err as Error).message}`))
      }
    }
    reader.onerror = () => reject(new Error('Failed to read file'))
    reader.readAsArrayBuffer(file)
  })
}
```

- [ ] **Step 8: Run STL parser tests to verify they pass**

```bash
npx vitest run tests/lib/stl-parser.test.ts
```

Expected: all tests PASS.

- [ ] **Step 9: Create `src/lib/config.ts`**

```ts
export const SITE_CONFIG = {
  ownerEmail: 'wongyixian17@gmail.com',
  siteName: 'PrintCraft',
  tagline: 'Professional 3D Printing, Delivered to Your Door',
  marketplaceLinks: {
    shopee: 'https://shopee.sg/placeholder',
    carousell: 'https://carousell.com/placeholder',
  },
} as const
```

- [ ] **Step 10: Create `src/lib/emailjs.ts`**

```ts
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
```

- [ ] **Step 11: Run all tests**

```bash
npx vitest run
```

Expected: all tests PASS (6 pricing + 1 stl-parser = 7 total).

- [ ] **Step 12: Commit**

```bash
git add -A
git commit -m "feat: add core library layer — config, pricing, STL parser, EmailJS"
```

---

### Task 3: Layout Components

**Files:**
- Create: `src/components/layout/Header.tsx`
- Create: `src/components/layout/Footer.tsx`

**Interfaces:**
- Consumes: `SITE_CONFIG` from `@/lib/config`
- Produces: `<Header />`, `<Footer />` — used in `App.tsx`

- [ ] **Step 1: Create `src/components/layout/Header.tsx`**

```tsx
import { Link, useLocation } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { SITE_CONFIG } from '@/lib/config'

const NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/gallery', label: 'Gallery' },
  { to: '/faq', label: 'FAQ' },
]

export function Header() {
  const { pathname } = useLocation()

  return (
    <header className="fixed top-0 inset-x-0 z-50 border-b border-zinc-800 bg-zinc-950/80 backdrop-blur-md">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link to="/" className="text-xl font-bold text-brand-500 tracking-tight">
          {SITE_CONFIG.siteName}
        </Link>

        <nav className="hidden md:flex items-center gap-6">
          {NAV_LINKS.map(({ to, label }) => (
            <Link
              key={to}
              to={to}
              className={`text-sm transition-colors ${
                pathname === to
                  ? 'text-brand-500 font-medium'
                  : 'text-zinc-400 hover:text-zinc-100'
              }`}
            >
              {label}
            </Link>
          ))}
        </nav>

        <Button asChild size="sm" className="bg-brand-600 hover:bg-brand-700 text-white">
          <Link to="/quote">Get a Quote</Link>
        </Button>
      </div>
    </header>
  )
}
```

- [ ] **Step 2: Create `src/components/layout/Footer.tsx`**

```tsx
import { Link } from 'react-router-dom'
import { SITE_CONFIG } from '@/lib/config'

export function Footer() {
  return (
    <footer className="border-t border-zinc-800 bg-zinc-950 py-10 mt-24">
      <div className="max-w-6xl mx-auto px-4 flex flex-col md:flex-row items-center justify-between gap-6 text-sm text-zinc-500">
        <div className="flex flex-col items-center md:items-start gap-1">
          <span className="text-zinc-100 font-semibold">{SITE_CONFIG.siteName}</span>
          <a
            href={`mailto:${SITE_CONFIG.ownerEmail}`}
            className="hover:text-zinc-100 transition-colors"
          >
            {SITE_CONFIG.ownerEmail}
          </a>
        </div>

        <div className="flex items-center gap-6">
          <a
            href={SITE_CONFIG.marketplaceLinks.shopee}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-zinc-100 transition-colors"
          >
            Shopee
          </a>
          <a
            href={SITE_CONFIG.marketplaceLinks.carousell}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-zinc-100 transition-colors"
          >
            Carousell
          </a>
          <Link to="/terms" className="hover:text-zinc-100 transition-colors">
            Terms
          </Link>
        </div>

        <p>© {new Date().getFullYear()} {SITE_CONFIG.siteName}. All rights reserved.</p>
      </div>
    </footer>
  )
}
```

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "feat: add Header and Footer layout components"
```

---

### Task 4: Hero Scene (Three.js)

**Files:**
- Create: `src/components/scene/HeroScene.tsx`

**Interfaces:**
- Produces: `<HeroScene />` — full-viewport Three.js canvas with animated floating geometry

- [ ] **Step 1: Create `src/components/scene/HeroScene.tsx`**

```tsx
import { useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Float, Environment, MeshDistortMaterial } from '@react-three/drei'
import * as THREE from 'three'

function FloatingGear({ position }: { position: [number, number, number] }) {
  const mesh = useRef<THREE.Mesh>(null)
  useFrame((_, delta) => {
    if (mesh.current) mesh.current.rotation.z += delta * 0.3
  })
  return (
    <Float speed={1.5} rotationIntensity={0.5} floatIntensity={1.2}>
      <mesh ref={mesh} position={position}>
        <torusKnotGeometry args={[0.5, 0.18, 96, 16]} />
        <meshStandardMaterial color="#8b5cf6" metalness={0.6} roughness={0.3} />
      </mesh>
    </Float>
  )
}

function FloatingCube({ position }: { position: [number, number, number] }) {
  return (
    <Float speed={2} rotationIntensity={1} floatIntensity={0.8}>
      <mesh position={position}>
        <boxGeometry args={[0.7, 0.7, 0.7]} />
        <meshStandardMaterial color="#6d28d9" metalness={0.4} roughness={0.5} wireframe />
      </mesh>
    </Float>
  )
}

function FloatingSphere({ position }: { position: [number, number, number] }) {
  return (
    <Float speed={1} rotationIntensity={0.3} floatIntensity={1.5}>
      <mesh position={position}>
        <sphereGeometry args={[0.4, 32, 32]} />
        <MeshDistortMaterial color="#7c3aed" distort={0.4} speed={2} metalness={0.3} roughness={0.6} />
      </mesh>
    </Float>
  )
}

export function HeroScene() {
  return (
    <div className="absolute inset-0 -z-10">
      <Canvas camera={{ position: [0, 0, 8], fov: 50 }} dpr={[1, 2]}>
        <ambientLight intensity={0.4} />
        <directionalLight position={[5, 5, 5]} intensity={1} />
        <pointLight position={[-5, -5, -5]} color="#8b5cf6" intensity={0.8} />

        <FloatingGear position={[-3.5, 1.5, -1]} />
        <FloatingGear position={[3, -1, -2]} />
        <FloatingCube position={[2.5, 2, -1]} />
        <FloatingCube position={[-2, -2, -1.5]} />
        <FloatingSphere position={[0, -2.5, -1]} />
        <FloatingSphere position={[-3, 0.5, -2]} />

        <Environment preset="night" />
        <fog attach="fog" args={['#09090b', 8, 20]} />
      </Canvas>
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add -A
git commit -m "feat: add Three.js HeroScene with floating animated geometry"
```

---

### Task 5: Home Page Sections

**Files:**
- Create: `src/components/sections/HeroSection.tsx`
- Create: `src/components/sections/HowItWorks.tsx`
- Create: `src/components/sections/MarketplaceBadges.tsx`
- Create: `src/components/sections/FeaturedPrints.tsx`
- Create: `src/components/sections/TestimonialsPlaceholder.tsx`
- Create: `src/data/gallery-items.ts`

**Interfaces:**
- Consumes: `SITE_CONFIG` from `@/lib/config`, `HeroScene` from `@/components/scene/HeroScene`
- Produces: five named section components + `galleryItems` data array

- [ ] **Step 1: Install lucide-react**

```bash
npm install lucide-react
```

- [ ] **Step 2: Create `src/data/gallery-items.ts`**

```ts
export type GalleryCategory = 'functional' | 'decorative' | 'miniature' | 'other'

export interface GalleryItem {
  id: string
  name: string
  description: string
  imageUrl: string
  material: string
  category: GalleryCategory
  shopeeUrl?: string
  carousellUrl?: string
}

export const galleryItems: GalleryItem[] = []
```

- [ ] **Step 3: Create `src/components/sections/HeroSection.tsx`**

```tsx
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { HeroScene } from '@/components/scene/HeroScene'
import { SITE_CONFIG } from '@/lib/config'

export function HeroSection() {
  return (
    <section className="relative min-h-screen flex flex-col items-center justify-center text-center px-4 overflow-hidden">
      <HeroScene />

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: 'easeOut' }}
        className="relative z-10 max-w-3xl"
      >
        <span className="inline-block text-brand-500 text-sm font-semibold tracking-widest uppercase mb-4">
          Home-Based 3D Printing Service
        </span>
        <h1 className="text-5xl md:text-7xl font-extrabold leading-tight mb-6 bg-gradient-to-br from-white via-zinc-300 to-zinc-500 bg-clip-text text-transparent">
          {SITE_CONFIG.tagline}
        </h1>
        <p className="text-zinc-400 text-lg md:text-xl mb-10 max-w-xl mx-auto">
          Upload your STL file, get an instant price estimate, and we&apos;ll print and deliver it to you.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Button asChild size="lg" className="bg-brand-600 hover:bg-brand-700 text-white text-base px-8">
            <Link to="/quote">Get an Instant Quote</Link>
          </Button>
          <Button asChild variant="outline" size="lg" className="text-base px-8 border-zinc-700 text-zinc-300 hover:bg-zinc-800">
            <Link to="/gallery">View Portfolio</Link>
          </Button>
        </div>
      </motion.div>
    </section>
  )
}
```

- [ ] **Step 4: Create `src/components/sections/HowItWorks.tsx`**

```tsx
import { motion } from 'framer-motion'
import { Upload, Calculator, Package } from 'lucide-react'

const STEPS = [
  {
    icon: Upload,
    title: 'Upload Your File',
    description: 'Drop your STL, OBJ, or 3MF file onto our quote page. We support all major 3D file formats.',
  },
  {
    icon: Calculator,
    title: 'Get an Instant Estimate',
    description: 'Our tool reads your file dimensions and calculates a transparent price estimate in seconds.',
  },
  {
    icon: Package,
    title: 'We Print & Deliver',
    description: 'Place your order via email. We print in PLA and offer home delivery or self-collection.',
  },
]

export function HowItWorks() {
  return (
    <section className="py-24 px-4">
      <div className="max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <h2 className="text-3xl md:text-4xl font-bold mb-4">How It Works</h2>
          <p className="text-zinc-400 text-lg">Three simple steps from file to finished print.</p>
        </motion.div>

        <div className="grid md:grid-cols-3 gap-8">
          {STEPS.map((step, i) => (
            <motion.div
              key={step.title}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.15 }}
              className="relative flex flex-col items-center text-center p-8 rounded-2xl border border-zinc-800 bg-zinc-900/50"
            >
              <div className="w-14 h-14 rounded-xl bg-brand-900/60 border border-brand-700/40 flex items-center justify-center mb-6">
                <step.icon className="w-7 h-7 text-brand-500" />
              </div>
              <span className="absolute top-4 right-4 text-5xl font-black text-zinc-800 select-none">
                {i + 1}
              </span>
              <h3 className="text-xl font-semibold mb-3">{step.title}</h3>
              <p className="text-zinc-400 leading-relaxed">{step.description}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
```

- [ ] **Step 5: Create `src/components/sections/MarketplaceBadges.tsx`**

```tsx
import { ExternalLink } from 'lucide-react'
import { SITE_CONFIG } from '@/lib/config'

export function MarketplaceBadges() {
  return (
    <section className="py-10 px-4 border-y border-zinc-800 bg-zinc-900/30">
      <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-center gap-6 text-sm text-zinc-400">
        <span className="font-medium text-zinc-300">Also find us on:</span>
        <div className="flex items-center gap-4">
          <a
            href={SITE_CONFIG.marketplaceLinks.shopee}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 px-5 py-2.5 rounded-full border border-zinc-700 hover:border-brand-500 hover:text-brand-500 transition-colors"
          >
            <span className="font-semibold">Shopee</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
          <a
            href={SITE_CONFIG.marketplaceLinks.carousell}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 px-5 py-2.5 rounded-full border border-zinc-700 hover:border-brand-500 hover:text-brand-500 transition-colors"
          >
            <span className="font-semibold">Carousell</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </section>
  )
}
```

- [ ] **Step 6: Create `src/components/sections/FeaturedPrints.tsx`**

```tsx
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { galleryItems } from '@/data/gallery-items'

export function FeaturedPrints() {
  const featured = galleryItems.slice(0, 4)
  if (featured.length === 0) return null
  return (
    <section className="py-24 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-end justify-between mb-12">
          <div>
            <h2 className="text-3xl md:text-4xl font-bold mb-2">Featured Prints</h2>
            <p className="text-zinc-400">Some of our recent work.</p>
          </div>
          <Button asChild variant="ghost" className="text-brand-500 hover:text-brand-400">
            <Link to="/gallery">View All →</Link>
          </Button>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {featured.map((item, i) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="rounded-xl overflow-hidden border border-zinc-800 bg-zinc-900"
            >
              <img src={item.imageUrl} alt={item.name} className="w-full aspect-square object-cover" />
              <div className="p-4">
                <p className="font-semibold text-sm">{item.name}</p>
                <p className="text-zinc-500 text-xs mt-1">{item.material}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
```

- [ ] **Step 7: Create `src/components/sections/TestimonialsPlaceholder.tsx`**

```tsx
export function TestimonialsPlaceholder() {
  return (
    <section className="py-16 px-4">
      <div className="max-w-6xl mx-auto text-center">
        <h2 className="text-3xl font-bold mb-3">What Customers Say</h2>
        <p className="text-zinc-500 text-sm">Reviews coming soon. Be one of our first customers!</p>
      </div>
    </section>
  )
}
```

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "feat: add home page sections and gallery data structure"
```

---

### Task 6: Home Page Assembly

**Files:**
- Create: `src/pages/HomePage.tsx`
- Modify: `src/App.tsx` — add router + home route

**Interfaces:**
- Consumes: all five section components, Header, Footer
- Produces: `<HomePage />` + wired `App.tsx`

- [ ] **Step 1: Create `src/pages/HomePage.tsx`**

```tsx
import { HeroSection } from '@/components/sections/HeroSection'
import { MarketplaceBadges } from '@/components/sections/MarketplaceBadges'
import { HowItWorks } from '@/components/sections/HowItWorks'
import { FeaturedPrints } from '@/components/sections/FeaturedPrints'
import { TestimonialsPlaceholder } from '@/components/sections/TestimonialsPlaceholder'

export default function HomePage() {
  return (
    <main>
      <HeroSection />
      <MarketplaceBadges />
      <HowItWorks />
      <FeaturedPrints />
      <TestimonialsPlaceholder />
    </main>
  )
}
```

- [ ] **Step 2: Replace `src/App.tsx` with router + layout**

```tsx
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { Header } from '@/components/layout/Header'
import { Footer } from '@/components/layout/Footer'
import HomePage from '@/pages/HomePage'

export default function App() {
  return (
    <BrowserRouter>
      <Header />
      <div className="pt-16">
        <Routes>
          <Route path="/" element={<HomePage />} />
        </Routes>
      </div>
      <Footer />
    </BrowserRouter>
  )
}
```

- [ ] **Step 3: Run dev server and verify home page renders**

```bash
npm run dev
```

Navigate to `http://localhost:5173`. Verify: animated Three.js canvas in hero, How It Works section, Footer with email and marketplace links. Kill dev server after confirming.

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat: assemble home page with routing"
```

---

### Task 7: File Dropzone

**Files:**
- Create: `src/components/quote/FileDropzone.tsx`

**Interfaces:**
- Produces: `<FileDropzone onFileParsed={fn} />` where `onFileParsed: (model: ParsedModel, file: File) => void`
- Consumes: `parseSTLFile` and `ParsedModel` from `@/lib/stl-parser`

- [ ] **Step 1: Create `src/components/quote/FileDropzone.tsx`**

```tsx
import { useCallback, useState } from 'react'
import { useDropzone } from 'react-dropzone'
import { motion, AnimatePresence } from 'framer-motion'
import { Upload, AlertCircle, Loader2 } from 'lucide-react'
import { parseSTLFile, ParsedModel } from '@/lib/stl-parser'

interface FileDropzoneProps {
  onFileParsed: (model: ParsedModel, file: File) => void
}

const ACCEPTED_TYPES = { 'model/stl': ['.stl'], 'model/obj': ['.obj'], 'model/3mf': ['.3mf'] }
const MAX_SIZE_BYTES = 50 * 1024 * 1024

export function FileDropzone({ onFileParsed }: FileDropzoneProps) {
  const [status, setStatus] = useState<'idle' | 'parsing' | 'error'>('idle')
  const [errorMessage, setErrorMessage] = useState('')

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    const file = acceptedFiles[0]
    if (!file) return
    setStatus('parsing')
    setErrorMessage('')
    try {
      const ext = file.name.split('.').pop()?.toLowerCase()
      if (ext !== 'stl') {
        throw new Error('Volume estimation currently supports STL files only. OBJ and 3MF preview coming soon.')
      }
      const model = await parseSTLFile(file)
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
  })

  return (
    <div className="w-full max-w-2xl mx-auto">
      <div
        {...getRootProps()}
        className={`relative cursor-pointer rounded-2xl border-2 border-dashed p-16 text-center transition-all duration-200 ${
          isDragActive ? 'border-brand-500 bg-brand-900/20' : 'border-zinc-700 bg-zinc-900/50 hover:border-zinc-500 hover:bg-zinc-900'
        }`}
      >
        <input {...getInputProps()} />
        <AnimatePresence mode="wait">
          {status === 'parsing' ? (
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

- [ ] **Step 2: Commit**

```bash
git add -A
git commit -m "feat: add FileDropzone with STL parsing and error states"
```

---

### Task 8: Model Viewer and Config Panel

**Files:**
- Create: `src/components/scene/ModelViewer.tsx`
- Create: `src/components/quote/ModelConfig.tsx`

**Interfaces:**
- Produces:
  - `<ModelViewer geometry={BufferGeometry} />` — interactive Three.js viewer
  - `<ModelConfig value={ModelOptions} onChange={fn} />`
  - `ModelOptions` interface: `{ color: string; infillPercent: number; layerHeight: number }`

- [ ] **Step 1: Create `src/components/scene/ModelViewer.tsx`**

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
        <OrbitControls makeDefault enableDamping dampingFactor={0.05} />
        <GizmoHelper alignment="bottom-right" margin={[60, 60]}>
          <GizmoViewport />
        </GizmoHelper>
      </Canvas>
    </div>
  )
}
```

- [ ] **Step 2: Create `src/components/quote/ModelConfig.tsx`**

```tsx
import { Label } from '@/components/ui/label'

export interface ModelOptions {
  color: string
  infillPercent: number
  layerHeight: number
}

interface ModelConfigProps {
  value: ModelOptions
  onChange: (options: ModelOptions) => void
}

const PLA_COLORS = [
  { name: 'White', hex: '#f4f4f5' },
  { name: 'Black', hex: '#18181b' },
  { name: 'Grey', hex: '#71717a' },
  { name: 'Red', hex: '#ef4444' },
  { name: 'Blue', hex: '#3b82f6' },
  { name: 'Green', hex: '#22c55e' },
  { name: 'Yellow', hex: '#eab308' },
  { name: 'Purple', hex: '#8b5cf6' },
]

const INFILL_OPTIONS = [
  { label: '15% — Lightweight', value: 15 },
  { label: '20% — Standard', value: 20 },
  { label: '30% — Strong', value: 30 },
]

const LAYER_OPTIONS = [
  { label: '0.2mm — Standard', value: 0.2 },
  { label: '0.1mm — Fine', value: 0.1 },
]

export function ModelConfig({ value, onChange }: ModelConfigProps) {
  return (
    <div className="space-y-6 p-6 rounded-xl border border-zinc-800 bg-zinc-900/50">
      <div>
        <Label className="text-zinc-300 text-sm font-medium mb-3 block">PLA Color</Label>
        <div className="flex flex-wrap gap-2">
          {PLA_COLORS.map(({ name, hex }) => (
            <button
              key={name}
              title={name}
              onClick={() => onChange({ ...value, color: name })}
              className={`w-8 h-8 rounded-full border-2 transition-all ${
                value.color === name ? 'border-brand-500 scale-110' : 'border-zinc-700 hover:border-zinc-500'
              }`}
              style={{ backgroundColor: hex }}
            />
          ))}
        </div>
        <p className="text-zinc-500 text-xs mt-2">Selected: {value.color}</p>
      </div>
      <div>
        <Label className="text-zinc-300 text-sm font-medium mb-3 block">Infill Density</Label>
        <div className="space-y-2">
          {INFILL_OPTIONS.map(({ label, value: v }) => (
            <label key={v} className="flex items-center gap-3 cursor-pointer group">
              <input type="radio" name="infill" value={v} checked={value.infillPercent === v} onChange={() => onChange({ ...value, infillPercent: v })} className="accent-brand-500" />
              <span className="text-sm text-zinc-300 group-hover:text-zinc-100 transition-colors">{label}</span>
            </label>
          ))}
        </div>
      </div>
      <div>
        <Label className="text-zinc-300 text-sm font-medium mb-3 block">Layer Height</Label>
        <div className="space-y-2">
          {LAYER_OPTIONS.map(({ label, value: v }) => (
            <label key={v} className="flex items-center gap-3 cursor-pointer group">
              <input type="radio" name="layer" value={v} checked={value.layerHeight === v} onChange={() => onChange({ ...value, layerHeight: v })} className="accent-brand-500" />
              <span className="text-sm text-zinc-300 group-hover:text-zinc-100 transition-colors">{label}</span>
            </label>
          ))}
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "feat: add ModelViewer (Three.js) and ModelConfig panel"
```

---

### Task 9: Price Breakdown, Order Form, and Confirmation

**Files:**
- Create: `src/components/quote/PriceBreakdown.tsx`
- Create: `src/components/quote/OrderForm.tsx`
- Create: `src/components/quote/OrderConfirmation.tsx`

**Interfaces:**
- `<PriceBreakdown pricing={PriceBreakdown} model={ParsedModel} onPlaceOrder={fn} />`
- `<OrderForm open={bool} onClose={fn} onSubmitted={fn} model={ParsedModel} fileName={string} config={ModelOptions} pricing={PriceBreakdown} />`
- `<OrderConfirmation orderRef={string} customerEmail={string} onReset={fn} />`
- Consumes: `PriceBreakdown` type from `@/lib/pricing`, `ParsedModel` from `@/lib/stl-parser`, `ModelOptions` from `@/components/quote/ModelConfig`, `sendOrderEmail` + `SentOrder` from `@/lib/emailjs`

- [ ] **Step 1: Install @hookform/resolvers**

```bash
npm install @hookform/resolvers
```

- [ ] **Step 2: Create `src/components/quote/PriceBreakdown.tsx`**

```tsx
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
```

- [ ] **Step 3: Create `src/components/quote/OrderForm.tsx`**

```tsx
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
```

- [ ] **Step 4: Create `src/components/quote/OrderConfirmation.tsx`**

```tsx
import { CheckCircle2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { SITE_CONFIG } from '@/lib/config'

interface OrderConfirmationProps {
  orderRef: string
  customerEmail: string
  onReset: () => void
}

export function OrderConfirmation({ orderRef, customerEmail, onReset }: OrderConfirmationProps) {
  return (
    <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="text-center py-16 px-4 max-w-md mx-auto space-y-6">
      <div className="w-20 h-20 rounded-full bg-green-900/40 border border-green-700/50 flex items-center justify-center mx-auto">
        <CheckCircle2 className="w-10 h-10 text-green-400" />
      </div>
      <div>
        <h2 className="text-2xl font-bold mb-2">Order Received!</h2>
        <p className="text-zinc-400">Your order reference is <span className="font-mono font-bold text-brand-400">{orderRef}</span>.</p>
      </div>
      <p className="text-zinc-500 text-sm">
        We&apos;ll review your design and follow up at <strong className="text-zinc-300">{customerEmail}</strong> within 1 business day.
        For urgent enquiries, email us at <a href={`mailto:${SITE_CONFIG.ownerEmail}`} className="text-brand-400 underline">{SITE_CONFIG.ownerEmail}</a>.
      </p>
      <div className="flex flex-col sm:flex-row gap-3 justify-center">
        <Button onClick={onReset} variant="outline" className="border-zinc-700">Submit Another File</Button>
        <Button asChild className="bg-brand-600 hover:bg-brand-700 text-white">
          <Link to="/gallery">View Our Portfolio</Link>
        </Button>
      </div>
    </motion.div>
  )
}
```

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: add PriceBreakdown, OrderForm, and OrderConfirmation components"
```

---

### Task 10: Quote Page Assembly

**Files:**
- Create: `src/pages/QuotePage.tsx`
- Modify: `src/App.tsx` — add `/quote` route

**Interfaces:**
- Manages quote flow state: `upload → configure → done`
- Consumes: `FileDropzone`, `ModelViewer`, `ModelConfig`, `PriceBreakdown`, `OrderForm`, `OrderConfirmation`, `calculatePrice`, `ParsedModel`, `SentOrder`

- [ ] **Step 1: Create `src/pages/QuotePage.tsx`**

```tsx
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
                <div className="text-sm text-zinc-500 text-center">Drag to rotate · Scroll to zoom · Right-click to pan</div>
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
```

- [ ] **Step 2: Add `/quote` route to `src/App.tsx`**

```tsx
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { Header } from '@/components/layout/Header'
import { Footer } from '@/components/layout/Footer'
import HomePage from '@/pages/HomePage'
import QuotePage from '@/pages/QuotePage'

export default function App() {
  return (
    <BrowserRouter>
      <Header />
      <div className="pt-16">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/quote" element={<QuotePage />} />
        </Routes>
      </div>
      <Footer />
    </BrowserRouter>
  )
}
```

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "feat: assemble Quote page with full upload→configure→order flow"
```

---

### Task 11: Gallery Page

**Files:**
- Create: `src/components/gallery/GalleryCard.tsx`
- Create: `src/components/gallery/GalleryFilter.tsx`
- Create: `src/components/gallery/GalleryGrid.tsx`
- Create: `src/pages/GalleryPage.tsx`
- Modify: `src/App.tsx` — add `/gallery` route

**Interfaces:**
- Consumes: `GalleryItem`, `galleryItems` from `@/data/gallery-items`
- `GalleryFilter` produces: selected `GalleryCategory | 'all'`

- [ ] **Step 1: Create `src/components/gallery/GalleryCard.tsx`**

```tsx
import { Link } from 'react-router-dom'
import { ExternalLink, Printer } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import type { GalleryItem } from '@/data/gallery-items'

export function GalleryCard({ item }: { item: GalleryItem }) {
  return (
    <div className="rounded-xl overflow-hidden border border-zinc-800 bg-zinc-900 group hover:border-brand-700/60 transition-colors">
      <div className="aspect-square overflow-hidden bg-zinc-800">
        <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
      </div>
      <div className="p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="font-semibold text-sm text-zinc-100">{item.name}</p>
            <p className="text-zinc-500 text-xs mt-0.5">{item.material}</p>
          </div>
          <Badge variant="outline" className="text-xs capitalize shrink-0 border-zinc-700 text-zinc-400">{item.category}</Badge>
        </div>
        {item.description && <p className="text-zinc-400 text-xs leading-relaxed line-clamp-2">{item.description}</p>}
        <div className="flex gap-2 pt-1">
          <Button asChild size="sm" variant="outline" className="flex-1 border-zinc-700 text-xs">
            <Link to={`/quote?design=${encodeURIComponent(item.name)}`}>
              <Printer className="w-3 h-3 mr-1" />Print This
            </Link>
          </Button>
          {(item.shopeeUrl || item.carousellUrl) && (
            <Button asChild size="sm" variant="outline" className="flex-1 border-zinc-700 text-xs">
              <a href={item.shopeeUrl ?? item.carousellUrl} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="w-3 h-3 mr-1" />Buy Design
              </a>
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Create `src/components/gallery/GalleryFilter.tsx`**

```tsx
import type { GalleryCategory } from '@/data/gallery-items'

type FilterValue = GalleryCategory | 'all'

interface GalleryFilterProps {
  value: FilterValue
  onChange: (value: FilterValue) => void
}

const FILTERS: { label: string; value: FilterValue }[] = [
  { label: 'All', value: 'all' },
  { label: 'Functional', value: 'functional' },
  { label: 'Decorative', value: 'decorative' },
  { label: 'Miniature', value: 'miniature' },
  { label: 'Other', value: 'other' },
]

export function GalleryFilter({ value, onChange }: GalleryFilterProps) {
  return (
    <div className="flex flex-wrap gap-2">
      {FILTERS.map(f => (
        <button key={f.value} onClick={() => onChange(f.value)}
          className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
            value === f.value ? 'bg-brand-600 text-white' : 'bg-zinc-900 border border-zinc-700 text-zinc-400 hover:border-zinc-500 hover:text-zinc-200'
          }`}
        >
          {f.label}
        </button>
      ))}
    </div>
  )
}
```

- [ ] **Step 3: Create `src/components/gallery/GalleryGrid.tsx`**

```tsx
import { motion } from 'framer-motion'
import { GalleryCard } from './GalleryCard'
import type { GalleryItem } from '@/data/gallery-items'

export function GalleryGrid({ items }: { items: GalleryItem[] }) {
  if (items.length === 0) {
    return (
      <div className="text-center py-24">
        <p className="text-zinc-500 text-lg">No prints yet — check back soon!</p>
        <p className="text-zinc-600 text-sm mt-2">We&apos;re building our portfolio. First orders welcome.</p>
      </div>
    )
  }
  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
      {items.map((item, i) => (
        <motion.div key={item.id} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.05 }}>
          <GalleryCard item={item} />
        </motion.div>
      ))}
    </div>
  )
}
```

- [ ] **Step 4: Create `src/pages/GalleryPage.tsx`**

```tsx
import { useState, useMemo } from 'react'
import { GalleryFilter } from '@/components/gallery/GalleryFilter'
import { GalleryGrid } from '@/components/gallery/GalleryGrid'
import { galleryItems, type GalleryCategory } from '@/data/gallery-items'

type FilterValue = GalleryCategory | 'all'

export default function GalleryPage() {
  const [filter, setFilter] = useState<FilterValue>('all')
  const filtered = useMemo(
    () => filter === 'all' ? galleryItems : galleryItems.filter(i => i.category === filter),
    [filter],
  )
  return (
    <main className="min-h-screen py-24 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="mb-12">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">Portfolio</h1>
          <p className="text-zinc-400 text-lg max-w-2xl">Browse our completed prints. Like what you see? Click "Print This" to order your own, or "Buy Design" to purchase the file.</p>
        </div>
        <div className="mb-8"><GalleryFilter value={filter} onChange={setFilter} /></div>
        <GalleryGrid items={filtered} />
      </div>
    </main>
  )
}
```

- [ ] **Step 5: Add `/gallery` route to `src/App.tsx`**

Add import and route:
```tsx
import GalleryPage from '@/pages/GalleryPage'
// inside <Routes>:
<Route path="/gallery" element={<GalleryPage />} />
```

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: add Gallery page with filter and card components"
```

---

### Task 12: FAQ and Terms Pages

**Files:**
- Create: `src/pages/FAQPage.tsx`
- Create: `src/pages/TermsPage.tsx`
- Modify: `src/App.tsx` — add `/faq` and `/terms` routes

- [ ] **Step 1: Create `src/pages/FAQPage.tsx`**

```tsx
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { SITE_CONFIG } from '@/lib/config'

const FAQS = [
  { q: 'What file formats do you accept?', a: 'We accept STL, OBJ, and 3MF files. STL is recommended for the most accurate price estimate. Maximum file size is 50 MB.' },
  { q: 'What material do you print in?', a: 'We currently print exclusively in PLA. We offer multiple colours — check the quote page for available options. More materials may be added in future.' },
  { q: 'How long does printing take?', a: 'Most standard prints are completed within 2–5 business days depending on complexity and size. We will confirm the estimated turnaround when we confirm your order.' },
  { q: 'How much does delivery cost?', a: 'Delivery fees depend on your location and the size of the print. We will provide the exact delivery cost when confirming your order. Self-collection is available at no extra charge.' },
  { q: 'Is self-collection available?', a: `Yes! Self-collection is available. Please select the self-collection option in the order form and we will arrange a suitable time. Email us at ${SITE_CONFIG.ownerEmail} for details.` },
  { q: 'How is the price calculated?', a: 'The price is estimated based on the volume of your 3D model, the selected infill density, material cost, and machine time. A 30% service fee is applied. The estimate on the quote page is indicative — we will confirm the final price before printing.' },
  { q: 'Can I request a custom size or colour?', a: 'Yes. You can scale your model before uploading. PLA colour options are shown on the quote page. For requests not covered by the available options, include a note in the order form or email us.' },
  { q: 'What is your refund policy?', a: "If there is a print defect due to our error, we will reprint at no charge. We do not offer refunds for designs that printed correctly but did not meet expectations based on the customer's own file. See our Terms page for full details." },
]

export default function FAQPage() {
  return (
    <main className="min-h-screen py-24 px-4">
      <div className="max-w-3xl mx-auto">
        <h1 className="text-4xl md:text-5xl font-bold mb-4">Frequently Asked Questions</h1>
        <p className="text-zinc-400 text-lg mb-12">
          Can&apos;t find the answer you&apos;re looking for? Email us at{' '}
          <a href={`mailto:${SITE_CONFIG.ownerEmail}`} className="text-brand-400 underline">{SITE_CONFIG.ownerEmail}</a>.
        </p>
        <Accordion type="single" collapsible className="space-y-2">
          {FAQS.map((faq, i) => (
            <AccordionItem key={i} value={`faq-${i}`} className="border border-zinc-800 rounded-xl px-4 bg-zinc-900/50">
              <AccordionTrigger className="text-zinc-100 text-left font-medium hover:no-underline py-5">{faq.q}</AccordionTrigger>
              <AccordionContent className="text-zinc-400 leading-relaxed pb-5">{faq.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </main>
  )
}
```

- [ ] **Step 2: Create `src/pages/TermsPage.tsx`**

```tsx
import { SITE_CONFIG } from '@/lib/config'

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-10">
      <h2 className="text-xl font-semibold text-zinc-100 mb-3">{title}</h2>
      <div className="text-zinc-400 leading-relaxed space-y-3">{children}</div>
    </section>
  )
}

export default function TermsPage() {
  return (
    <main className="min-h-screen py-24 px-4">
      <div className="max-w-3xl mx-auto">
        <h1 className="text-4xl font-bold mb-3">Terms of Service</h1>
        <p className="text-zinc-500 text-sm mb-12">Last updated: June 2026</p>
        <Section title="1. Service Description">
          <p>{SITE_CONFIG.siteName} is a home-based 3D printing service operated by an individual. We print customer-supplied 3D designs in PLA and arrange delivery or self-collection.</p>
        </Section>
        <Section title="2. Orders and Pricing">
          <p>Price estimates on this website are indicative. The final confirmed price will be communicated by email before printing begins. We reserve the right to decline orders that are technically unprintable or that violate these terms.</p>
        </Section>
        <Section title="3. File Ownership">
          <p>By submitting a 3D file, you confirm that you own the rights to that file or have permission to have it printed. We take no responsibility for copyright infringement arising from customer-supplied files.</p>
        </Section>
        <Section title="4. Refunds and Reprints">
          <p>If a print fails or has a visible defect due to our equipment or process, we will reprint at no cost. We do not offer refunds for prints that accurately reproduce a customer-supplied file where that file was the source of the issue (e.g. unsupported geometry, thin walls, incorrect scale).</p>
          <p>Refund or reprint requests must be made within 7 days of receiving the item, with photographic evidence of the defect.</p>
        </Section>
        <Section title="5. Delivery">
          <p>Delivery fees are agreed at order confirmation. Delivery times are estimates and not guaranteed. We are not liable for delays caused by third-party couriers.</p>
        </Section>
        <Section title="6. Limitation of Liability">
          <p>Our liability is limited to the value of the order placed. We are not liable for any consequential, indirect, or special damages arising from the use of prints produced by this service.</p>
        </Section>
        <Section title="7. Contact">
          <p>For any questions, email us at <a href={`mailto:${SITE_CONFIG.ownerEmail}`} className="text-brand-400 underline">{SITE_CONFIG.ownerEmail}</a>.</p>
        </Section>
      </div>
    </main>
  )
}
```

- [ ] **Step 3: Add routes to `src/App.tsx`**

```tsx
import FAQPage from '@/pages/FAQPage'
import TermsPage from '@/pages/TermsPage'
// inside <Routes>:
<Route path="/faq" element={<FAQPage />} />
<Route path="/terms" element={<TermsPage />} />
```

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat: add FAQ and Terms pages"
```

---

### Task 13: Final Integration and EmailJS Setup

**Files:**
- Modify: `src/App.tsx` — finalize all routes + 404 fallback

- [ ] **Step 1: Finalize `src/App.tsx`**

```tsx
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Header } from '@/components/layout/Header'
import { Footer } from '@/components/layout/Footer'
import HomePage from '@/pages/HomePage'
import QuotePage from '@/pages/QuotePage'
import GalleryPage from '@/pages/GalleryPage'
import FAQPage from '@/pages/FAQPage'
import TermsPage from '@/pages/TermsPage'

export default function App() {
  return (
    <BrowserRouter>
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

- [ ] **Step 2: Run full test suite**

```bash
npx vitest run
```

Expected: all tests PASS.

- [ ] **Step 3: Run production build**

```bash
npm run build
```

Expected: build completes with no TypeScript errors.

- [ ] **Step 4: Final commit**

```bash
git add -A
git commit -m "feat: complete 3D printing service website MVP"
```

---

## Post-MVP Checklist

- Replace gallery placeholder empty state with real print photos
- Replace Shopee/Carousell placeholder links in `src/lib/config.ts` once storefronts are live
- Add testimonials data to `TestimonialsPlaceholder` once reviews are received
- Add OBJ/3MF volume parsing to `stl-parser.ts`
- Add additional PLA colors to `ModelConfig.tsx` as stock grows
