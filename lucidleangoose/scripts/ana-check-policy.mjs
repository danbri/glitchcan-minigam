// Reject a known incompatible interface before allocating a practice
// browser. This check cannot certify an arbitrary replacement shader.
import { motorWGSL } from '../src/engine/ana/motor-gpu.js'

export function checkPolicy(source = motorWGSL) {
  const start = source.indexOf('fn recurrentControl(')
  const end = source.indexOf('fn rememberCommands(', start)
  if (start < 0 || end < 0) throw Error('Cannot identify Ana policy boundary. Audit the new interface first.')
  const policy = source.slice(start,end).replace(/\/\/[^\n]*/g,'')
  if (/\b(?:ask|jointEffector|transferAxis|reflexInput)\s*\[/.test(policy)) {
    throw Error('Training stopped. Ana’s CTRNN addresses joint requests. Require muscle activations only. See lean/AnaControl.lean and npm run audit:ana-control -- --replay.')
  }
}

if (import.meta.main) checkPolicy()
