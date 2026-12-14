import { Group } from 'three'
import { implicit } from '../engine/implicit.js'
import { Speaker } from '../engine/speaker.js'
import bramble from '../../public/dragon/bramble.json' with { type: 'json' }
export { bramble }
export function donkey(world, doc = bramble) {
  const speaker = (world.speaker = new Speaker())
  speaker.say('[curious] Is that a *carrot*? [ears] [pause:350] [happy] Oh, hello! [nod] I’m Bramble.')
  const root = world.add('donkey', new Group())
  let face
  function setGraph(next) {
    const replacement = implicit(next)
    face?.dispose()
    face = replacement
    root.add(face)
    world.revision++
    face.setChannels(speaker.pose)
  }
  setGraph(doc)
  world.animate((t, dt) => {
    face.setChannels({ ...speaker.update(dt), time: t })
  })
  world.cleanup(() => speaker.dispose())
  world.character = {
    setGraph,
    getGraph: () => structuredClone(face.lucidDocument),
    get anatomy() {
      return face
    },
  }
  world.fieldView = () => ({ environment: 'portrait', programs: root.visible ? [face.program] : [] })
  return {
    camera: [3.05, 4.1, 10.4],
    target: [0, 3.22, 0.4],
    fov: 42,
    portraitZoom: 22,
    near: 0.05,
    far: 120,
    min: 4,
    max: 23,
    free: true,
  }
}
