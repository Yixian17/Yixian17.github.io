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
