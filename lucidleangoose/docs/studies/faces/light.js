// The light on a whole person (bin, push and dance pages): the soft, low, warm light of the best picture of the face, so that the face is the same at 4 m and
// at 0.4 m. A high sun puts the eyes in the shadow of brow and fringe and makes a person look old. Record: docs/people-body/skin.md.
import * as T from '../../../../trees/vendor/three.module.min.js'
/** Puts the lights in the scene and sets the tone mapping. Returns the sun, which has the shadow. reach: half of the width that the shadow covers, in m. */
export function personLight(gl, scene, reach = 1.8) {
  gl.toneMapping = T.NeutralToneMapping; gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap
  scene.add(new T.HemisphereLight('#f6f3f0', '#b8957f', 1.9)); const sun = new T.DirectionalLight('#ffe9d2', 3.1), fill = new T.DirectionalLight('#ffe0c8', 1.1)
  sun.position.set(3.4, 3.3, 2.3); fill.position.set(3, 1.5, -1.6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 5; sun.shadow.intensity = .8; Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach + .2, bottom: -reach - .2, near: .5, far: 10 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .008
  scene.add(sun, fill); return sun
}
