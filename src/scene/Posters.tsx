import { useTexture } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
import { StaticCollider } from 'bvhecctrl'
import { useLayoutEffect } from 'react'
import { DoubleSide, SRGBColorSpace, type Texture } from 'three'
import { BASEBOARD, LIGHT, POSTERS, ROOM, type PosterConfig, type Wall } from '../config/roomConfig.ts'

const FRAME = 0.022
const FRAME_DEPTH = 0.022
const TAPE_COLOR = '#d8ccb0'

/** Punto sobre la cara interior de cada pared y giro para mirar hacia la sala. */
function wallPlacement(wall: Wall, along: number): { position: [number, number, number]; rotationY: number } {
  const hx = ROOM.width / 2
  const hz = ROOM.depth / 2
  switch (wall) {
    case 'north':
      return { position: [along, 0, -hz], rotationY: 0 }
    case 'south':
      return { position: [along, 0, hz], rotationY: Math.PI }
    case 'east':
      return { position: [hx, 0, along], rotationY: -Math.PI / 2 }
    case 'west':
      return { position: [-hx, 0, along], rotationY: Math.PI / 2 }
  }
}

function aspectOf(texture: Texture) {
  const image = texture.image as { width?: number; height?: number } | undefined
  return image?.width && image.height ? image.width / image.height : 0.7
}

/** Papel + marco, centrado en el origen y mirando a +Z. */
function PosterBody({ poster, texture, width }: { poster: PosterConfig; texture: Texture; width: number }) {
  const { height, style } = poster

  if (style === 'pinned') {
    return (
      <group>
        <mesh position-z={0.004} receiveShadow>
          <planeGeometry args={[width, height]} />
          <meshStandardMaterial map={texture} roughness={0.75} side={DoubleSide} />
        </mesh>
        {/* Cinta de carrocero en las esquinas superiores. */}
        {[-1, 1].map((side) => (
          <mesh
            key={side}
            position={[side * (width / 2 - 0.02), height / 2 - 0.012, 0.006]}
            rotation-z={side * -0.6}
          >
            <planeGeometry args={[0.09, 0.028]} />
            <meshStandardMaterial color={TAPE_COLOR} roughness={0.9} transparent opacity={0.82} />
          </mesh>
        ))}
      </group>
    )
  }

  return (
    <group>
      <mesh position-z={FRAME_DEPTH / 2} castShadow receiveShadow>
        <boxGeometry args={[width + FRAME * 2, height + FRAME * 2, FRAME_DEPTH]} />
        <meshStandardMaterial color={poster.frameColor ?? LIGHT.palette.trim} roughness={0.45} />
      </mesh>
      <mesh position-z={FRAME_DEPTH + 0.0005} receiveShadow>
        <planeGeometry args={[width, height]} />
        <meshStandardMaterial map={texture} roughness={0.5} />
      </mesh>
    </group>
  )
}

function Poster({ poster, texture }: { poster: PosterConfig; texture: Texture }) {
  const width = poster.height * aspectOf(texture)
  const { position, rotationY } = wallPlacement(poster.wall, poster.along)
  const tilt = poster.tilt ?? 0

  if (poster.style === 'leaning') {
    const lean = poster.lean ?? 0.12
    const fullHeight = poster.height + FRAME * 2
    // El borde superior toca la pared; el inferior se separa y apoya en el suelo.
    const offset = BASEBOARD.depth + 0.01
    const centerZ = offset + (fullHeight / 2) * Math.sin(lean) + (FRAME_DEPTH / 2) * Math.cos(lean)
    const centerY = (fullHeight / 2) * Math.cos(lean)
    const depth = 2 * centerZ + 0.05 // desde la pared hasta el pie del póster
    return (
      <>
        <group position={position} rotation-y={rotationY}>
          <group position={[0, centerY, centerZ - FRAME_DEPTH / 2]} rotation={[-lean, 0, tilt]}>
            <PosterBody poster={poster} texture={texture} width={width} />
          </group>
        </group>
        {/*
          Caja invisible simple: se choca con el póster sin subirse a él.
          El StaticCollider va en la raíz: hornea las matrices al montarse y un
          padre transformado todavía no tendría su matrixWorld actualizada.
        */}
        <StaticCollider excludeFloatHit>
          <group position={position} rotation-y={rotationY}>
            <mesh visible={false} position={[0, fullHeight / 2, depth / 2]}>
              <boxGeometry args={[width + FRAME * 2, fullHeight, depth]} />
            </mesh>
          </group>
        </StaticCollider>
      </>
    )
  }

  return (
    <group position={position} rotation-y={rotationY}>
      <group position-y={poster.y} rotation-z={tilt}>
        <PosterBody poster={poster} texture={texture} width={width} />
      </group>
    </group>
  )
}

const SOURCES = POSTERS.map((p) => p.src)

/** Pósters decorativos. Sólo los apoyados en el suelo tienen colisión. */
export function Posters() {
  const textures = useTexture(SOURCES)
  const maxAnisotropy = useThree((s) => s.gl.capabilities.getMaxAnisotropy())

  useLayoutEffect(() => {
    for (const texture of textures) {
      texture.colorSpace = SRGBColorSpace
      texture.anisotropy = Math.min(8, maxAnisotropy)
      texture.needsUpdate = true
    }
  }, [textures, maxAnisotropy])

  return (
    <>
      {POSTERS.map((poster, i) => (
        <Poster key={poster.src} poster={poster} texture={textures[i]} />
      ))}
    </>
  )
}

useTexture.preload(SOURCES)
