import { useLayoutEffect, useMemo, useRef } from 'react'
import {
  AdditiveBlending,
  CanvasTexture,
  DoubleSide,
  InstancedMesh,
  Matrix4,
  Quaternion,
  Vector3,
} from 'three'
import { BLINDS, LIGHT, ROOM, WINDOW } from '../config/roomConfig.ts'
import { getSunDirection } from './sun.ts'

const wallX = -ROOM.width / 2
const openingHeight = WINDOW.headHeight - WINDOW.sillHeight
const openingCenterY = WINDOW.sillHeight + openingHeight / 2

function Slats() {
  const ref = useRef<InstancedMesh>(null)
  const count = Math.floor(openingHeight / BLINDS.pitch)

  useLayoutEffect(() => {
    const mesh = ref.current
    if (!mesh) return
    const matrix = new Matrix4()
    const position = new Vector3()
    const rotation = new Quaternion()
    const scale = new Vector3(1, 1, 1)
    const axis = new Vector3(0, 0, 1)
    for (let i = 0; i < count; i++) {
      position.set(
        wallX - BLINDS.inset,
        WINDOW.headHeight - BLINDS.pitch * (i + 0.7),
        WINDOW.centerZ,
      )
      // Pequeña irregularidad para que la persiana no parezca perfecta.
      rotation.setFromAxisAngle(axis, BLINDS.tilt + Math.sin(i * 12.9898) * 0.025)
      mesh.setMatrixAt(i, matrix.compose(position, rotation, scale))
    }
    mesh.instanceMatrix.needsUpdate = true
    mesh.computeBoundingSphere()
  }, [count])

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]} castShadow receiveShadow>
      <boxGeometry args={[BLINDS.slatDepth, BLINDS.slatThickness, WINDOW.width - 0.04]} />
      <meshStandardMaterial color={LIGHT.palette.slat} roughness={0.65} />
    </instancedMesh>
  )
}

/** Degradado suave en ambos ejes: bordes difusos y desvanecido con la distancia. */
function createBeamTexture() {
  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  const image = ctx.createImageData(size, size)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const across = Math.sin((Math.PI * x) / (size - 1)) ** 0.6
      const along = (y / (size - 1)) ** 1.6 // 1 junto a la ventana (v = 1 es la fila 0)
      const value = Math.round(255 * across * (1 - along))
      image.data.set([value, value, value, 255], (y * size + x) * 4)
    }
  }
  ctx.putImageData(image, 0, 0)
  return new CanvasTexture(canvas)
}

/**
 * Haz volumétrico falso: láminas aditivas que prolongan los huecos de la persiana
 * en la dirección del sol. Muy barato en móvil.
 */
function LightShafts() {
  const texture = useMemo(() => createBeamTexture(), [])

  const geometryData = useMemo(() => {
    const direction = getSunDirection().negate() // sentido en que viaja la luz
    const sheets = 8
    const positions: number[] = []
    const uvs: number[] = []
    const indices: number[] = []

    for (let i = 0; i < sheets; i++) {
      const y = WINDOW.sillHeight + (openingHeight * (i + 0.5)) / sheets
      const toFloor = y / -direction.y
      const toFarWall = (ROOM.width - 0.05) / direction.x
      const length = Math.min(toFloor, toFarWall)
      const z0 = WINDOW.centerZ - WINDOW.width / 2
      const z1 = WINDOW.centerZ + WINDOW.width / 2
      const base = positions.length / 3
      const dx = direction.x * length
      const dy = direction.y * length
      const dz = direction.z * length
      positions.push(
        wallX, y, z0,
        wallX, y, z1,
        wallX + dx, y + dy, z1 + dz,
        wallX + dx, y + dy, z0 + dz,
      )
      uvs.push(0, 1, 1, 1, 1, 0, 0, 0)
      indices.push(base, base + 1, base + 2, base, base + 2, base + 3)
    }

    return {
      positions: new Float32Array(positions),
      uvs: new Float32Array(uvs),
      indices: new Uint16Array(indices),
    }
  }, [])

  return (
    <mesh frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[geometryData.positions, 3]} />
        <bufferAttribute attach="attributes-uv" args={[geometryData.uvs, 2]} />
        <bufferAttribute attach="index" args={[geometryData.indices, 1]} />
      </bufferGeometry>
      <meshBasicMaterial
        color={LIGHT.palette.beam}
        alphaMap={texture}
        transparent
        opacity={LIGHT.beamOpacity}
        blending={AdditiveBlending}
        depthWrite={false}
        side={DoubleSide}
        fog={false}
      />
    </mesh>
  )
}

export function VenetianWindow() {
  const { frame, width, centerZ, sillHeight, headHeight } = WINDOW
  const jambX = wallX - ROOM.wallThickness / 2
  const frameDepth = ROOM.wallThickness + 0.02

  return (
    <group>
      {/* Cielo de atardecer tras el cristal */}
      <mesh position={[wallX - 0.9, openingCenterY, centerZ]} rotation-y={Math.PI / 2}>
        <planeGeometry args={[width + 2.4, openingHeight + 1.8]} />
        <meshBasicMaterial color={LIGHT.palette.sky} toneMapped={false} />
      </mesh>

      {/* Marco: sin sombra salvo el parteluz, para no recortar el haz */}
      {[sillHeight - frame / 2, headHeight + frame / 2].map((y) => (
        <mesh key={y} position={[jambX, y, centerZ]} receiveShadow>
          <boxGeometry args={[frameDepth, frame, width + frame * 2]} />
          <meshStandardMaterial color={LIGHT.palette.trim} roughness={0.5} />
        </mesh>
      ))}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[jambX, openingCenterY, centerZ + side * (width / 2 + frame / 2)]}>
          <boxGeometry args={[frameDepth, openingHeight, frame]} />
          <meshStandardMaterial color={LIGHT.palette.trim} roughness={0.5} />
        </mesh>
      ))}
      <mesh position={[wallX - ROOM.wallThickness + 0.03, openingCenterY, centerZ]} castShadow>
        <boxGeometry args={[0.04, openingHeight, frame]} />
        <meshStandardMaterial color={LIGHT.palette.trim} roughness={0.5} />
      </mesh>

      {/* Alféizar */}
      <mesh position={[wallX + 0.06, sillHeight - frame - 0.02, centerZ]} castShadow receiveShadow>
        <boxGeometry args={[0.12, 0.04, width + 0.3]} />
        <meshStandardMaterial color={LIGHT.palette.trim} roughness={0.45} />
      </mesh>

      {/* Cajón superior y cintas de la persiana */}
      <mesh position={[wallX - BLINDS.inset, headHeight - 0.025, centerZ]}>
        <boxGeometry args={[0.1, 0.05, width]} />
        <meshStandardMaterial color={LIGHT.palette.trim} roughness={0.5} />
      </mesh>
      {[-0.36, 0.36].map((offset) => (
        <mesh
          key={offset}
          position={[wallX - BLINDS.inset + BLINDS.slatDepth / 2, openingCenterY, centerZ + offset * width]}
        >
          <boxGeometry args={[0.004, openingHeight, 0.028]} />
          <meshStandardMaterial color={LIGHT.palette.trim} roughness={0.9} />
        </mesh>
      ))}

      <Slats />
      <LightShafts />
    </group>
  )
}
