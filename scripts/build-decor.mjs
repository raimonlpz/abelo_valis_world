// Descarga previa (glTF 1k de Poly Haven en ph/<id>/) → simplifica, texturas WebP,
// origen en el centro de la base y Meshopt. Ver scripts/optimize-glb.mjs.

import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { dedup, prune, textureCompress, meshopt, getBounds, flatten, unpartition, weld, simplify } from '@gltf-transform/functions'
import { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer'
import sharp from 'sharp'
import fs from 'fs'

await MeshoptEncoder.ready; await MeshoptSimplifier.ready
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder })
const tris = (doc) => { let t = 0; for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) t += (p.getIndices()?.getCount() ?? p.getAttribute('POSITION').getCount()) / 3; return t }

// [id, nombre de salida, triángulos objetivo (0 = no simplificar), lado de textura]
const JOBS = (process.env.ONLY ? [[process.env.ONLY, process.env.NAME, +process.env.TARGET, +process.env.TEX]] : [
  ['mid_century_lounge_chair', 'lounge-chair', 0, 1024],
  ['GreenChair_01', 'desk-chair', 0, 1024],
  ['potted_plant_02', 'plant', 8000, 1024],
  ['wooden_bookshelf_worn', 'bookshelf', 5000, 1024],
  ['boombox', 'boombox', 4000, 512],
  ['ceramic_vase_01', 'vase', 1500, 512],
])
const report = {}
for (const [id, name, target, tex] of JOBS) {
  const file = fs.readdirSync(`ph/${id}`).find((f) => f.endsWith('.gltf'))
  const doc = await io.read(`ph/${id}/${file}`)
  const before = tris(doc)
  const steps = [dedup(), flatten(), unpartition()]
  if (target && before > target) steps.push(weld(), simplify({ simplifier: MeshoptSimplifier, ratio: target / before, error: 0.01, lockBorder: false }))
  steps.push(prune(), textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [tex, tex], quality: 85 }))
  await doc.transform(...steps)
  // Origen en el centro de la base
  const scene = doc.getRoot().listScenes()[0]
  const { min, max } = getBounds(scene)
  for (const node of scene.listChildren()) { const t = node.getTranslation(); node.setTranslation([t[0] - (min[0] + max[0]) / 2, t[1] - min[1], t[2] - (min[2] + max[2]) / 2]) }
  const b = getBounds(scene)
  await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'medium' }))
  await io.write(`out/${name}.glb`, doc)
  report[name] = { tris: Math.round(tris(doc)), before: Math.round(before), size: b.max.map((v, i) => +(v - b.min[i]).toFixed(3)), kb: Math.round(fs.statSync(`out/${name}.glb`).size / 1024) }
}
console.table(report)
