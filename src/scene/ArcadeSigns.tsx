import { useEffect, useMemo } from 'react'
import { CanvasTexture, SRGBColorSpace } from 'three'
import { ARCADE_SIGNS } from '../config/roomConfig.ts'

const PX_PER_METER = 1600

/** Letras de neón ochentero: núcleo claro, halo rojo anaranjado. */
function signTexture(text: string, width: number, height: number, glow: boolean) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(width * PX_PER_METER)
  canvas.height = Math.round(height * PX_PER_METER)
  const ctx = canvas.getContext('2d')!
  const size = canvas.height * (glow ? 0.62 : 0.5)
  ctx.font = `800 ${size}px "Futura", "Avenir Next", "Helvetica Neue", Arial, sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  // Interletrado amplio, como el rótulo original.
  ;(ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${size * 0.08}px`
  const x = canvas.width / 2
  const y = canvas.height / 2 + size * 0.04
  const maxWidth = canvas.width * 0.88

  ctx.shadowColor = glow ? 'rgba(255, 60, 30, 0.95)' : 'rgba(255, 80, 40, 0.6)'
  ctx.shadowBlur = size * (glow ? 0.35 : 0.2)
  ctx.fillStyle = glow ? '#ff7a4a' : '#e98762'
  ctx.fillText(text, x, y, maxWidth)
  ctx.fillText(text, x, y, maxWidth)
  ctx.shadowBlur = 0
  ctx.fillStyle = glow ? '#ffe2c8' : '#f2b59a'
  ctx.fillText(text, x, y, maxWidth)

  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

/** «VALIS» en la marquesina y «ARCADE» en la placa. Hijo del grupo de la estación. */
export function ArcadeSigns() {
  const textures = useMemo(
    () => ARCADE_SIGNS.map((s) => signTexture(s.text, s.size[0], s.size[1], s.glow)),
    [],
  )
  useEffect(() => () => textures.forEach((t) => t.dispose()), [textures])

  return (
    <>
      {ARCADE_SIGNS.map((sign, i) => (
        <mesh key={sign.text} position={sign.center}>
          <planeGeometry args={sign.size} />
          {/* Sin tone mapping: el neón se ve encendido en la penumbra. */}
          <meshBasicMaterial map={textures[i]} transparent toneMapped={false} depthWrite={false} />
        </mesh>
      ))}
    </>
  )
}
