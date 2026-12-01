import { useEffect, useMemo } from 'react'
import { DoubleSide, MeshStandardMaterial, type Texture } from 'three'
import { DESK_SET } from '../config/roomConfig.ts'
import { STATIONS } from '../config/stations.ts'
import { coverTexture, edgeTexture, LETTER, scenePageTexture } from './screenplayTextures.ts'

const SCENE = [
  '# INT. HABITACIÓN — NOCHE',
  '',
  'La luz de la persiana corta la pared',
  'en franjas. Una tele encendida, sin',
  'sonido. ABELO (30s) no se ha quitado',
  'el abrigo.',
  '',
  '@ ABELO',
  '( sin mirarla )',
  '> No vine a quedarme.',
  '',
  '@ MARTA (O.S.)',
  '> Nadie viene a quedarse.',
  '',
  'Él apaga la tele. La habitación se',
  'queda con la luz de la calle.',
  '',
  '# CORTE A:',
]

const SCENE_2 = [
  '# EXT. AZOTEA — AMANECER',
  '',
  'Ropa tendida. Viento. ABELO fuma',
  'apoyado en la barandilla.',
  '',
  '@ ABELO',
  '> ¿Tú también lo oyes?',
  '',
  '@ CHICO',
  '( encogiéndose de hombros )',
  '> El tren de las seis.',
  '',
  'Silencio largo.',
]

/** Guion encuadernado: taco de hojas con portada y canto rayado. */
function Screenplay({
  cover,
  edges,
  thickness,
  position,
  rotationY,
}: {
  cover: Texture
  edges: Texture
  thickness: number
  position: [number, number, number]
  rotationY: number
}) {
  const materials = useMemo(() => {
    const side = new MeshStandardMaterial({ map: edges, roughness: 0.95 })
    const top = new MeshStandardMaterial({ map: cover, roughness: 0.9 })
    const bottom = new MeshStandardMaterial({ color: '#e4ddcb', roughness: 0.95 })
    // Orden de caras del box: +x, -x, +y, -y, +z, -z
    return [side, side, top, bottom, side, side]
  }, [cover, edges])

  useEffect(() => () => materials.forEach((m) => m.dispose()), [materials])

  return (
    <mesh
      position={[position[0], position[1] + thickness / 2, position[2]]}
      rotation-y={rotationY}
      material={materials}
      castShadow
      receiveShadow
    >
      <boxGeometry args={[LETTER.width, thickness, LETTER.length]} />
    </mesh>
  )
}

/** Hoja suelta apoyada en la mesa. */
function LoosePage({ texture, position, rotationY }: { texture: Texture; position: [number, number, number]; rotationY: number }) {
  return (
    <mesh position={position} rotation={[-Math.PI / 2, 0, rotationY]} receiveShadow>
      <planeGeometry args={[LETTER.width, LETTER.length]} />
      <meshStandardMaterial map={texture} roughness={0.9} side={DoubleSide} />
    </mesh>
  )
}

/**
 * Guiones y papeles sobre el escritorio de Bio, en coordenadas locales de la
 * estación (frente del escritorio = +Z). Los títulos salen de la filmografía.
 */
export function DeskSet() {
  const textures = useMemo(() => {
    const bio = STATIONS.bio.content
    const films = bio.type === 'bio' ? bio.filmography : []
    return {
      edges: edgeTexture(),
      covers: DESK_SET.scripts.map((_, i) => {
        const film = films[i % Math.max(films.length, 1)]
        return coverTexture(film?.title ?? 'Sin título', film ? `${film.format} · ${film.year}` : '', i)
      }),
      pages: [scenePageTexture(SCENE, 37, 7), scenePageTexture(SCENE_2, 52, 9)],
    }
  }, [])

  useEffect(
    () => () => {
      textures.edges.dispose()
      textures.covers.forEach((t) => t.dispose())
      textures.pages.forEach((t) => t.dispose())
    },
    [textures],
  )

  const top = DESK_SET.topHeight

  return (
    <group>
      {DESK_SET.scripts.map((script, i) => (
        <Screenplay
          key={i}
          cover={textures.covers[i]}
          edges={textures.edges}
          thickness={script.thickness}
          position={[script.x, top + script.lift, script.z]}
          rotationY={script.rotationY}
        />
      ))}
      {DESK_SET.pages.map((page, i) => (
        <LoosePage
          key={i}
          texture={textures.pages[i % textures.pages.length]}
          position={[page.x, top + 0.0015 + i * 0.0006, page.z]}
          rotationY={page.rotationY}
        />
      ))}
    </group>
  )
}
