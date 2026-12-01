import { create } from 'zustand'
import { PLAYER, type QualityProfile } from '../config/roomConfig.ts'
import type { StationId, Vec3 } from '../config/stations.ts'

const isTouchDevice = window.matchMedia('(pointer: coarse)').matches

/**
 * follow    → cámara al hombro, control activo
 * entering  → travelling hacia la estación
 * focused   → cámara en la estación, overlay abierto
 * returning → travelling de vuelta al hombro
 */
export type CameraMode = 'follow' | 'entering' | 'focused' | 'returning'

interface PortfolioState {
  isTouch: boolean
  quality: QualityProfile
  isMuted: boolean
  /** Abelo bailando (tecla B / botón táctil). Se corta al moverse. */
  isDancing: boolean

  nearbyStation: StationId | null
  activeStation: StationId | null
  cameraMode: CameraMode

  // Cambian cada frame: leerlos con getState() o subscribe(), nunca como
  // selector de React, para no provocar renders.
  playerPosition: Vec3
  playerRotationY: number
  cameraYaw: number

  setNearbyStation: (id: StationId | null) => void
  openStation: (id: StationId) => void
  closeStation: () => void
  finishTravel: () => void
  setPlayerTransform: (x: number, y: number, z: number, rotationY: number) => void
  setCameraYaw: (yaw: number) => void
  toggleMute: () => void
  toggleDance: () => void
  stopDance: () => void
}

const EPSILON = 1e-3

export const usePortfolioStore = create<PortfolioState>((set, get) => ({
  isTouch: isTouchDevice,
  quality: isTouchDevice ? 'mobile' : 'desktop',
  isMuted: false,
  isDancing: false,

  nearbyStation: null,
  activeStation: null,
  cameraMode: 'follow',

  playerPosition: [...PLAYER.spawn],
  playerRotationY: Math.PI,
  cameraYaw: 0,

  setNearbyStation: (id) => {
    if (get().nearbyStation !== id) set({ nearbyStation: id })
  },
  openStation: (id) => {
    if (get().activeStation === null) set({ activeStation: id, cameraMode: 'entering', isDancing: false })
  },
  closeStation: () => {
    if (get().activeStation !== null) set({ activeStation: null, cameraMode: 'returning' })
  },
  finishTravel: () => {
    const { cameraMode } = get()
    if (cameraMode === 'entering') set({ cameraMode: 'focused' })
    else if (cameraMode === 'returning') set({ cameraMode: 'follow' })
  },
  setPlayerTransform: (x, y, z, rotationY) => {
    const { playerPosition: p, playerRotationY } = get()
    if (
      Math.abs(p[0] - x) < EPSILON &&
      Math.abs(p[1] - y) < EPSILON &&
      Math.abs(p[2] - z) < EPSILON &&
      Math.abs(playerRotationY - rotationY) < EPSILON
    )
      return
    set({ playerPosition: [x, y, z], playerRotationY: rotationY })
  },
  setCameraYaw: (cameraYaw) => {
    if (Math.abs(get().cameraYaw - cameraYaw) >= EPSILON) set({ cameraYaw })
  },
  toggleMute: () => set((s) => ({ isMuted: !s.isMuted })),
  toggleDance: () => {
    const { isDancing, cameraMode } = get()
    if (isDancing) set({ isDancing: false })
    else if (cameraMode === 'follow') set({ isDancing: true })
  },
  stopDance: () => {
    if (get().isDancing) set({ isDancing: false })
  },
}))
