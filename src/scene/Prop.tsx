import { useGLTF } from '@react-three/drei'
import { useLayoutEffect, useMemo, type ComponentProps } from 'react'
import type { Mesh } from 'three'

/** Instancia de un .glb con sombras. */
export function Prop({
  src,
  ...props
}: { src: string } & Omit<ComponentProps<'primitive'>, 'object'>) {
  const { scene } = useGLTF(src)
  const model = useMemo(() => scene.clone(true), [scene])

  useLayoutEffect(() => {
    model.traverse((object) => {
      const mesh = object as Mesh
      if (!mesh.isMesh) return
      mesh.castShadow = true
      mesh.receiveShadow = true
    })
  }, [model])

  return <primitive object={model} {...props} />
}
