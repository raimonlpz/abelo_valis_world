import { Vector3 } from 'three'
import { LIGHT } from '../config/roomConfig.ts'

/** Vector unitario desde la sala hacia el sol (oeste, bajo sobre el horizonte). */
export function getSunDirection() {
  const { elevation, azimuth } = LIGHT.sun
  return new Vector3(
    -Math.cos(elevation) * Math.cos(azimuth),
    Math.sin(elevation),
    -Math.cos(elevation) * Math.sin(azimuth),
  )
}
