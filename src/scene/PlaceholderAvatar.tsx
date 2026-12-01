import { PLAYER_FOOT_OFFSET } from '../config/roomConfig.ts'

const COAT = '#2b2a2e'
const TROUSERS = '#17171a'
const SKIN = '#c9a88c'
const ACCENT = '#d4572f'

/**
 * Maniquí provisional (~1,75 m). El frente es +Z: visor, solapa y puntas
 * de los zapatos marcan la orientación. Se sustituirá por abelo.glb.
 */
export function PlaceholderAvatar() {
  return (
    <group position-y={-PLAYER_FOOT_OFFSET}>
      {[-0.11, 0.11].map((x) => (
        <group key={x} position-x={x}>
          <mesh position-y={0.45} castShadow>
            <cylinderGeometry args={[0.085, 0.07, 0.76, 12]} />
            <meshStandardMaterial color={TROUSERS} roughness={0.8} />
          </mesh>
          <mesh position={[0, 0.04, 0.06]} castShadow>
            <boxGeometry args={[0.13, 0.08, 0.27]} />
            <meshStandardMaterial color="#0d0c0c" roughness={0.85} />
          </mesh>
        </group>
      ))}

      {/* Torso */}
      <mesh position-y={1.12} scale={[1, 1, 0.7]} castShadow>
        <capsuleGeometry args={[0.23, 0.32, 6, 16]} />
        <meshStandardMaterial color={COAT} roughness={0.75} />
      </mesh>
      {/* Solapa frontal */}
      <mesh position={[0, 1.17, 0.163]}>
        <boxGeometry args={[0.045, 0.32, 0.012]} />
        <meshStandardMaterial color={ACCENT} roughness={0.6} />
      </mesh>

      {/* Cabeza */}
      <mesh position-y={1.61} castShadow>
        <sphereGeometry args={[0.14, 24, 16]} />
        <meshStandardMaterial color={SKIN} roughness={0.7} />
      </mesh>
      {/* Visor frontal */}
      <mesh position={[0, 1.63, 0.132]}>
        <boxGeometry args={[0.18, 0.035, 0.03]} />
        <meshStandardMaterial color="#0d0c0c" roughness={0.25} />
      </mesh>
    </group>
  )
}
