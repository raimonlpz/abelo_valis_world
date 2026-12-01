import { Edges, useGLTF } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { StaticCollider } from 'bvhecctrl'
import { Suspense, useEffect, useMemo, useRef } from 'react'
import {
  CanvasTexture,
  Color,
  MathUtils,
  SRGBColorSpace,
  Vector3,
  type PointLight,
} from 'three'
import { INTERACTION, STATION_MODELS, type StationModelConfig } from '../config/roomConfig.ts'
import { ArcadeSigns } from './ArcadeSigns.tsx'
import { Computer } from './Computer.tsx'
import { Prop } from './Prop.tsx'
import { DeskSet } from './DeskSet.tsx'
import { GalleryBoard } from './GalleryBoard.tsx'
import { STATION_LIST, STATIONS, type StationConfig, type StationId, type Vec3 } from '../config/stations.ts'
import { usePortfolioStore } from '../store/usePortfolioStore.ts'

/** Volumen para estaciones sin colisionador (piezas de pared). */
const WALL_PIECE: { size: Vec3; offset: Vec3 } = { size: [1.5, 1.05, 0.04], offset: [0, 0, 0] }

const PLATE_RATIO = 2.4

function drawPlate(canvas: HTMLCanvasElement, station: StationConfig) {
  const ctx = canvas.getContext('2d')!
  const { width: w, height: h } = canvas
  ctx.fillStyle = '#0e0d10'
  ctx.fillRect(0, 0, w, h)
  ctx.strokeStyle = 'rgba(233, 226, 213, 0.45)'
  ctx.lineWidth = 2
  ctx.strokeRect(12, 12, w - 24, h - 24)
  ctx.fillStyle = station.radarColor
  ctx.font = '500 34px "IBM Plex Mono", monospace'
  ctx.fillText(station.index, 44, 76)
  ctx.fillStyle = '#e9e2d5'
  ctx.font = '400 96px "Instrument Serif", serif'
  ctx.fillText(station.label, 44, h - 60, w - 88)
}

/** Placa frontal (+Z local) a la altura a la que apunta la cámara de inspección. */
function StationPlate({ station }: { station: StationConfig }) {
  const canvas = useMemo(() => {
    const element = document.createElement('canvas')
    element.width = 768
    element.height = Math.round(768 / PLATE_RATIO)
    return element
  }, [])
  const texture = useMemo(() => {
    const map = new CanvasTexture(canvas)
    map.colorSpace = SRGBColorSpace
    map.anisotropy = 4
    return map
  }, [canvas])

  useEffect(() => {
    let alive = true
    const redraw = () => {
      if (!alive) return
      drawPlate(canvas, station)
      texture.needsUpdate = true
    }
    redraw()
    // La primera pasada puede usar la fuente de reserva.
    void document.fonts.ready.then(redraw)
    return () => {
      alive = false
      texture.dispose()
    }
  }, [canvas, texture, station])

  const { size, offset } = station.collider ?? WALL_PIECE
  // Que quepa holgada en el encuadre de inspección (que puede estar muy cerca).
  const { position: camPos, target, fov = 45 } = station.cameraFocus
  const distance = Math.hypot(camPos[0] - target[0], camPos[2] - target[2]) - size[2] / 2
  const visibleHeight = 2 * distance * Math.tan(MathUtils.degToRad(fov) / 2)
  const width = Math.min(size[0] * 0.7, visibleHeight * 0.55)
  const height = width / PLATE_RATIO
  const targetY = station.cameraFocus.target[1] - station.position[1]
  const bottom = offset[1] - size[1] / 2
  const y = MathUtils.clamp(targetY, bottom + height / 2 + 0.03, bottom + size[1] - height / 2 - 0.03)

  return (
    <mesh position={[offset[0], y, offset[2] + size[2] / 2 + 0.003]}>
      <planeGeometry args={[width, height]} />
      <meshStandardMaterial map={texture} roughness={0.8} />
    </mesh>
  )
}

/** Modelo real de la estación. Posición, giro y escala los pone el grupo padre. */
function StationModel({ station }: { station: StationConfig }) {
  const config: StationModelConfig = STATION_MODELS[station.id] ?? {}
  return (
    <>
      <Prop src={config.src ?? station.modelPath} rotation-y={config.rotationY ?? 0} />
      {config.extras?.map((extra) => (
        <Prop
          key={extra.src}
          src={extra.src}
          position={extra.position}
          rotation-y={extra.rotationY ?? 0}
          scale={extra.scale ?? 1}
        />
      ))}
      {station.id === 'arcade' && <ArcadeSigns />}
      {station.id === 'bio' && (
        <>
          <DeskSet />
          <Computer />
        </>
      )}
    </>
  )
}

function StationVisual({ station }: { station: StationConfig }) {
  if (station.content.type === 'gallery') {
    return (
      <Suspense fallback={<StationPlaceholder station={station} />}>
        <GalleryBoard station={station} />
      </Suspense>
    )
  }
  if (STATION_MODELS[station.id]) {
    return (
      <Suspense fallback={<StationPlaceholder station={station} />}>
        <StationModel station={station} />
      </Suspense>
    )
  }
  return <StationPlaceholder station={station} />
}

