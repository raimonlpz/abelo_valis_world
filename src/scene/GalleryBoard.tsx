import { Edges, useTexture } from '@react-three/drei'
import { useEffect, useMemo, useState } from 'react'
import {
  CanvasTexture,
  MathUtils,
  RepeatWrapping,
  SRGBColorSpace,
  TextureLoader,
  Vector2,
  type Texture,
} from 'three'
import { LIGHT, ROOM } from '../config/roomConfig.ts'
import type { GalleryItem, StationConfig } from '../config/stations.ts'
import { usePortfolioStore } from '../store/usePortfolioStore.ts'

const BOARD = { width: 1.3, height: 0.9, depth: 0.025, frame: 0.035 }
const CORK_TILE = 0.5
/** Polaroid: tarjeta blanca con ventana cuadrada y margen inferior ancho. */
const CARD = { width: 0.2, height: 0.24, image: 0.17, top: 0.015 }
const PIN_COLOR = '#b3261e'

/** Distribución sobre el corcho: x, y (desde el centro) y giro. */
const LAYOUT: [number, number, number][] = [
  [-0.4, 0.12, 0.06],
  [-0.08, 0.17, -0.035],
  [0.26, 0.09, 0.045],
  [-0.24, -0.2, -0.05],
  [0.1, -0.19, 0.025],
]

/** Foto «sin revelar»: lo que se ve mientras no existan los headshots reales. */
function undevelopedTexture(seed: number) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const ctx = canvas.getContext('2d')!
  const gradient = ctx.createLinearGradient(0, 0, 128, 128)
  gradient.addColorStop(0, '#3b3530')
  gradient.addColorStop(1, '#1d1a18')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 128, 128)
  let s = seed * 9301 + 49297
  for (let i = 0; i < 900; i++) {
    s = (s * 9301 + 49297) % 233280
    const v = 40 + (s % 50)
    ctx.fillStyle = `rgba(${v + 20}, ${v + 10}, ${v}, 0.25)`
    ctx.fillRect(s % 128, (s >> 3) % 128, 1, 1)
  }
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}

/** Carga la foto y la recorta en cuadrado (cover). Si no existe, foto sin revelar. */
function usePhoto(photo: GalleryItem | undefined, seed: number) {
  const fallback = useMemo(() => undevelopedTexture(seed), [seed])
  const [texture, setTexture] = useState<Texture>(fallback)

  useEffect(() => {
    if (!photo) return
    let alive = true
    new TextureLoader().load(
      photo.src,
      (loaded) => {
        if (!alive) return loaded.dispose()
        const image = loaded.image as { width: number; height: number }
        const aspect = image.width / image.height
        loaded.colorSpace = SRGBColorSpace
        if (aspect > 1) loaded.repeat.set(1 / aspect, 1)
        else loaded.repeat.set(1, aspect)
        loaded.offset.set((1 - loaded.repeat.x) / 2, (1 - loaded.repeat.y) / 2)
        setTexture(loaded)
      },
      undefined,
      () => {}, // fichero aún no subido: se queda la foto sin revelar
    )
    return () => {
      alive = false
    }
  }, [photo])

  useEffect(() => () => fallback.dispose(), [fallback])
  return texture
}

function Polaroid({ photo, slot, index }: { photo?: GalleryItem; slot: [number, number, number]; index: number }) {
  const texture = usePhoto(photo, index + 1)
  const [x, y, tilt] = slot
  const imageY = CARD.height / 2 - CARD.top - CARD.image / 2

  return (
    <group position={[x, y, BOARD.depth / 2 + 0.003 + index * 0.0008]} rotation-z={tilt}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[CARD.width, CARD.height, 0.002]} />
        <meshStandardMaterial color="#ebe5d8" roughness={0.85} />
      </mesh>
      <mesh position={[0, imageY, 0.0012]}>
        <planeGeometry args={[CARD.image, CARD.image]} />
        <meshStandardMaterial map={texture} roughness={0.35} />
      </mesh>
      {/* Chincheta */}
      <mesh position={[0, CARD.height / 2 - 0.012, 0.006]} rotation-x={Math.PI / 2} castShadow>
        <cylinderGeometry args={[0.009, 0.009, 0.008, 12]} />
        <meshStandardMaterial color={PIN_COLOR} roughness={0.35} />
      </mesh>
    </group>
  )
}

/**
 * Tablero de corcho con polaroids. Las fotos salen de `content.photos`; las que
 * aún no existen en /public se ven como fotos sin revelar.
 */
export function GalleryBoard({ station }: { station: StationConfig }) {
  const cork = useTexture({ map: '/textures/cork_diff.jpg', normal: '/textures/cork_nor.jpg' })
  const highlighted = usePortfolioStore(
    (s) => s.nearbyStation === station.id || s.activeStation === station.id,
  )
  const photos = station.content.type === 'gallery' ? station.content.photos : []

  useEffect(() => {
    for (const texture of [cork.map, cork.normal]) {
      texture.wrapS = texture.wrapT = RepeatWrapping
      texture.repeat.set(BOARD.width / CORK_TILE, BOARD.height / CORK_TILE)
      texture.needsUpdate = true
    }
    cork.map.colorSpace = SRGBColorSpace
  }, [cork])

  const normalScale = useMemo(() => new Vector2(0.6, 0.6), [])
  // Pegado a la pared: el centro de la estación está a cierta distancia de ella.
  const wallGap = MathUtils.clamp(ROOM.width / 2 - Math.abs(station.position[0]), 0, 0.5)
  const outer = { w: BOARD.width + BOARD.frame * 2, h: BOARD.height + BOARD.frame * 2 }

  return (
    <group position-z={-wallGap + BOARD.depth / 2} rotation-z={0.008}>
      <mesh position-z={-0.004} castShadow receiveShadow>
        <boxGeometry args={[outer.w, outer.h, BOARD.depth]} />
        <meshStandardMaterial color={LIGHT.palette.trim} roughness={0.5} />
        <Edges color={highlighted ? station.radarColor : '#3a332c'} />
      </mesh>
      <mesh position-z={BOARD.depth / 2 - 0.003} receiveShadow>
        <planeGeometry args={[BOARD.width, BOARD.height]} />
        <meshStandardMaterial map={cork.map} normalMap={cork.normal} normalScale={normalScale} roughness={0.95} />
      </mesh>

      {LAYOUT.map((slot, i) => (
        <Polaroid key={i} slot={slot} index={i} photo={photos[i % Math.max(photos.length, 1)]} />
      ))}
    </group>
  )
}

useTexture.preload(['/textures/cork_diff.jpg', '/textures/cork_nor.jpg'])
