// The biped: the one definition of a person's body, read by every level of the crowd. Proportions (fractions of
// the height H), joint ranges (anatomical degrees), the head's turn, segment girths and the muscles' strength.
// gait.js bodyParams takes its lengths from here (so the mid, far and dot bakes, posed by gait.js, have the same
// skeleton); person-body.js builds the near level's anatomy (anatomy.js bones, joints with these limits, Hill
// muscles) from the same numbers; person-anatomy.js and person-field.js read the limits. Pure data: no imports.
// Record: docs/people-body-20261216.md; the skill goose-crowds, "The near people on the body engine".

/**
 * The species table. Lengths are fractions of the standing height H (Drillis and Contini 1966, Winter 2009 table
 * 4.1, rounded to the values the crowd used before this table). Ranges are degrees of anatomical motion from the
 * neutral standing pose (American Academy of Orthopaedic Surgeons ranges, the larger of the usual adult values):
 * flex(ion) and ext(ension), dorsi- and plantar flexion, abduction and adduction.
 */
export const BIPED = Object.freeze({
  id: 'person',
  name: 'Person',
  lengths: Object.freeze({
    leg: 0.53, // hip joint to the ground
    thigh: 0.245,
    shin: 0.246,
    ankle: 0.039, // ankle joint above the sole
    foot: 0.13,
    torso: 0.29, // hip joints to the base of the neck
    neck: 0.06,
    headR: 0.065,
    upperArm: 0.172,
    foreArm: 0.157,
    hand: 0.085, // wrist to the knuckles (person-field.js draws the hand this long)
  }),
  // widths (fractions of H) by build w (0 slight .. 1 heavy): base + per * w, times scale
  widths: Object.freeze({
    hipW: Object.freeze({ base: 0.17, per: 0.05, scale: 0.55 }), // between the hip joints
    // between the shoulder joints: with the upper arms' girth outside them the shoulders are about 0.27 H across
    // (bideltoid breadth); 0.24 H between the joints and an 8 cm shoulder bar made 0.6 m, football pads
    shoulderW: Object.freeze({ base: 0.2, per: 0.03, scale: 1 }),
  }),
  // radii of the segments at their two ends (fractions of H): mass and moment arms of the muscles (tetrapod.js
  // limbMuscles); masses come out near Winter's (thigh 0.1 M, shank 0.047 M, upper arm 0.028 M)
  girth: Object.freeze({
    thigh: [0.05, 0.03], shin: [0.03, 0.02], foot: [0.02, 0.016],
    upperArm: [0.027, 0.022], foreArm: [0.022, 0.017], hand: [0.016, 0.014],
  }),
  ranges: Object.freeze({
    hip: Object.freeze({ flex: 125, ext: 30, abd: 45, add: 20 }),
    knee: Object.freeze({ flex: 150, ext: 5 }),
    // the drawn foot's line (ankle to toe), from its rest angle to the shin; wider than the bone's ranges (20 and 50)
    // because the line from the ankle to the ball of the foot also rolls about the heel at strike
    ankle: Object.freeze({ dorsi: 35, plantar: 60 }),
    shoulder: Object.freeze({ flex: 180, ext: 70, abd: 160, add: 35 }),
    elbow: Object.freeze({ flex: 150, ext: 0 }),
    wrist: Object.freeze({ flex: 80, ext: 70 }),
    neck: Object.freeze({ flex: 70, ext: 60 }),
  }),
  // the head's turn against the body (degrees): 55 standing, 30 walking (a person looks where they go). Up to 130
  // turned heads to the back and a walker read as walking backwards (docs/market-critique-20261216.md, section 2)
  headYaw: Object.freeze({ stand: 55, walk: 30 }),
  // body mass (kg) = bmi x H^2, bmi from build w: 20 + 8 w
  bmi: Object.freeze({ base: 20, per: 8 }),
  // peak muscle force per joint (body weights): hip, knee, ankle; shoulder, elbow, wrist; the neck
  muscle: Object.freeze({
    leg: Object.freeze([8, 8, 8]),
    reflexAt: Object.freeze([5, 6, 8]),
    arm: Object.freeze([1.5, 1, 0.4]),
    neck: 0.25,
  }),
})

const R = Math.PI / 180

/** Lengths of a body of height H and build w (0..1), metres: the BIPED table times H (gait.js bodyParams). */
export function bipedLengths(H, w = 0.5) {
  const out = {}
  for (const [k, f] of Object.entries(BIPED.lengths)) out[k] = f * H
  for (const [k, f] of Object.entries(BIPED.widths)) out[k] = (f.base + f.per * w) * H * f.scale
  return out
}

/** The head's turn against the body (rad): standing and walking. */
export const HEAD_YAW = BIPED.headYaw.stand * R
export const HEAD_YAW_WALK = BIPED.headYaw.walk * R

/**
 * Joint limits (degrees) in the anatomy panel's frame (person-anatomy.js hingeOf, +X the person's left): hip and
 * shoulder about +X, negative forward; knee positive as it bends; ankle the foot's line against the shin (about
 * -90 standing, plantar flexion more negative); elbow in its own plane; neck positive as the head nods forward.
 */
export function panelLimits() {
  const r = BIPED.ranges
  return {
    hip: [-r.hip.flex, r.hip.ext],
    knee: [-r.knee.ext, r.knee.flex],
    ankle: [-90 - r.ankle.plantar, -90 + r.ankle.dorsi],
    shoulder: [-r.shoulder.flex, r.shoulder.ext],
    elbow: [r.elbow.ext, r.elbow.flex],
    neck: [-r.neck.ext, r.neck.flex],
  }
}
