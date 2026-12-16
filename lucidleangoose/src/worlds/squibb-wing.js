// Squibb's flyer wing (engine/characters/flyer.js) from his model: the mass, centre of mass, inertia and the lift's
// arm of public/dragon/squibb.json physics.mass (written by scripts/fields/build.mjs from squibb-mass.js), so his body
// pitches by the lift's moment about the centre of mass wherever he flies on the flyer (the flight studio, the
// patrol's sorties, the rooftop stand). Owner, 2026-12-16: "Pitch: yes". Docs: docs/squibb-anatomy-20261215.md 9.8, 11.
import squibb from '../../public/dragon/squibb.json' with { type: 'json' }
import { wingFromModel, trimPitch } from '../engine/characters/flyer.js'

export const SQUIBB_FLYER = wingFromModel(squibb.physics?.mass)
/** The pitch (rad, nose up +) the lift's arm trims him to in level flight: for a path that is keyed, not flown. */
export const SQUIBB_TRIM = trimPitch(SQUIBB_FLYER)
