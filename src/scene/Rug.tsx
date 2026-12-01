import { useTexture } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { StaticCollider } from 'bvhecctrl'
import { CanvasTexture, RepeatWrapping, SRGBColorSpace, Vector2 } from 'three'
import { LIGHT, RUG } from '../config/roomConfig.ts'
import { paintFringe, paintKilim } from './kilimPattern.ts'

const KNOT = 8
/** Metros cubiertos por una repetición de la textura de moqueta (Poly Haven). */
const CARPET_TILE = 0.6

/** Inclinación de los flecos: bajan desde el canto de la alfombra al suelo. */
const FRINGE_DROP = 0.6

/**
 * Kilim sobre el suelo con algo de cuerpo: el personaje se apoya encima
 * (colisionador de caja simple) y el canto lleva un remate de lana oscura.
 */
export function Rug() {
  const maxAnisotropy = useThree((s) => s.gl.capabilities.getMaxAnisotropy())
  const fabric = useTexture({
    normal: '/textures/carpet_nor.jpg',
    rough: '/textures/carpet_rough.jpg',
  })

  const pattern = useMemo(() => {
    // ~2 cm por nudo, como un kilim real.
    const cols = Math.round(RUG.width / 0.02)
    const rows = Math.round(RUG.length / 0.02)
    const texture = new CanvasTexture(paintKilim(cols, rows, KNOT, RUG.seed))
    texture.colorSpace = SRGBColorSpace
    return texture
  }, [])

  const fringe = useMemo(() => {
    const texture = new CanvasTexture(paintFringe(512, 48, 90, RUG.seed + 1))
    texture.colorSpace = SRGBColorSpace
    return texture
  }, [])

  useEffect(() => {
    pattern.anisotropy = fringe.anisotropy = Math.min(8, maxAnisotropy)
    for (const texture of [fabric.normal, fabric.rough]) {
      texture.wrapS = texture.wrapT = RepeatWrapping
      texture.repeat.set(RUG.width / CARPET_TILE, RUG.length / CARPET_TILE)
      texture.needsUpdate = true
    }
    return () => {
      pattern.dispose()
      fringe.dispose()
    }
  }, [pattern, fringe, fabric, maxAnisotropy])

  const normalScale = useMemo(() => new Vector2(0.7, 0.7), [])
  const { width, length, thickness, center, rotationY, fringe: fringeLength } = RUG

  const fringeTilt = Math.atan2(thickness * FRINGE_DROP, fringeLength)

  return (
    <>
      <group position={[center[0], 0, center[1]]} rotation-y={rotationY}>
        {/* Caras del box: +x, -x, +y (dibujo), -y, +z, -z. */}
        <mesh position-y={thickness / 2} castShadow receiveShadow>
          <boxGeometry args={[width, thickness, length]} />
          {[0, 1, 3, 4, 5].map((face) => (
            <meshStandardMaterial
              key={face}
              attach={`material-${face}`}
              color={LIGHT.palette.rugBinding}
              normalMap={fabric.normal}
              roughness={1}
            />
          ))}
          <meshStandardMaterial
            attach="material-2"
            map={pattern}
            normalMap={fabric.normal}
            normalScale={normalScale}
            roughnessMap={fabric.rough}
            roughness={1}
          />
        </mesh>

        {[-1, 1].map((side) => (
          <mesh
            key={side}
            position={[0, (thickness * FRINGE_DROP) / 2 + 0.001, side * (length / 2 + fringeLength / 2 - 0.004)]}
            rotation={[-Math.PI / 2 + side * fringeTilt, 0, side > 0 ? 0 : Math.PI]}
            receiveShadow
          >
            <planeGeometry args={[width * 0.94, fringeLength]} />
            <meshStandardMaterial map={fringe} alphaTest={0.4} transparent roughness={0.95} />
          </mesh>
        ))}
      </group>

      {/* En la raíz: StaticCollider hornea las matrices al montarse. */}
      <StaticCollider>
        <group position={[center[0], 0, center[1]]} rotation-y={rotationY}>
          <mesh visible={false} position-y={thickness / 2}>
            <boxGeometry args={[width, thickness, length]} />
          </mesh>
        </group>
      </StaticCollider>
    </>
  )
}

useTexture.preload(['/textures/carpet_nor.jpg', '/textures/carpet_rough.jpg'])
