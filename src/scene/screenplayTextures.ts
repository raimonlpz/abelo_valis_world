import { CanvasTexture, SRGBColorSpace } from 'three'

/** Proporción de una hoja US Letter, el formato estándar de guion. */
export const LETTER = { width: 0.216, length: 0.279 }
const PX = 600 // píxeles de ancho de cada textura de hoja
const H = Math.round((PX * LETTER.length) / LETTER.width)
const PAPER = '#ece6d6'
const INK = '#26221e'
const MONO = '"Courier New", Courier, monospace'

function paper(ctx: CanvasRenderingContext2D, seed: number) {
  ctx.fillStyle = PAPER
  ctx.fillRect(0, 0, PX, H)
  // Manchas y fibras muy sutiles: papel manoseado.
  let s = seed * 7919
  for (let i = 0; i < 260; i++) {
    s = (s * 16807) % 2147483647
    ctx.fillStyle = `rgba(120, 100, 70, ${0.015 + (s % 100) / 4000})`
    ctx.fillRect(s % PX, (s >> 4) % H, 2 + (s % 9), 1 + (s % 3))
  }
}

function toTexture(canvas: HTMLCanvasElement) {
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

function create() {
  const canvas = document.createElement('canvas')
  canvas.width = PX
  canvas.height = H
  return [canvas, canvas.getContext('2d')!] as const
}

/** Portada de guion: título centrado en Courier y dos encuadernadores a la izquierda. */
export function coverTexture(title: string, subtitle: string, seed: number) {
  const [canvas, ctx] = create()
  paper(ctx, seed)
  ctx.fillStyle = INK
  ctx.textAlign = 'center'
  ctx.font = `bold 30px ${MONO}`
  ctx.fillText(title.toUpperCase(), PX / 2, H * 0.36, PX * 0.78)
  ctx.font = `22px ${MONO}`
  ctx.fillText('Guion', PX / 2, H * 0.42)
  ctx.fillText(subtitle, PX / 2, H * 0.46, PX * 0.78)
  ctx.textAlign = 'left'
  ctx.font = `18px ${MONO}`
  ctx.fillText('Borrador de rodaje', PX * 0.1, H * 0.9)
  ctx.fillText('Copia nº ' + (12 + seed), PX * 0.1, H * 0.93)
  // Agujeros con encuadernador de latón
  for (const y of [0.2, 0.8]) {
    ctx.fillStyle = '#b08a3c'
    ctx.beginPath()
    ctx.arc(PX * 0.05, H * y, 10, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = 'rgba(255, 240, 200, 0.5)'
    ctx.beginPath()
    ctx.arc(PX * 0.05 - 3, H * y - 3, 3, 0, Math.PI * 2)
    ctx.fill()
  }
  return toTexture(canvas)
}

/** Página interior con una escena escrita en formato de guion. */
export function scenePageTexture(lines: string[], page: number, seed: number) {
  const [canvas, ctx] = create()
  paper(ctx, seed)
  ctx.fillStyle = INK
  ctx.font = `17px ${MONO}`
  ctx.textAlign = 'right'
  ctx.fillText(`${page}.`, PX * 0.9, H * 0.05)
  ctx.textAlign = 'left'
  let y = H * 0.1
  for (const line of lines) {
    // Convención: «#» encabezado, «@» personaje, «(» acotación, resto acción o diálogo.
    if (line.startsWith('#')) {
      ctx.font = `bold 17px ${MONO}`
      ctx.fillText(line.slice(1).trim(), PX * 0.15, y)
    } else if (line.startsWith('@')) {
      ctx.font = `17px ${MONO}`
      ctx.fillText(line.slice(1).trim(), PX * 0.42, y)
    } else if (line.startsWith('(')) {
      ctx.font = `italic 17px ${MONO}`
      ctx.fillText(line, PX * 0.34, y)
    } else if (line.startsWith('>')) {
      ctx.font = `17px ${MONO}`
      ctx.fillText(line.slice(1).trim(), PX * 0.27, y)
    } else {
      ctx.font = `17px ${MONO}`
      ctx.fillText(line, PX * 0.15, y)
    }
    y += line === '' ? 14 : 24
  }
  return toTexture(canvas)
}

/** Canto del taco de hojas: rayas finas de papel. */
export function edgeTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 8
  canvas.height = 64
  const ctx = canvas.getContext('2d')!
  for (let y = 0; y < 64; y++) {
    const v = 214 + ((y * 37) % 5) * 6
    ctx.fillStyle = `rgb(${v}, ${v - 6}, ${v - 20})`
    ctx.fillRect(0, y, 8, 1)
  }
  return toTexture(canvas)
}