/**
 * Volumen provisional con la escala de la pieza final, para estaciones cuyo .glb
 * aún no existe. Al añadir el modelo, basta con registrarlo en STATION_MODELS.
 */
function StationPlaceholder({ station }: { station: StationConfig }) {
  const highlighted = usePortfolioStore(
    (s) => s.nearbyStation === station.id || s.activeStation === station.id,
  )
  const { size, offset } = station.collider ?? WALL_PIECE

  return (
    <>
      <mesh position={offset} castShadow={Boolean(station.collider)} receiveShadow>
        <boxGeometry args={size} />
        <meshStandardMaterial color="#232127" roughness={0.6} />
        <Edges
          color={highlighted ? station.radarColor : '#6b655c'}
          lineWidth={highlighted ? 1.6 : 1}
        />
      </mesh>
      <StationPlate station={station} />
    </>
  )
}

const LIGHT_ON = 1.3
const LIGHT_FADE = 6
const UP = new Vector3(0, 1, 0)

/**
 * Una sola luz que viaja entre estaciones (evita recompilar shaders y cinco luces).
 * Nunca salta mientras está encendida: se apaga, se mueve y vuelve a encenderse.
 */
function ProximityLight() {
  const ref = useRef<PointLight>(null)
  /** Estación en la que está colocada la luz ahora mismo. */
  const placed = useRef<StationId | null>(null)
  const tmp = useRef({ color: new Color(), position: new Vector3() })

  useFrame((_, delta) => {
    const light = ref.current
    if (!light) return
    const { activeStation, nearbyStation } = usePortfolioStore.getState()
    const id = activeStation ?? nearbyStation

    // Apagada (o casi): libre para recolocarse en la nueva estación.
    if (id && id !== placed.current && light.intensity < 0.02) {
      const station = STATIONS[id]
      const height = station.collider ? station.collider.size[1] + 0.65 : 0.8
      // Ligeramente por delante de la pieza (+Z local) para rozar su cara frontal.
      tmp.current.position
        .set(0, 0, 0.8)
        .applyAxisAngle(UP, station.rotation[1])
        .add(new Vector3(...station.position))
      tmp.current.position.y += height
      light.position.copy(tmp.current.position)
      light.color.copy(tmp.current.color.set(station.radarColor))
      light.intensity = 0
      placed.current = id
    }
    const target = id && id === placed.current ? LIGHT_ON : 0
    light.intensity = MathUtils.damp(light.intensity, target, LIGHT_FADE, delta)
    if (light.intensity < 0.001) light.intensity = 0
  })

  return <pointLight ref={ref} intensity={0} distance={3.5} />
}

function useProximity() {
  useFrame(() => {
    const { playerPosition, nearbyStation, setNearbyStation } = usePortfolioStore.getState()
    let closest: StationId | null = null
    let best = Infinity
    let currentScore = Infinity
    for (const station of STATION_LIST) {
      // Distancia horizontal: las piezas de pared están elevadas.
      const distance = Math.hypot(
        playerPosition[0] - station.position[0],
        playerPosition[2] - station.position[2],
      )
      const margin = station.id === nearbyStation ? INTERACTION.triggerHysteresis : 0
      // Con radios solapados gana la estación relativamente más cercana.
      const score = distance / (station.triggerRadius + margin)
      if (station.id === nearbyStation) currentScore = score
      if (score <= 1 && score < best) {
        best = score
        closest = station.id
      }
    }
    // Histéresis entre estaciones: la actual sigue mientras esté en rango y
    // la otra no sea claramente mejor.
    if (currentScore <= 1 && closest !== nearbyStation && best > currentScore - INTERACTION.switchMargin) {
      closest = nearbyStation
    }
    setNearbyStation(closest)
  })
}

export function Stations() {
  useProximity()

  return (
    <>
      {STATION_LIST.map((station) => (
        <group
          key={station.id}
          name={station.id}
          position={station.position}
          rotation={station.rotation}
          scale={station.scale}
        >
          <StationVisual station={station} />
        </group>
      ))}

      {/* Cajas invisibles. excludeFloatHit: se choca con ellas pero no se sube encima. */}
      <StaticCollider excludeFloatHit>
        {STATION_LIST.map(
          ({ id, collider, position, rotation, scale }) =>
            collider && (
              <group key={id} position={position} rotation={rotation} scale={scale}>
                <mesh visible={false} position={collider.offset}>
                  <boxGeometry args={collider.size} />
                </mesh>
              </group>
            ),
        )}
      </StaticCollider>

      <ProximityLight />
    </>
  )
}

for (const station of STATION_LIST) {
  const config = STATION_MODELS[station.id]
  if (!config) continue
  useGLTF.preload(config.src ?? station.modelPath)
  config.extras?.forEach((extra) => useGLTF.preload(extra.src))
}
