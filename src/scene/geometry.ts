import { BoxGeometry, Matrix4 } from 'three'

export type Vec3 = [number, number, number]

/**
 * Caja ya trasladada a su posición con UVs proyectadas en metros de mundo,
 * de modo que la textura mantiene escala y continuidad entre paños contiguos.
 */
export function worldBox(size: Vec3, center: Vec3, tileSize: number) {
  const geometry = new BoxGeometry(...size)
  geometry.translate(...center)

  const position = geometry.getAttribute('position')
  const normal = geometry.getAttribute('normal')
  const uv = geometry.getAttribute('uv')

  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i)
    const y = position.getY(i)
    const z = position.getZ(i)
    let u = x
    let v = y
    if (Math.abs(normal.getX(i)) > 0.5) u = z
    else if (Math.abs(normal.getY(i)) > 0.5) v = z
    uv.setXY(i, u / tileSize, v / tileSize)
  }

  return geometry
}

/**
 * Viga a lo largo de Z con la veta de la madera siguiendo su longitud en todas
 * las caras. `seed` desplaza las UVs para que dos vigas no repitan dibujo.
 */
export function beamBox(size: Vec3, center: Vec3, yaw: number, tileSize: number, seed: number) {
  const geometry = new BoxGeometry(...size)
  const position = geometry.getAttribute('position')
  const normal = geometry.getAttribute('normal')
  const uv = geometry.getAttribute('uv')
  const uOffset = (seed * 0.618) % 1
  const vOffset = (seed * 0.371) % 1

  for (let i = 0; i < position.count; i++) {
    const across = Math.abs(normal.getX(i)) > 0.5 ? position.getY(i) : position.getX(i)
    uv.setXY(i, across / tileSize + uOffset, position.getZ(i) / tileSize + vOffset)
  }

  geometry.applyMatrix4(new Matrix4().makeRotationY(yaw))
  geometry.translate(...center)
  return geometry
}
