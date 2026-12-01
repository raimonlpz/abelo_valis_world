import { useGLTF } from '@react-three/drei'
import { DESK_SET } from '../config/roomConfig.ts'
import { Prop } from './Prop.tsx'

const { pc } = DESK_SET

/** PC de los 90 sobre el escritorio de Bio. */
export function Computer() {
  return (
    <group position={[pc.x, DESK_SET.topHeight, pc.z]} rotation-y={pc.rotationY}>
      <Prop src={pc.src} />
    </group>
  )
}

useGLTF.preload(pc.src)
