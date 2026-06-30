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
