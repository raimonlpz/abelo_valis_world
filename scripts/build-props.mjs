// Descarga previa (glTF 1k de Poly Haven en ph/<id>/) → simplifica, texturas WebP,
// origen en el centro de la base y Meshopt. Ver scripts/optimize-glb.mjs.

import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { dedup, prune, textureCompress, meshopt, mergeDocuments, getBounds, flatten, unpartition } from '@gltf-transform/functions'
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer'
import sharp from 'sharp'

await MeshoptEncoder.ready
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder })

/** Mueve los nodos raíz para que el origen quede en el centro de la base. */
function groundAndCenter(doc) {
  const scene = doc.getRoot().getDefaultScene() ?? doc.getRoot().listScenes()[0]
  const { min, max } = getBounds(scene)
  const offset = [-(min[0] + max[0]) / 2, -min[1], -(min[2] + max[2]) / 2]
  for (const node of scene.listChildren()) {
    const t = node.getTranslation()
    node.setTranslation([t[0] + offset[0], t[1] + offset[1], t[2] + offset[2]])
  }
  const b = getBounds(scene)
  return { size: b.max.map((v, i) => +(v - b.min[i]).toFixed(3)) }
}

async function finish(doc, out) {
  await doc.transform(
    dedup(), flatten(), unpartition(), prune(),
    textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [1024, 1024], quality: 85 }),
    meshopt({ encoder: MeshoptEncoder, level: 'medium' }),
  )
  await io.write(out, doc)
  let tris = 0
  for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) tris += (p.getIndices()?.getCount() ?? p.getAttribute('POSITION').getCount()) / 3
  console.log(out, 'tris', tris)
}

// TV sobre la mesa auxiliar
const table = await io.read('ph/side_table_01/side_table_01_1k.gltf')
const tableInfo = groundAndCenter(table)
const tv = await io.read('ph/Television_01/Television_01_1k.gltf')
const tvInfo = groundAndCenter(tv)
console.log('table', tableInfo.size, 'tv', tvInfo.size)
const map = mergeDocuments(table, tv)
const tableScene = table.getRoot().listScenes()[0]
const tvScene = map.get(tv.getRoot().listScenes()[0])
for (const node of tvScene.listChildren()) {
  const t = node.getTranslation()
  node.setTranslation([t[0], t[1] + tableInfo.size[1], t[2] + 0.02]) // ligeramente adelantada
  tvScene.removeChild(node); tableScene.addChild(node)
}
tvScene.dispose()
table.getRoot().setDefaultScene(tableScene)
console.log('tv-crt size', groundAndCenter(table).size)
await finish(table, 'out/tv-crt.glb')

const desk = await io.read('ph/metal_office_desk/metal_office_desk_1k.gltf')
console.log('desk size', groundAndCenter(desk).size)
await finish(desk, 'out/desk.glb')
