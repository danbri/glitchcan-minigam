// One rest frame for CPU sampling, the camera, cage motion and the GPU head.
import model from './model.json' with { type: 'json' }

export const headOriginMm = Object.freeze(model.headOriginMm)
export const headOrigin = Object.freeze(headOriginMm.map(x => x / 1000))
