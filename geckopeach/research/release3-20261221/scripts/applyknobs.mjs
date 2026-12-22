// Preload for the audit scripts that have no knob option: PHYS_KNOBS='{...}' node --import ./applyknobs.mjs <script>
import { applyKnobs } from '../../../tools/knobs.mjs'
if (process.env.PHYS_KNOBS) applyKnobs(JSON.parse(process.env.PHYS_KNOBS))
