import { DataTexture, LinearFilter, MeshBasicMaterial, RedFormat } from 'three'

// A black shadow with one coverage byte per pixel. WebGL2 can allocate
// immutable R8 storage. Its legacy ALPHA texture format cannot use texStorage2D.
export function coverageShadow(bytes, width, height) {
  const map = new DataTexture(bytes, width, height, RedFormat)
  map.magFilter = map.minFilter = LinearFilter
  map.userData.coverage = true
  map.needsUpdate = true
  const material = new MeshBasicMaterial({ map, transparent: true, depthWrite: false, fog: false })
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      'diffuseColor *= vec4(0., 0., 0., texture2D(map, vMapUv).r);',
    )
  }
  return material
}
