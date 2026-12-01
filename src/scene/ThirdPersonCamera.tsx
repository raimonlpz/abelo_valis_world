import { useFrame, useThree } from '@react-three/fiber'
import { useEcctrlStore, type BVHEcctrlApi } from 'bvhecctrl'
import { useEffect, useMemo, useRef, type RefObject } from 'react'
import {
  MathUtils,
  PerspectiveCamera,
  Quaternion,
  Raycaster,
  Vector3,
  type Object3D,
} from 'three'
import { CAMERA } from '../config/roomConfig.ts'
import { usePortfolioStore } from '../store/usePortfolioStore.ts'
import { SCENE_LAYER_ID } from './layers.ts'
import { useCameraTravel } from './useCameraTravel.ts'

const UP = new Vector3(0, 1, 0)

/** Rayo central y cuatro bordes: aproxima un barrido esférico alrededor de la cámara. */
const PROBES = [
  [0, 0],
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const

interface Props {
  target: RefObject<BVHEcctrlApi | null>
  avatar: RefObject<Object3D | null>
}

export function ThirdPersonCamera({ target, avatar }: Props) {
  // Escuchamos en el contenedor de la escena (incluye el canvas).
  const gl = useThree((s) => s.gl.domElement)
  const canvas = useMemo(() => document.getElementById(SCENE_LAYER_ID) ?? gl, [gl])
  const orbit = useRef<{ yaw: number; pitch: number }>({
    yaw: CAMERA.initialYaw,
    pitch: CAMERA.initialPitch,
  })
  const arm = useRef<number>(CAMERA.distance)
  const focus = useRef<Vector3 | null>(null)

  const tmp = useMemo(() => {
    const raycaster = new Raycaster()
    // Propiedad de three-mesh-bvh: detener en el primer impacto.
    ;(raycaster as Raycaster & { firstHitOnly: boolean }).firstHitOnly = true
    return {
      raycaster,
      forward: new Vector3(),
      right: new Vector3(),
      camUp: new Vector3(),
      pivot: new Vector3(),
      desired: new Vector3(),
      origin: new Vector3(),
      ray: new Vector3(),
      offset: new Vector3(),
      followPosition: new Vector3(),
      followQuaternion: new Quaternion(),
      // lookAt de una cámara usa -Z: se calcula la orientación con una auxiliar.
      aim: new PerspectiveCamera(),
    }
  }, [])
  const travel = useCameraTravel()

  // Arrastrar para mirar. Cada puntero se sigue por separado, así el joystick
  // táctil (otro elemento) y la cámara funcionan a la vez.
  useEffect(() => {
    let pointerId: number | null = null
    let lastX = 0
    let lastY = 0

    const down = (e: PointerEvent) => {
      if (pointerId !== null || usePortfolioStore.getState().cameraMode !== 'follow') return
      pointerId = e.pointerId
      lastX = e.clientX
      lastY = e.clientY
      canvas.setPointerCapture(e.pointerId)
    }
    const move = (e: PointerEvent) => {
      if (e.pointerId !== pointerId) return
      if (usePortfolioStore.getState().cameraMode !== 'follow') return
      const s = e.pointerType === 'mouse' ? CAMERA.sensitivity.mouse : CAMERA.sensitivity.touch
      orbit.current.yaw -= (e.clientX - lastX) * s
      orbit.current.pitch = MathUtils.clamp(
        orbit.current.pitch + (e.clientY - lastY) * s,
        CAMERA.minPitch,
        CAMERA.maxPitch,
      )
      lastX = e.clientX
      lastY = e.clientY
    }
    const up = (e: PointerEvent) => {
      if (e.pointerId === pointerId) pointerId = null
    }

    canvas.addEventListener('pointerdown', down)
    canvas.addEventListener('pointermove', move)
    canvas.addEventListener('pointerup', up)
    canvas.addEventListener('pointercancel', up)
    canvas.addEventListener('lostpointercapture', up)
    return () => {
      canvas.removeEventListener('pointerdown', down)
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerup', up)
      canvas.removeEventListener('pointercancel', up)
      canvas.removeEventListener('lostpointercapture', up)
    }
  }, [canvas])

  /** Distancia libre desde `from` en la dirección `dir`, hasta `length`. */
  const clearDistance = (from: Vector3, dir: Vector3, length: number) => {
    tmp.raycaster.set(from, dir)
    tmp.raycaster.far = length + CAMERA.collisionRadius
    const hit = tmp.raycaster.intersectObjects(
      useEcctrlStore.getState().colliderMeshesArray,
      false,
    )[0]
    return hit ? Math.max(0, hit.distance - CAMERA.collisionRadius) : length
  }

  useFrame(({ camera, size }, delta) => {
    if (!(camera instanceof PerspectiveCamera)) return
    const group = target.current?.group
    if (!group) return
    const dt = Math.min(delta, 0.1)
    const { yaw, pitch } = orbit.current
    const { forward, right, camUp, pivot, desired, origin, ray, offset } = tmp

    forward.set(
      -Math.sin(yaw) * Math.cos(pitch),
      -Math.sin(pitch),
      -Math.cos(yaw) * Math.cos(pitch),
    )
    right.crossVectors(forward, UP).normalize()
    camUp.crossVectors(right, forward)

    // 1. Foco suavizado sobre la cabeza del personaje.
    desired.copy(group.position).addScaledVector(UP, CAMERA.pivotHeight)
    if (!focus.current) focus.current = desired.clone()
    else focus.current.lerp(desired, 1 - Math.exp(-CAMERA.followDamping * dt))

    // 2. Desplazamiento al hombro, recortado si hay una pared al lado.
    // En vertical (móvil) se reduce para que el personaje no se salga del encuadre.
    const aspect = MathUtils.clamp(size.width / size.height, 0.4, 1)
    const shoulder = clearDistance(focus.current, right, CAMERA.shoulderOffset * aspect)
    pivot.copy(focus.current).addScaledVector(right, shoulder)

    // 3. Spring-arm: se acorta al instante y se extiende con suavidad.
    desired.copy(pivot).addScaledVector(forward, -CAMERA.distance)
    let allowed: number = CAMERA.distance
    for (const [x, y] of PROBES) {
      offset
        .set(0, 0, 0)
        .addScaledVector(right, x * CAMERA.collisionRadius)
        .addScaledVector(camUp, y * CAMERA.collisionRadius)
      origin.copy(pivot)
      ray.copy(desired).add(offset).sub(origin)
      const length = ray.length()
      ray.divideScalar(length)
      const free = clearDistance(origin, ray, length)
      allowed = Math.min(allowed, (free / length) * CAMERA.distance)
    }
    arm.current =
      allowed < arm.current
        ? allowed
        : MathUtils.damp(arm.current, allowed, CAMERA.armReturnDamping, dt)

    // Pose «al hombro»: se calcula siempre; el travelling decide cuánto se aplica.
    const { followPosition, followQuaternion, aim } = tmp
    followPosition.copy(pivot).addScaledVector(forward, -arm.current)
    aim.position.copy(followPosition)
    aim.lookAt(origin.copy(followPosition).add(forward))
    followQuaternion.copy(aim.quaternion)

    const stationWeight = travel(camera, size, dt, followPosition, followQuaternion)
    usePortfolioStore.getState().setCameraYaw(yaw)

    if (avatar.current) {
      // En una estación el avatar se oculta para no tapar la pieza.
      avatar.current.visible = stationWeight < 0.35 && arm.current > CAMERA.hideAvatarDistance
    }
  })

  return null
}
