import BVHEcctrl, { useEcctrlStore, type BVHEcctrlApi } from 'bvhecctrl'
import { useFrame } from '@react-three/fiber'
import { Suspense, useEffect, useRef } from 'react'
import { Vector3, type Group } from 'three'
import { CAMERA, PLAYER } from '../config/roomConfig.ts'
import { usePortfolioStore } from '../store/usePortfolioStore.ts'
import { AbeloAvatar } from './AbeloAvatar.tsx'
import { PlaceholderAvatar } from './PlaceholderAvatar.tsx'
import { ThirdPersonCamera } from './ThirdPersonCamera.tsx'

const FORWARD = new Vector3()

function Character() {
  // Control bloqueado desde que se activa una estación hasta que la cámara vuelve.
  const locked = usePortfolioStore((s) => s.cameraMode !== 'follow')
  const controller = useRef<BVHEcctrlApi>(null)
  const avatar = useRef<Group>(null)

  // De espaldas a la cámara al aparecer (el frente del modelo es +Z).
  useEffect(() => {
    controller.current?.model?.rotation.set(0, CAMERA.initialYaw + Math.PI, 0)
  }, [])

  // Sin esto, al reanudar conservaría la inercia que llevaba al pausar.
  useEffect(() => {
    if (locked) controller.current?.resetLinVel()
  }, [locked])

  useFrame(() => {
    const { group, model } = controller.current ?? {}
    if (!group || !model) return
    FORWARD.set(0, 0, 1).applyQuaternion(model.quaternion)
    const { x, y, z } = group.position
    usePortfolioStore.getState().setPlayerTransform(x, y, z, Math.atan2(FORWARD.x, FORWARD.z))
  })

  // Red de seguridad: si algo saca al personaje de la sala, vuelve al inicio.
  useFrame(() => {
    const group = controller.current?.group
    if (group && group.position.y < -5) {
      group.position.set(...PLAYER.spawn)
      controller.current?.resetLinVel()
    }
  })

  return (
    <>
      <BVHEcctrl
        ref={controller}
        position={PLAYER.spawn}
        colliderCapsuleArgs={PLAYER.capsule}
        floatHeight={PLAYER.floatHeight}
        maxWalkSpeed={PLAYER.walkSpeed}
        maxRunSpeed={PLAYER.runSpeed}
        delay={0.2}
        paused={locked}
        jumpVel={3.5}
      >
        <group ref={avatar}>
          {/* El maniquí sólo se ve mientras carga el modelo. */}
          <Suspense fallback={<PlaceholderAvatar />}>
            <AbeloAvatar />
          </Suspense>
        </group>
      </BVHEcctrl>
      {/* Después del controlador para leer la posición ya actualizada en cada frame. */}
      <ThirdPersonCamera target={controller} avatar={avatar} />
    </>
  )
}

export function Player() {
  // bvhecctrl lee los colisionadores sin suscribirse: el personaje debe montarse
  // cuando la sala ya está registrada, y remontarse si cambia (p. ej. con HMR).
  const colliderKey = useEcctrlStore((s) => s.colliderMeshesArray.map((m) => m.uuid).join())
  return colliderKey ? <Character key={colliderKey} /> : null
}
