import * as T from 'three'

// Reuse both colour and depth when the viewpoint is stationary. Only layers
// explicitly designated static by a world participate. Never reuse an old
// view during orbit, after toggling a layer, or across a viewport change.
export class ViewCache {
  constructor() {
    this.target = new T.WebGLRenderTarget(1, 1, {
      depthTexture: new T.DepthTexture(1, 1),
      colorSpace: T.SRGBColorSpace,
    })
    this.dynamic = new T.WebGLRenderTarget(1, 1, { colorSpace: T.SRGBColorSpace })
    this.view = new T.Matrix4()
    this.copy = new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({
        depthFunc: T.AlwaysDepth,
        uniforms: { depth: { value: this.target.depthTexture } },
        vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
        fragmentShader: `
        varying vec2 v;
        uniform sampler2D depth;
        void main(){
          gl_FragColor=vec4(0.);
          gl_FragDepth=texture2D(depth,v).x;
          #include <colorspace_fragment>
        }`,
      }),
    )
    // Scale only the changing layers. Composite premultiplied colour
    // over the full-size background after the depth-tested dynamic pass.
    this.compose = new T.Mesh(
      this.copy.geometry,
      new T.ShaderMaterial({
        uniforms: { still: { value: this.target.texture }, live: { value: this.dynamic.texture } },
        depthTest: false,
        depthWrite: false,
        vertexShader: this.copy.material.vertexShader,
        fragmentShader: `
        varying vec2 v;
        uniform sampler2D still,live;
        void main(){
          vec4 color=texture2D(live,v);
          gl_FragColor=vec4(color.rgb+texture2D(still,v).rgb*(1.-color.a),1.);
          #include <colorspace_fragment>
        }`,
      }),
    )
    this.compose.frustumCulled = this.copy.frustumCulled = false
  }
  render(renderer, world, camera, scale = 1) {
    const { width, height } = renderer.domElement
    const { scene, staticLayers, revision } = world
    camera.updateMatrixWorld()
    const view = new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    const changed =
      view.elements.some((x, i) => Math.abs(x - this.view.elements[i]) > 1e-7) ||
      this.world !== world ||
      this.revision !== revision ||
      this.target.width !== width ||
      this.target.height !== height
    const water = world.objects.get('water')
    if (water?.refresh) water.refresh(changed)
    if (!staticLayers?.length) {
      renderer.render(scene, camera)
      return
    }
    const fixed = [],
      moving = []
    for (const [name, objects] of world.layers) {
      const list = staticLayers.includes(name) ? fixed : moving
      for (const o of objects) if (o.visible) list.push(o)
    }
    if (changed) {
      this.view.copy(view)
      this.revision = revision
      this.world = world
      moving.forEach((o) => (o.visible = false))
      this.target.setSize(width, height)
      renderer.setRenderTarget(this.target)
      renderer.render(scene, camera)
      renderer.setRenderTarget(null)
      moving.forEach((o) => (o.visible = true))
    }
    this.dynamic.setSize(Math.ceil(width * scale), Math.ceil(height * scale))
    renderer.setRenderTarget(this.dynamic)
    renderer.render(this.copy, camera)
    const background = scene.background
    const toggle = (enabled) => {
      scene.background = enabled ? background : null
      fixed.forEach((o) => (o.visible = enabled))
    }
    if (water) {
      water.toggleBackground = toggle
      water.toggleForeground = (on) => {
        for (const o of moving) if (o !== water) o.visible = on
      }
    }
    toggle(false)
    renderer.autoClear = false
    try {
      renderer.render(scene, camera)
    } finally {
      toggle(true)
      renderer.setRenderTarget(null)
      renderer.autoClear = true
      if (water) water.toggleBackground = water.toggleForeground = null
    }
    renderer.render(this.compose, camera)
  }
  dispose() {
    this.dynamic.dispose()
    this.compose.material.dispose()
    this.target.dispose()
    this.copy.material.dispose()
    this.copy.geometry.dispose()
    this.world = null
  }
}
