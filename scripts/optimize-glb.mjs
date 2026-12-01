// Optimiza un .glb para la web: texturas WebP redimensionadas, animaciones
// remuestreadas y geometría Meshopt. Uso (desde la raíz):
//   node scripts/optimize-glb.mjs entrada.glb salida.glb <lado textura base> <lado resto>
// Requiere: npm i -D @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer sharp

import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { dedup, prune, resample, textureCompress, meshopt } from '@gltf-transform/functions'
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer'
import sharp from 'sharp'

const [input, output, baseSize, otherSize] = process.argv.slice(2)
await MeshoptEncoder.ready
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder,
})
const doc = await io.read(input)
const root = doc.getRoot()
console.log('animations:', root.listAnimations().map((a) => a.getName()).join(', '))

// Nombres de textura → tamaño objetivo
const material = root.listMaterials()[0]
const base = material.getBaseColorTexture()
await doc.transform(
  dedup(),
  resample(), // elimina fotogramas clave redundantes
  prune(),
  textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [+baseSize, +baseSize], quality: 88,
    pattern: new RegExp(`^${base.getName()}$`) }),
  textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [+otherSize, +otherSize], quality: 90,
    pattern: new RegExp(`^(?!${base.getName()}$).*`) }),
  meshopt({ encoder: MeshoptEncoder, level: 'medium' }),
)
for (const t of root.listTextures()) console.log('texture', t.getName(), t.getMimeType(), t.getSize()?.join('x'), (t.getImage().byteLength / 1024).toFixed(0) + 'KB')
await io.write(output, doc)
