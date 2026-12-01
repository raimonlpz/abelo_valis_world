// Borra el rótulo inventado por Meshy de la textura de la recreativa.
// Uso: node scripts/erase-arcade-text.mjs references/meshy/arcade-source.glb salida.glb preview.jpg
// Borra el texto «PRAME» del color base de la recreativa (rellena los rótulos de negro rojizo).
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import sharp from 'sharp'
const [src, out, preview] = process.argv.slice(2)
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
const doc = await io.read(src)
const tex = doc.getRoot().listMaterials()[0].getBaseColorTexture()
const RECTS = [
  [358, 118, 612, 194], // placa frontal inferior
  [1260, 150, 1338, 408], // lateral
  [1262, 405, 1374, 708], // marquesina (mitad superior)
  [690, 1348, 770, 1602], // trasera
  [1953, 1088, 2048, 1452], // marquesina (mitad inferior)
]
const svg = `<svg width="2048" height="2048" xmlns="http://www.w3.org/2000/svg">${RECTS.map(([x0, y0, x1, y1]) => `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" fill="rgb(22,14,16)"/>`).join('')}</svg>`
const img = await sharp(Buffer.from(tex.getImage())).composite([{ input: Buffer.from(svg) }]).jpeg({ quality: 92 }).toBuffer()
tex.setImage(new Uint8Array(img)).setMimeType('image/jpeg')
await sharp(img).resize(1024).toFile(preview)
await io.write(out, doc)
console.log('ok', out)
