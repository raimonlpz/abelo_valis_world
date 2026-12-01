import { useGLTF } from '@react-three/drei'
import { StaticCollider } from 'bvhecctrl'
import { useLayoutEffect, useMemo } from 'react'
import type { Mesh } from 'three'
import { DECOR, type DecorConfig } from '../config/roomConfig.ts'

const ITEMS = Object.entries(DECOR)

function DecorItem({ item }: { item: DecorConfig }) {
  const { scene } = useGLTF(item.src)
  const model = useMemo(() => scene.clone(true), [scene])

  useLayoutEffect(() => {
    model.traverse((object) => {
      const mesh = object as Mesh
      if (!mesh.isMesh) return
      mesh.castShadow = true
      mesh.receiveShadow = true
    })
  }, [model])

  return (
    <primitive object={model} position={item.position} rotation-y={item.rotationY} scale={item.scale ?? 1} />
  )
}

/** Mobiliario decorativo. Sólo los muebles grandes llevan una caja de colisión simple. */
export function Decor() {
  return (
    <>
      {ITEMS.map(([key, item]) => (
        <DecorItem key={key} item={item} />
      ))}

      {/* En la raíz: StaticCollider hornea las matrices al montarse. */}
      <StaticCollider excludeFloatHit>
        {ITEMS.map(
          ([key, { collider, position, rotationY, scale }]) =>
            collider && (
              <group key={key} position={position} rotation-y={rotationY} scale={scale ?? 1}>
                <mesh visible={false} position={collider.offset}>
                  <boxGeometry args={collider.size} />
                </mesh>
              </group>
            ),
        )}
      </StaticCollider>
    </>
  )
}

for (const [, item] of ITEMS) useGLTF.preload(item.src)
