---
name: flight
description: The shared camera flight system of Lucid Goose (lucidleangoose/) in every world (Moglob's Earth and Earth -1 from the street to orbit, Drift City on Titan out to Saturn, flat studio worlds). A path planned once (van Wijk arc, C2 spline, limits on relative speed, acceleration and jerk, ground and building clearance) and a gaze as a separate layer (world-space follower, 24 deg/s and 40 deg/s^2, scenic glances, sights, agent targets, the person's drag). Covers src/engine/flight.js, flight-run.js, the WebMCP tools go_to, fly_to, get_flight, gaze_flight, stop_flight (webmcp-world.js), Drift City's glideTo, the touch rules during a flight (navigation.js), Drift's camera assist in player.js, the Node tests and the browser strips, and the mistakes made while tuning (with numbers). Use it before changing any camera motion, a flight limit, the tools' flight arguments, or when a flight looks jerky, slow, too fast, goes under the ground or ends off its pose.
---

# Flight

Design, API, measurements and deep links: [`docs/flight-20261215.md`](../../docs/flight-20261215.md).
Code: [`src/engine/flight.js`](../../src/engine/flight.js) (plan, gaze, measure, assist),
[`src/engine/flight-run.js`](../../src/engine/flight-run.js) (drives a camera). Tests:
[`tests/flight.test.js`](../../tests/flight.test.js). Strips: `node scripts/flight-browser.mjs [--only street|stromboli|drag|titan]`.

## Rules

1. **One system.** Every camera move with a duration goes through `flyCamera` (webmcp-world.js `glide`,
   titan-city.js `glideTo`, navigation.js double tap through `tools.fly`). Do not add a lerp or smoothstep glide
   somewhere else; a jump is `seconds === 0` and sets the pose directly.
2. **The path and the gaze are separate.** The gaze never feeds back into the path. A person's drag, an agent's
   `gaze_flight`, a glance: all change the view direction only. `tests/flight.test.js` checks the path is identical
   with and without a drag.
3. **Limits are relative to the scale of motion**, hypot(height over the ground, half the range), not to metres:
   the same numbers fit 500 m and 1.2 million km. Speed 2.2, acceleration 2.0, jerk 12 per s^n; gaze 24 deg/s,
   40 deg/s^2. Measured at 60 Hz by finite differences (what a person sees), not from the analytic law.
4. **A duration asked is a minimum.** The plan lengthens it until the measured maxima fit and the gaze is on the
   goal (1 degree, 6 deg/s) when the last second starts. Results report the real `duration_s` and `lengthened`.
5. **Reduced motion and headsets cut** (headset: behind `xr.blink`). Never rotate the user's head in XR.
6. **A tap stops, a drag looks.** The world tools no longer stop on pointerdown; navigation.js decides.

## Mistakes made while tuning (2026-12-15), and what fixed each

- Yaw and pitch limited separately: 34 deg/s (24 times root 2). Limit the turn as one vector.
- Gaze in the basis under the eye: a high eye passing over the globe turns the basis; measured 48 deg/s. Gaze in
  the basis under the view centre helped; a **world-space** direction follower (angular velocity vector) fixed it,
  and has no singularity looking straight down (the orbit flight ends at 89 degrees pitch).
- Retreat and approach legs on the line of sight (BACK_OFF) made cusps (the eye reversed). Replaced by the van Wijk
  centre-and-range arc, whose ends move along the line of sight anyway.
- A `max()` in the scale of motion made speed kinks and jerk spikes: use `hypot`.
- The scale was the height only: a shallow zoom out looked like a huge distance. Add half the range.
- A clearance lift that used the raw deficit was not smooth: dilate, blur, taper; never use the raw value.
- Near-zero horizontal distance (street to orbit at one point) gave a garbage semicircle: the arc's vertical case
  must start at 1e-4 times the height, not 1e-9.
- Saturn: the centre's log height lerped by ground fraction leapt in the last samples (133 degree corners): lerp it
  by the arc's own steps. The travel-bearing turn looked down while Saturn is up: no hop turn when an end's centre is
  high off the ground. The travel bearing from "toward the next node" flipped near the node: use the great circle's
  tangent, and unwrap the difference so it keeps its side past 180 degrees.
- Catmull-Rom is C1: each sample is a curvature jump, a jerk spike that shrinks only with speed squared (a 1 km
  flight with a waypoint was lengthened to 547 s). A natural cubic spline (C2) fixed it.
- A Gaussian smoothing over unevenly spaced samples leans toward the dense side: weight each sample by its stretch.
- A travel-bearing turn at a waypoint swings the eye round the waypoint (55 s for a 1 km hop): no bearing turn on
  waypoint flights.
- The end: a 0.4 s blend from a moving follower gave 140 deg/s^2. Blend over 1 s, and lengthen the flight until the
  follower is on the goal and slow when the blend starts. Snap the last 1e-3 rad of a drag's offset (an exponential
  tail never ends, and the flight waits for it).
- The flight frame's ground in Moglob: the terrain tiles' height near Canary Wharf is not the Docklands model's ground
  (the eye read 2 m over the ground at 10 m): use `groundAt` within 50 km of the origin, as `groundUnder` does.
- Browser strips on SwiftShader: the page draws two frames a second, so a 13 s flight was over after two
  screenshots. The capture pauses the flight (`run.pause`) at each frame's progress.

## Not done (see the doc, section 9)

Sun and water as scenic subjects; Moglob's cell tiles as a clearance source; a link that starts a flight; shorter
default durations if the owner finds 12 to 14 s for 500 m too slow.
