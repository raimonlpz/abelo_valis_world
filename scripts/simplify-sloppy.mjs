import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { dedup, prune, textureCompress, meshopt, getBounds, flatten, unpartition, weld } from '@gltf-transform/functions'
import { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer'
import sharp from 'sharp'
import fs from 'fs'
await MeshoptEncoder.ready; await MeshoptSimplifier.ready
const [src, out, target] = process.argv.slice(2)
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder })
const doc = await io.read(src)
await doc.transform(dedup(), flatten(), unpartition(), weld())
let total = 0
for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) total += p.getIndices().getCount() / 3
for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) {
  const idx = p.getIndices(), pos = p.getAttribute('POSITION')
  const indices = new Uint32Array(idx.getArray())
  const positions = new Float32Array(pos.getArray())
  const want = Math.max(3, Math.floor((indices.length * +target) / (total * 3)) * 3)
  const [res] = MeshoptSimplifier.simplifySloppy(indices, positions, 3, null, want, +(process.env.ERR ?? 0.2))
  idx.setArray(res.length < 65536 * 3 && pos.getCount() < 65536 ? new Uint16Array(res) : new Uint32Array(res))
}
await doc.transform(prune(), textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [512, 512], quality: 85 }))
const scene = doc.getRoot().listScenes()[0]
const { min, max } = getBounds(scene)
for (const node of scene.listChildren()) { const t = node.getTranslation(); node.setTranslation([t[0] - (min[0] + max[0]) / 2, t[1] - min[1], t[2] - (min[2] + max[2]) / 2]) }
await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'medium' }))
await io.write(out, doc)
let t = 0; for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) t += p.getIndices().getCount() / 3
console.log(out, 'tris', t, 'from', total, Math.round(fs.statSync(out).size / 1024) + 'KB')
