import { useTexture } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
import { StaticCollider } from 'bvhecctrl'
import { useEffect, useMemo } from 'react'
import {
  FrontSide,
  RepeatWrapping,
  SRGBColorSpace,
  Vector2,
  type Texture,
} from 'three'
import { BASEBOARD, BEAMS, LIGHT, ROOM, WINDOW } from '../config/roomConfig.ts'
import { beamBox, worldBox, type Vec3 } from './geometry.ts'
import { VenetianWindow } from './VenetianWindow.tsx'

/** Metros cubiertos por una repetición de cada textura (dato de Poly Haven). */
const FLOOR_TILE = 2
const WALL_TILE = 3.2
const CEILING_TILE = 2
const BEAM_TILE = 0.5

const TEXTURES = {
  floorMap: '/textures/floor_diff.jpg',
  floorNormal: '/textures/floor_nor.jpg',
  floorRough: '/textures/floor_rough.jpg',
  wallNormal: '/textures/wall_nor.jpg',
  wallRough: '/textures/wall_rough.jpg',
  ceilingMap: '/textures/ceiling_diff.jpg',
  ceilingNormal: '/textures/ceiling_nor.jpg',
  ceilingRough: '/textures/ceiling_rough.jpg',
  beamMap: '/textures/beam_diff.jpg',
  beamNormal: '/textures/beam_nor.jpg',
  beamRough: '/textures/beam_rough.jpg',
}

const { width: W, depth: D, height: H, wallThickness: T } = ROOM

function wallSegments() {
  const outerW = W + T * 2
  const segments: { size: Vec3; center: Vec3 }[] = [
    { size: [outerW, H, T], center: [0, H / 2, -D / 2 - T / 2] }, // norte
    { size: [outerW, H, T], center: [0, H / 2, D / 2 + T / 2] }, // sur
    { size: [T, H, D], center: [W / 2 + T / 2, H / 2, 0] }, // este
  ]

  // Pared oeste partida alrededor del ventanal.
  const x = -W / 2 - T / 2
  const z0 = WINDOW.centerZ - WINDOW.width / 2
  const z1 = WINDOW.centerZ + WINDOW.width / 2
  const openingH = WINDOW.headHeight - WINDOW.sillHeight
  const openingY = WINDOW.sillHeight + openingH / 2
  segments.push(
    { size: [T, WINDOW.sillHeight, D], center: [x, WINDOW.sillHeight / 2, 0] },
    { size: [T, H - WINDOW.headHeight, D], center: [x, (H + WINDOW.headHeight) / 2, 0] },
    { size: [T, openingH, z0 + D / 2], center: [x, openingY, (z0 - D / 2) / 2] },
    { size: [T, openingH, D / 2 - z1], center: [x, openingY, (z1 + D / 2) / 2] },
  )
  return segments
}

const BASEBOARDS: { size: Vec3; center: Vec3 }[] = [
  ...[-1, 1].map((s) => ({
    size: [W, BASEBOARD.height, BASEBOARD.depth] as Vec3,
    center: [0, BASEBOARD.height / 2, s * (D / 2 - BASEBOARD.depth / 2)] as Vec3,
  })),
  ...[-1, 1].map((s) => ({
    size: [BASEBOARD.depth, BASEBOARD.height, D - BASEBOARD.depth * 2] as Vec3,
    center: [s * (W / 2 - BASEBOARD.depth / 2), BASEBOARD.height / 2, 0] as Vec3,
  })),
]

export function RoomShell() {
  const textures = useTexture(TEXTURES)
  const maxAnisotropy = useThree((s) => s.gl.capabilities.getMaxAnisotropy())

  useEffect(() => {
    for (const texture of Object.values(textures) as Texture[]) {
      texture.wrapS = texture.wrapT = RepeatWrapping
      texture.anisotropy = Math.min(8, maxAnisotropy)
      texture.needsUpdate = true
    }
    textures.floorMap.colorSpace = SRGBColorSpace
    textures.ceilingMap.colorSpace = SRGBColorSpace
    textures.beamMap.colorSpace = SRGBColorSpace
  }, [textures, maxAnisotropy])

  const geometry = useMemo(
    () => ({
      floor: worldBox([W + T * 2, T, D + T * 2], [0, -T / 2, 0], FLOOR_TILE),
      ceiling: worldBox([W + T * 2, T, D + T * 2], [0, H + T / 2, 0], CEILING_TILE),
      walls: wallSegments().map((s) => worldBox(s.size, s.center, WALL_TILE)),
      beams: BEAMS.map((beam, i) =>
        beamBox(
          [beam.width, beam.depth, D + 0.02],
          [beam.x, H - beam.depth / 2 - beam.sag, 0],
          beam.yaw,
          BEAM_TILE,
          i + 1,
        ),
      ),
    }),
    [],
  )

  const wallNormalScale = useMemo(() => new Vector2(0.45, 0.45), [])

  return (
    <group>
      {/* Solo superficies físicas simples: es lo que colisiona con personaje y cámara. */}
      <StaticCollider>
        <mesh geometry={geometry.floor} receiveShadow>
          <meshStandardMaterial
            map={textures.floorMap}
            normalMap={textures.floorNormal}
            roughnessMap={textures.floorRough}
            roughness={0.85}
            color="#b49a86"
          />
        </mesh>

        {geometry.walls.map((wall, i) => (
          <mesh key={i} geometry={wall} castShadow receiveShadow>
            <meshStandardMaterial
              color={LIGHT.palette.wall}
              normalMap={textures.wallNormal}
              normalScale={wallNormalScale}
              roughnessMap={textures.wallRough}
              // Sombra desde la cara exterior: el grosor del muro evita fugas en las aristas.
              shadowSide={FrontSide}
            />
          </mesh>
        ))}

        <mesh geometry={geometry.ceiling} castShadow receiveShadow>
          <meshStandardMaterial
            color={LIGHT.palette.ceiling}
            map={textures.ceilingMap}
            normalMap={textures.ceilingNormal}
            roughnessMap={textures.ceilingRough}
            shadowSide={FrontSide}
          />
        </mesh>

        {/* Vigas vistas: en el colisionador para que la cámara no las atraviese. */}
        {geometry.beams.map((beam, i) => (
          <mesh key={i} geometry={beam} receiveShadow>
            <meshStandardMaterial
              color={LIGHT.palette.ceilingBeam}
              map={textures.beamMap}
              normalMap={textures.beamNormal}
              roughnessMap={textures.beamRough}
            />
          </mesh>
        ))}

        {/* Cristal invisible: cierra el hueco para la colisión sin proyectar sombra. */}
        <mesh
          visible={false}
          position={[
            -W / 2 - T / 2,
            (WINDOW.sillHeight + WINDOW.headHeight) / 2,
            WINDOW.centerZ,
          ]}
        >
          <boxGeometry args={[T, WINDOW.headHeight - WINDOW.sillHeight, WINDOW.width]} />
        </mesh>
      </StaticCollider>

      {BASEBOARDS.map((board, i) => (
        <mesh key={i} position={board.center} receiveShadow>
          <boxGeometry args={board.size} />
          <meshStandardMaterial color={LIGHT.palette.trim} roughness={0.4} />
        </mesh>
      ))}

      <VenetianWindow />
    </group>
  )
}

useTexture.preload(Object.values(TEXTURES))
