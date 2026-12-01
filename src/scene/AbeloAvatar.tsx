import { useAnimations, useGLTF } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { characterStatus, useAnimationStore, type CharacterAnimationStatus } from 'bvhecctrl'
import { useEffect, useLayoutEffect, useRef } from 'react'
import { MathUtils, type AnimationAction, type Group, type Mesh } from 'three'
import { AVATAR, PLAYER_FOOT_OFFSET } from '../config/roomConfig.ts'
import { usePortfolioStore } from '../store/usePortfolioStore.ts'

type ClipKey = keyof typeof AVATAR.clips

/** Estado de bvhecctrl → clip. Sin animaciones de salto: en el aire, reposo. */
function clipFor(status: CharacterAnimationStatus, dancing: boolean): ClipKey {
  if (status === 'WALK') return 'walk'
  if (status === 'RUN') return 'run'
  return dancing && status === 'IDLE' ? 'dance' : 'idle'
}

/** Abelo: modelo con rig y animaciones de Meshy. Frente hacia +Z, pies en el origen. */
export function AbeloAvatar() {
  const group = useRef<Group>(null)
  const { scene, animations } = useGLTF(AVATAR.src)
  const { actions } = useAnimations(animations, group)
  const current = useRef<AnimationAction | null>(null)
  const currentKey = useRef<ClipKey>('idle')

  useLayoutEffect(() => {
    scene.traverse((object) => {
      const mesh = object as Mesh
      if (!mesh.isMesh) return
      mesh.castShadow = true
      mesh.receiveShadow = true
      // La caja de la pose de reposo no cubre brazos y piernas en movimiento.
      mesh.frustumCulled = false
    })
  }, [scene])

  useEffect(() => {
    const play = (key: ClipKey) => {
      const next = actions[AVATAR.clips[key]]
      if (!next || next === current.current) return
      next.reset().fadeIn(AVATAR.fade).play()
      current.current?.fadeOut(AVATAR.fade)
      current.current = next
      currentKey.current = key
    }
    const update = () => {
      const status = useAnimationStore.getState().animationStatus
      // Moverse (o saltar) corta el baile.
      if (status !== 'IDLE') usePortfolioStore.getState().stopDance()
      play(clipFor(status, usePortfolioStore.getState().isDancing))
    }
    update()
    const offAnimation = useAnimationStore.subscribe(update)
    const offDance = usePortfolioStore.subscribe((state, previous) => {
      if (state.isDancing !== previous.isDancing) update()
    })
    return () => {
      offAnimation()
      offDance()
    }
  }, [actions])

  // Cadencia de los pasos ligada a la velocidad real del personaje.
  useFrame(() => {
    const action = current.current
    if (!action) return
    const key = currentKey.current
    if (key === 'idle' || key === 'dance') {
      action.timeScale = 1
      return
    }
    const { x, z } = characterStatus.linvel
    const speed = Math.hypot(x, z)
    const clipSpeed = key === 'walk' ? AVATAR.clipSpeed.walk : AVATAR.clipSpeed.run
    action.timeScale = MathUtils.clamp(speed / clipSpeed, 0.5, 1.6)
  })

  return (
    <group ref={group} position-y={-PLAYER_FOOT_OFFSET} dispose={null}>
      <primitive object={scene} />
    </group>
  )
}

useGLTF.preload(AVATAR.src)
