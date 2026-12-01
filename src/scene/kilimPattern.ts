/**
 * Dibujo de kilim anatolio/bereber generado sobre una retícula de «nudos».
 * Todo es determinista a partir de una semilla.
 */

const PALETTE = {
  madder: [142, 43, 34], // rojo granza (campo)
  madderDeep: [104, 30, 28],
  indigo: [35, 48, 78],
  saffron: [200, 146, 52],
  ivory: [226, 212, 186],
  walnut: [52, 36, 30], // marrón nogal, casi negro
  teal: [46, 92, 88],
} as const

type RGB = readonly [number, number, number]

function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Color de un nudo (gx, gy) en una retícula de cols × rows. */
function knotColor(gx: number, gy: number, cols: number, rows: number): RGB {
  const bx = Math.min(gx, cols - 1 - gx)
  const by = Math.min(gy, rows - 1 - gy)
  const b = Math.min(bx, by)

  // Orillo y cenefas exteriores.
  if (b < 1) return PALETTE.walnut
  if (b < 2) return PALETTE.ivory
  if (b < 7) {
    // Cenefa de zigzag (montañas) en azafrán sobre índigo.
    const along = bx < by ? gy : gx
    const depth = b - 2 // 0..4
    const phase = Math.abs((along % 8) - 4)
    if (phase === depth) return PALETTE.saffron
    if (depth === 2 && along % 8 === 0) return PALETTE.madder
    return PALETTE.indigo
  }
  if (b < 8) return PALETTE.ivory
  if (b < 9) return PALETTE.walnut

  // Campo.
  const cx = (cols - 1) / 2
  const medallions = [0.27, 0.5, 0.73].map((f) => (rows - 1) * f)
  for (const cy of medallions) {
    const dx = Math.abs(gx - cx)
    const dy = Math.abs(gy - cy)
    const m = Math.round(dx + dy * 0.85)
    if (m <= 1) return PALETTE.madder
    if (m <= 2) return PALETTE.saffron
    if (m <= 4) return PALETTE.ivory
    if (m <= 7) return (gx + gy) % 2 === 0 && m === 6 ? PALETTE.teal : PALETTE.indigo
    if (m === 8) return PALETTE.ivory
    // Ganchos (elibelinde) en las cuatro puntas.
    if (m <= 11 && (dx < 1 || dy < 1)) return PALETTE.indigo
    if (m === 10 && (Math.abs(dx - dy * 0.85) < 1.2)) return PALETTE.walnut
  }

  // Pequeños motivos laterales: rombos escalonados alternos.
  for (const fx of [0.22, 0.78]) {
    const sx = (cols - 1) * fx
    for (let k = 0; k < 7; k++) {
      const sy = 14 + k * ((rows - 28) / 6)
      const m = Math.abs(gx - sx) + Math.abs(gy - sy)
      if (m <= 1) return k % 2 ? PALETTE.ivory : PALETTE.saffron
      if (m === 2) return PALETTE.walnut
    }
  }

  // Cruces entre medallones.
  for (const cy of [(rows - 1) * 0.385, (rows - 1) * 0.615]) {
    const dx = Math.abs(gx - cx)
    const dy = Math.abs(gy - cy)
    if ((dx < 0.6 && dy <= 2) || (dy < 0.6 && dx <= 2)) return PALETTE.ivory
  }

  return PALETTE.madder
}

/**
 * Pinta el kilim en un canvas. `knot` es el tamaño en píxeles de cada nudo.
 */
export function paintKilim(cols: number, rows: number, knot: number, seed: number) {
  const canvas = document.createElement('canvas')
  canvas.width = cols * knot
  canvas.height = rows * knot
  const ctx = canvas.getContext('2d')!
  const image = ctx.createImageData(canvas.width, canvas.height)
  const random = mulberry32(seed)

  // Abrash: bandas horizontales con lotes de tinte ligeramente distintos.
  const abrash: number[] = []
  let tone = 1
  for (let gy = 0; gy < rows; gy++) {
    if (random() < 0.12) tone = 0.9 + random() * 0.16
    abrash.push(tone)
  }
  // Zona gastada por el paso: elipse más pálida.
  const wearX = cols * (0.35 + random() * 0.3)
  const wearY = rows * (0.35 + random() * 0.3)

  for (let gy = 0; gy < rows; gy++) {
    for (let gx = 0; gx < cols; gx++) {
      let [r, g, b] = knotColor(gx, gy, cols, rows)
      if (r === PALETTE.madder[0] && g === PALETTE.madder[1] && random() < 0.08) {
        ;[r, g, b] = PALETTE.madderDeep
      }
      const wear =
        1 - 0.14 * Math.exp(-(((gx - wearX) / (cols * 0.3)) ** 2 + ((gy - wearY) / (rows * 0.3)) ** 2))
      const knotShade = (0.9 + random() * 0.14) * abrash[gy]

      for (let py = 0; py < knot; py++) {
        for (let px = 0; px < knot; px++) {
          // Trama: cada nudo es más oscuro en los bordes, como un hilo.
          const edge = px === 0 || py === 0 ? 0.8 : 1
          const fiber = 0.94 + random() * 0.1
          const k = knotShade * edge * fiber
          // Desvaído: mezcla hacia un beige polvoriento.
          const fade = 1 - wear
          const o = ((gy * knot + py) * canvas.width + gx * knot + px) * 4
          image.data[o] = Math.min(255, (r * k) * (1 - fade) + 196 * fade)
          image.data[o + 1] = Math.min(255, (g * k) * (1 - fade) + 176 * fade)
          image.data[o + 2] = Math.min(255, (b * k) * (1 - fade) + 150 * fade)
          image.data[o + 3] = 255
        }
      }
    }
  }
  ctx.putImageData(image, 0, 0)
  return canvas
}

/** Flecos: hebras de urdimbre color marfil sobre fondo transparente. */
export function paintFringe(width: number, height: number, threads: number, seed: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')!
  const random = mulberry32(seed)
  ctx.lineCap = 'round'
  for (let i = 0; i < threads; i++) {
    const x = ((i + 0.5) / threads) * width
    const length = height * (0.7 + random() * 0.3)
    const sway = (random() - 0.5) * width * 0.012
    const shade = 200 + Math.floor(random() * 30)
    ctx.strokeStyle = `rgb(${shade}, ${shade - 14}, ${shade - 36})`
    ctx.lineWidth = 1.4 + random() * 0.8
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.quadraticCurveTo(x + sway, length * 0.6, x + sway * 1.8, length)
    ctx.stroke()
  }
  return canvas
}
