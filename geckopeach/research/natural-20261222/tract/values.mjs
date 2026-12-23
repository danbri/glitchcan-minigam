// The live man's own values of the shared tables (voices.js `values`) set while fn runs, as src/engine.js does it.
import * as T from '../../../src/tract-core.js'
import { CONS_KNOBS } from '../../../src/phonemes.js'
import { OMEGA, PLACE } from '../../../src/articulators.js'
import { VOICES, VOICE_KNOBS } from '../../../src/voices.js'
import { withValues } from '../../../src/voice-values.js'
const TB = { CONS_KNOBS, VOICE_KNOBS, SOURCE_KNOBS: T.SOURCE_KNOBS, ACOUSTIC: T.ACOUSTIC, LATERAL_KNOBS: T.LATERAL_KNOBS, OMEGA, PLACE }
export const withVoice = (fn) => withValues(VOICES.man, TB, fn)
