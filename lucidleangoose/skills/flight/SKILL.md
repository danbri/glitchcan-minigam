---
name: flight
description: The shared camera flight system of Lucid Goose (lucidleangoose/) in every world (Moglob's Earth and Earth -1 from the street to orbit, Drift City on Titan out to Saturn, flat studio worlds). A path planned once (van Wijk arc, C2 spline, limits on relative speed, acceleration and jerk, ground and building clearance) and a gaze as a separate layer (world-space follower, 24 deg/s and 40 deg/s^2, scenic glances, sights, agent targets, the person's drag). Covers src/engine/flight.js, flight-run.js, the WebMCP tools go_to, fly_to, get_flight, gaze_flight, stop_flight (webmcp-world.js), Drift City's glideTo, the touch rules during a flight (navigation.js), Drift's camera assist in player.js, the Node tests and the browser strips, and the mistakes made while tuning (with numbers). Use it before changing any camera motion, a flight limit, the tools' flight arguments, or when a flight looks jerky, slow, too fast, goes under the ground or ends off its pose.
---

# Flight

For Titan Atlas read the [planet-splats skill](../planet-splats/SKILL.md). Use a separate Pilot for route sampling. The live Pilot advances on animation frames, including while an asynchronous probe test waits.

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
4. **A duration asked is a minimum.** The plan lengthens it until the measured maxima fit and the gaze is near the
   goal (3 degrees, 6 deg/s) when the last second starts. Results report the real `duration_s` and `lengthened`.
   Anything that waits for a flight waits for `get_flight` status not `moving` (or the `goose:flight` end event),
   never for `duration_s` (the bench's `flightEnd`, the Time and place sheet's `settle`).
7. **The pace is local.** Cruise at `V_PACE`, slower only where the path curves or the look turns (the slow-down
   m(S) in `planFlight`). Do not slow the whole flight for one sharp part: that was the old cause of long flights.
8. **A person starts a flight without the console**: `fly=1` in a link (`flyLink` in time-place.js), the multiverse
   map's Go, the Time and place sheet (views, search results, shots: `fly_to`), the long-press card's "Fly here".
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

## Mistakes and findings of the second pass (2026-12-16), and what fixed each

- Flights were long because one sharp part set the pace of the whole flight: the measured maxima lengthened the
  time law uniformly (Stromboli: a 1.79 acceleration peak where the heading turns at 100 km made all 25.9 s slow;
  Saturn: an 88 deg/s swing of the goal in the last seconds made it 52 s). A local pace (a slow-down m(S) from the
  path's curvature, jerk and the look's turn, eroded, slope-limited in m^2 by the acceleration, blurred; the time
  law runs in P = integral dS / m and S(P) is a C2 spline) gave 11.4 / 18.4 / 20.7 / 29.1 s for the four test
  flights (were 12.2 / 25.9 / 21.7 / 52.0). The limits are unchanged.
- The pace's second differences at the path's ends read the clamped samples past the end (a fake huge curvature):
  the flight crept for 4 s. Keep every stencil inside the path.
- A slow-down that changes fast is a tangential acceleration: (m V)^2 may change at most 2 a per unit S.
- Ramps of 28 % of the flight wasted time once the cruise was local: 15 %.
- The settle check of 1 degree was stricter than needed: the residual is mostly parallax (the goal from the eye a
  second before the end), and a smootherstep over 1 s of 3 degrees is 5.6 deg/s and 17 deg/s^2. 3 degrees.
- The gaze lead (1 s, the look of the plan 1 s ahead; Land and Lee 1994: drivers look into a bend before they
  steer) does not shorten a flight; it makes the view turn into a turn. It fades out before the settle, or the end's
  parallax shows as a residual.
- A U-turn of the view (the street flight) is bound by 180 degrees at 24 deg/s: about 7.5 s plus the ramps. Neither
  a flatter turn profile nor a later hop turn helped (tried: 11.3 to 14 s). Only a faster gaze limit would, and that
  needs a published source.
- `flyAndMeasure`'s last frame did not land on T: the end error was a few 1e-6 degrees by chance. It steps at T now.
- Waypoints: a turn of the planned look swings the eye round each waypoint (the eye is the centre less the look
  times the range). Turn the look toward the eye's track in the gaze only (`lookAt`), never in the path.
- Saturn: the view centre between Titan and Saturn is empty space (black frames at 72 % and 86 %). Toward an end far
  off the ground the look turns to the end's target as the eye climbs (from 1/1000 of that height to 4 %).
- `get_flight` after a Drift City trip reported the last flight of another world (the Stromboli flight's 3842 m at
  the end of the Titan strip: the page had not reloaded, only its hash changed). The last flight is per world now
  (`world.lastFlight`).
- Captures on SwiftShader: one slow frame jumped a flight from 50 % to 100 % (a frame of several seconds is a big dt).
  The capture runs the flight's clock at a tenth (`run.rate = 0.1`, flight-run.js) and pauses at each frame; the
  flight is the same, slower on the wall clock.
- A check of a `fly=1` link read `get_flight` as soon as the world object existed and saw `idle`: Moglob applies the
  link only when the world reports loaded (first tiles in, 45 s on SwiftShader). Wait for `get_flight` to leave
  `idle`, then for `arrived`. The same check of `open()` must wait for a NEW world after a hash change, or it reads
  the world before.
- Drift City's go_to ignored reduced motion and the headset (only `animate: false` made a cut). It cuts now.

## Not done (see the doc, sections 9 and 10)

Moglob's cell tiles as a clearance source; water as named features from the knowledge graph (the water sights are
six fixed points round Canary Wharf); a share button that makes a flying link of the view.

## Squibb's leg chains · 16 December 2026

For a flight pose check segment lengths after the pose has reached the field. A paw target and a wrist
target set independently shortened both distal segments. See [the leg goals](../../docs/squibb-legs-20261216.md).
The field and limb solver measure angles in opposite directions. Rebuild each chain from its moving root.
Keep a separate check for the transition to loaded contact on the roof.
