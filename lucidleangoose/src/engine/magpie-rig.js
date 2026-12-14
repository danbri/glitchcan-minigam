// VRM imports keep a sampled bind cloud, skin weights, skeleton and sparse
// expression set. The original VRM file never needs to leave the device.
import { RiggedAvatar, loadRiggedSplats } from './magpie/rigged-splats.js'
import { loadGlbSplats } from './magpie/gltf-splats.js'
import { CLIP_NAMES, Rig, PoseComposer } from './magpie/skeleton-anim.js'
import { splatAsset } from './splat-library.js'

export { CLIP_NAMES }
export async function importMagpieModel(name, bytes, count = 12000) {
  if (!Number.isInteger(count) || count < 1 || count > 80000)
    throw new RangeError('Choose 1–80,000 samples')
  if (!/\.vrm$/i.test(name)) {
    const sample = await loadGlbSplats(bytes, { count })
    return splatAsset(name, sample.data)
  }
  const avatar = await loadRiggedSplats(bytes, { count })
  const fields = [
    'count',
    'rest',
    'nrm',
    'col',
    'jidx',
    'jw',
    'morphs',
    'nodes',
    'skins',
    'human',
    'scale',
    'centre',
    'yaw',
    'size',
    'heightM',
    'sourceTris',
  ]
  const bind = Object.fromEntries(fields.map((k) => [k, avatar[k]]))
  const serial = JSON.stringify(bind, (_, v) => (ArrayBuffer.isView(v) ? Array.from(v) : v))
  return { ...splatAsset(name, avatar.toFloat32()), rig: 'vrm', bind: JSON.parse(serial) }
}

export function rigPerformer(asset, clip = 'wave') {
  const d = asset.bind
  if (
    !d ||
    d.count !== asset.data.length / 14 ||
    !Array.isArray(d.nodes?.order) ||
    d.nodes.N !== d.nodes.order.length ||
    d.nodes.N > 10000 ||
    !Array.isArray(d.skins) ||
    d.jw?.length !== 4 * d.count ||
    d.rest?.length !== 3 * d.count
  )
    throw new Error('Invalid VRM bind cloud')
  const avatar = new RiggedAvatar(d)
  const composer = new PoseComposer(new Rig(avatar))
  return (out, dt, rx, talk) => {
    if (CLIP_NAMES.includes(clip) && clip !== 'walk' && !composer.gesture) composer.play(clip)
    composer.tick(dt)
    const p = composer.compose(rx, {
      dt,
      speed: clip === 'walk' ? 0.8 : 0,
      talking: talk > 0,
      armW: { left: rx?.arms?.l.vis, right: rx?.arms?.r.vis },
    })
    if (!rx && talk > 0) p.morph.a = talk
    avatar.pose({ bones: p.bones, morph: p.morph, hipsOffset: p.hips }, out)
  }
}
