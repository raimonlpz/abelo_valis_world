// Normaliza un .glb de Meshy: escala a tamaño real, origen en el centro de la
// base, texturas WebP y Meshopt.
// Uso: node build-meshy.mjs in.glb out.glb <eje: x|y|z> <medida en m> <lado textura>
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { dedup, prune, textureCompress, meshopt, getBounds, flatten, unpartition } from '@gltf-transform/functions'
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer'
import sharp from 'sharp'
import fs from 'fs'
await MeshoptEncoder.ready
const [src, out, axis, meters, tex] = process.argv.slice(2)
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder })
const doc = await io.read(src)
await doc.transform(dedup(), flatten(), unpartition(), prune())
const root = doc.getRoot(), scene = root.listScenes()[0]
// Envolver en un nodo raíz para escalar y centrar.
const wrapper = doc.createNode('root')
for (const child of scene.listChildren()) { scene.removeChild(child); wrapper.addChild(child) }
scene.addChild(wrapper)
let b = getBounds(scene)
const i = { x: 0, y: 1, z: 2 }[axis]
const s = +meters / (b.max[i] - b.min[i])
wrapper.setScale([s, s, s])
b = getBounds(scene)
wrapper.setTranslation([-(b.min[0] + b.max[0]) / 2, -b.min[1], -(b.min[2] + b.max[2]) / 2])
b = getBounds(scene)
await doc.transform(textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [+tex, +tex], quality: 85 }), meshopt({ encoder: MeshoptEncoder, level: 'medium' }))
await io.write(out, doc)
let tris = 0; for (const m of root.listMeshes()) for (const p of m.listPrimitives()) tris += (p.getIndices()?.getCount() ?? p.getAttribute('POSITION').getCount()) / 3
console.log(out, 'tris', tris, 'size', b.max.map((v, k) => +(v - b.min[k]).toFixed(3)), Math.round(fs.statSync(out).size / 1024) + 'KB', 'textures', root.listTextures().map(t => t.getName() || t.getURI()).join(','))
