import { useMemo, useRef } from 'react'
import { MathUtils, PerspectiveCamera, Quaternion, Vector3 } from 'three'
import { CAMERA, INTERACTION } from '../config/roomConfig.ts'
import { STATIONS, type StationId } from '../config/stations.ts'
import { usePortfolioStore, type CameraMode } from '../store/usePortfolioStore.ts'

const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)

/**
 * Encuadre en la estación. El panel 2D tapa parte de la pantalla: se desplaza el
 * centro óptico al hueco libre y, si el hueco es estrecho, se abre el ángulo.
 */
function stationFraming(fov: number, width: number, height: number) {
  const split = width >= INTERACTION.splitBreakpoint
  const freeW = split ? width * (1 - INTERACTION.splitPanel) : width
  const freeH = split ? height : height * (1 - INTERACTION.sheetPanel)
  const zoomOut = Math.max(1, (0.75 * height) / Math.min(freeW, freeH))
  const tan = Math.tan(MathUtils.degToRad(fov) / 2) * zoomOut
  return {
    fov: MathUtils.radToDeg(Math.atan(tan) * 2),
    offsetX: split ? (width * INTERACTION.splitPanel) / 2 : 0,
    offsetY: split ? 0 : (height * INTERACTION.sheetPanel) / 2,
  }
}

interface Pose {
  position: Vector3
  quaternion: Quaternion
  fov: number
  offsetX: number
  offsetY: number
  /** 0 = al hombro, 1 = en la estación. */
  weight: number
}

const createPose = (): Pose => ({
  position: new Vector3(),
  quaternion: new Quaternion(),
  fov: CAMERA.fov,
  offsetX: 0,
  offsetY: 0,
  weight: 0,
})

/**
 * Travelling entre la cámara al hombro y `cameraFocus`. Cada cambio de modo parte
 * de la pose actual, así que cerrar a mitad de camino no produce saltos.
 */
export function useCameraTravel() {
  const state = useMemo(
    () => ({ from: createPose(), to: createPose(), now: createPose(), aim: new PerspectiveCamera() }),
    [],
  )
  const mode = useRef<CameraMode>('follow')
  const station = useRef<StationId | null>(null)
  const elapsed = useRef(0)

  return (
    camera: PerspectiveCamera,
    size: { width: number; height: number },
    delta: number,
    followPosition: Vector3,
    followQuaternion: Quaternion,
  ) => {
    const store = usePortfolioStore.getState()
    const { from, to, now, aim } = state

    if (store.cameraMode !== mode.current) {
      // `focused` es la llegada de `entering`: no reinicia el recorrido.
      if (store.cameraMode === 'entering' || store.cameraMode === 'returning') {
        from.position.copy(now.position)
        from.quaternion.copy(now.quaternion)
        Object.assign(from, {
          fov: now.fov,
          offsetX: now.offsetX,
          offsetY: now.offsetY,
          weight: now.weight,
        })
        elapsed.current = 0
      }
      mode.current = store.cameraMode
    }
    if (store.activeStation) station.current = store.activeStation

    const towardsStation = mode.current === 'entering' || mode.current === 'focused'
    if (towardsStation && station.current) {
      const { position, target, fov } = STATIONS[station.current].cameraFocus
      aim.position.set(...position)
      aim.lookAt(...target)
      to.position.copy(aim.position)
      to.quaternion.copy(aim.quaternion)
      Object.assign(to, stationFraming(fov ?? CAMERA.fov, size.width, size.height), { weight: 1 })
    } else {
      to.position.copy(followPosition)
      to.quaternion.copy(followQuaternion)
      Object.assign(to, { fov: CAMERA.fov, offsetX: 0, offsetY: 0, weight: 0 })
    }

    let t = 1
    if (mode.current === 'entering' || mode.current === 'returning') {
      elapsed.current += delta
      t = Math.min(1, elapsed.current / INTERACTION.travelDuration)
    }
    const k = easeInOutCubic(t)

    if (t >= 1) {
      now.position.copy(to.position)
      now.quaternion.copy(to.quaternion)
    } else {
      now.position.lerpVectors(from.position, to.position, k)
      now.quaternion.slerpQuaternions(from.quaternion, to.quaternion, k)
    }
    now.fov = MathUtils.lerp(from.fov, to.fov, k)
    now.offsetX = MathUtils.lerp(from.offsetX, to.offsetX, k)
    now.offsetY = MathUtils.lerp(from.offsetY, to.offsetY, k)
    now.weight = MathUtils.lerp(from.weight, to.weight, k)
    if (t >= 1) Object.assign(now, { fov: to.fov, offsetX: to.offsetX, offsetY: to.offsetY, weight: to.weight })

    camera.position.copy(now.position)
    camera.quaternion.copy(now.quaternion)

    const hasOffset = Math.abs(now.offsetX) > 0.5 || Math.abs(now.offsetY) > 0.5
    if (hasOffset) {
      camera.fov = now.fov
      camera.setViewOffset(size.width, size.height, now.offsetX, now.offsetY, size.width, size.height)
    } else if (camera.view?.enabled || camera.fov !== now.fov) {
      camera.fov = now.fov
      camera.clearViewOffset() // también actualiza la matriz de proyección
    }

    if (t >= 1 && (mode.current === 'entering' || mode.current === 'returning')) {
      store.finishTravel()
    }
    return now.weight
  }
}
