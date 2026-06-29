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
