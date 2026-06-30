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
  group.updateWorldMatrix(true, true)
  const geometries: THREE.BufferGeometry[] = []
  group.traverse((child) => {
    const mesh = child as THREE.Mesh
    if (mesh.isMesh && mesh.geometry) {
      const cloned = (mesh.geometry as THREE.BufferGeometry).clone()
      cloned.applyMatrix4(mesh.matrixWorld)
      geometries.push(cloned)
    }
  })
  if (geometries.length === 0) throw new Error('No printable geometry found in file.')
  if (geometries.length === 1) return geometries[0]
  const merged = mergeGeometries(geometries)
  geometries.forEach(g => g.dispose())
  if (!merged) throw new Error('Could not combine meshes in this file: the objects have incompatible vertex attributes. Try re-exporting with consistent normals/UVs, or contact us for help.')
  return merged
}

function buildModelFromGeometry(geometry: THREE.BufferGeometry): ParsedModel {
  const flat = geometry.index ? geometry.toNonIndexed() : geometry
  flat.computeBoundingBox()
  const bb = flat.boundingBox!
  return {
    geometry,  // keep original geometry for 3D display
    dimensions: {
      x: bb.max.x - bb.min.x,
      y: bb.max.y - bb.min.y,
      z: bb.max.z - bb.min.z,
    },
    volumeCm3: computeVolumeFromPositions(flat.attributes.position.array as Float32Array),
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
