// Public entry point. All modules use the same Three.js instance.
export { Player, Resolution } from './player.js'
export { World, model, resolveGraph } from './world.js'
export { createSDF, fromLucid, compileSDF } from './sdf.js'
export { createFieldWGSL, createFieldSampler, createFieldRenderer } from './wgsl.js'
export { createLucidRig } from './physics-lucid.js'
export { Physics } from './physics.js'
export { createSplats, loadSplats, decodeSplat, decodeCompressedPly } from './splats.js'
export { atmosphere, ocean, random } from './nature.js'
export { openFile } from './import.js'
export { createLucid, openLucid } from './lucid.js'
export { compileLucid } from './lucid-compiler.js'
export { createLucidState } from './lucid-rig.js'
export { createLucidFlow } from './lucid-flow.js'
export { sceneToSexpr, sexprToScene } from './lucid-sexpr.js'
export { createNodeEditor, nodePalette, sphereDocument } from './node-editor.js'
export { compileField, validateField } from './field-program.js'
export { sampleField, intersectField } from './field-sample.js'
export { fieldStage } from './field-gpu.js'
export { Speaker } from './speaker.js'
export { TileStream, xyzTile, tileOrigin } from './streaming.js'
export {
  splatLibrary,
  splatAsset,
  splatObject,
  sunbirdScene,
  composeSplats,
  openSplatScene,
} from './splat-library.js'
export { lucidWGSL } from './gpu-lucid.js'
export { AgentControls, attachAgentControls, bindXMPP } from './agent-control.js'
export { indexSlots } from './lucid-slots.js'
export { createModelAPI } from './live-model.js'
export { DriftCells, driftCell, DRIFT_CELL_SIZE, DRIFT_WINDOW_SIZE } from './drift-cells.js'

export * from './magpie.js'
export { encodeSplat, decodeSplatCsv } from './splat-formats.js'
export { decodeSog, decodeSogPlanes } from './splat-sog.js'
export { bakeSplatScene, bakeSplats, createSplatBakeCache } from './splat-bake.js'
export { createSplatPhysics } from './splat-physics.js'
