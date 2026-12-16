# Squibb and Crumble on patrol in #moglob (2026-12-15)

Owner, verbatim: "Bring back the Squibb patrol scene. Maybe squibb does air, crumb does ground usually?"

The patrol is now the normal state of Canary Wharf in `#moglob`. It is a placed scene (`squibb-patrol`), so it
loads when the camera comes near Canary Wharf, with no scene load. Squibb patrols the air. Crumble patrols the
ground on the real Moglob roads. The old `#patrol` and `#london?patrol` links redirect here with the same chapters.

Live: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob?view=squibb

## What each one does

| who | where | what |
|---|---|---|
| Squibb | the air over Canary Wharf | Flies the patrol circuit (chapters `trees`, `leap`, `climb`, `summit`, `dive`, `walk`; one circuit is 69 s) from the crown of One Canada Square. Perches on the crown. Breathes fire at the lure. Flies **sorties**: away from the circuit to a point, circles it, climbs back to the crown and glides onto the perch. |
| Crumble | the ground | Walks his loop on the real Moglob roads (`walkingLoop`, contact layer, traffic and crowds react as before). Takes a **goal**: walks the shorter way round his route to the route point nearest a place, stops, stomps, waits, then goes back to his guard walk. |

### How they coordinate

- **Spot.** Once a circuit (clock 53.7 s, on the summit) Squibb looks down. He picks a person near the tower from the
  contact layer (`contact.movers`, 380 units, not Crumble), or a fixed point when the street is empty. He flies a
  sortie there (label "Spotted ..."; circle 12 s at 60 m). Crumble gets a goal there ("Checking what Squibb saw").
- **Alarm.** Both converge on one point (default near the foot of the tower; the WebMCP cue gives Crumble's own
  position). Squibb flies a forced sortie (circle 24 s at 45 m, radius 35 m) and roars. Crumble runs there ("Alarm!").
- **Lure.** The lure button and `event=squibb-patrol.lure`: in flight, Squibb breathes fire; on the perch, he launches.
- **Yield to the rooftop stand.** While a placed scene whose id starts with `rooftop` is active or loading, or while
  anything is in the Set `world.patrolYield`, the patrol hides its Squibb and Crumble and drops Crumble's goal. The
  rooftop stand has its own Squibb and Crumble on the roof of One Canada Square. It is the placed record
  `rooftop-stand` (commit e86c9816), gated on the story variable `rooftop_stand`, so the patrol is the normal state and
  the stand shows only when asked for, for example
  https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob?view=aerial&lon=0.019477&lat=51.504931&height=238.8&body=earth-1&range=95&heading=135&pitch=8&vars=rooftop_stand:true

## Flight

The keyframed circuit is still `sky-route.js` (unchanged). The **sorties** fly on the rooftop stand's flyer physics
(`src/engine/characters/flyer.js`: lift, drag, wing beat, bank-to-turn; `SQUIBB_WING`), through `sortiePath` in
`src/worlds/patrol.js`. Phases: out, circle, back. On the way back, when Squibb is more than 30 m below the crown and
less than 160 m from it, he climbs in a spiral round the tower; at 70 m (or after 60 s) a Hermite glide puts him on
the perch. A test checks that he lands within 0.05 units of the perch with no step longer than 0.25 units. Measured
trace for the alarm sortie: down to about 49 m, circle radius 35 m with bank about -54 degrees, fire in the circle,
back on the crown at about 52 s.

## The ride

`view=squibb` (and the "Ride with Squibb" button) is the ride: the camera follows Squibb with the patrol's flight
camera (Cinema, Chase, Above; during a sortie Chase). "Leave the ride" gives the street view back. When you are not
riding, the patrol still runs and the normal Moglob cameras stay. The ride is `route.riding`; `cameras.js`
(`personFollows`) and `player.js` follow Squibb only when it is true.

## Deep links

- Ride with Squibb: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob?view=squibb
- Ride, the summit chapter: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob?view=squibb&event=squibb-patrol.summit
- Ride, the dive at night: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob?view=squibb&time=night&event=squibb-patrol.dive
- From the street, the alarm: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob?view=street&event=squibb-patrol.alarm
- From the street, Squibb spots and Crumble goes: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob?view=street&event=squibb-patrol.spot
- The lure: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob?view=squibb&event=squibb-patrol.lure
- From above (the cost view): https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob?view=aerial&lon=-0.0195&lat=51.5049&range=420&heading=200&pitch=25&event=squibb-patrol.summit

Events (all manual): `trees`, `leap`, `climb`, `summit`, `dive`, `walk` (chapters), `spot`, `alarm`, `lure`, `ride`.

## Redirect table (all old keys kept)

| old link | goes to |
|---|---|
| `#patrol` | `#moglob?view=squibb` |
| `#patrol?act=climb` | `#moglob?view=squibb&event=squibb-patrol.climb` |
| `#patrol?act=dive&time=night` | `#moglob?view=squibb&time=night&event=squibb-patrol.dive` |
| `#london?patrol` | `#moglob?view=squibb` |
| `#london?patrol&act=summit` | `#moglob?view=squibb&event=squibb-patrol.summit` |
| `#london` (no `patrol` key) | unchanged: `#london` |

The redirect is `retiredRoute` in `src/engine/placed-scenes.js`; it uses `act` and `patrol`, and keeps every other key.
WebMCP `go_to` with world `patrol` goes to `moglob` (`ALIASES` in `src/engine/webmcp-world.js`). The chapter links in
the page point at `#moglob?view=squibb&event=squibb-patrol.<chapter>`. `docs/controls-20261215.md` section 6 and
`src/engine/url-keys.js` say the same (`act`, `patrol`, `view=squibb`).

## WebMCP

The existing tools list and steer both:

- `list_agents`: Squibb (cue `breathe`, extra cues `spot`, `alarm`, and the six chapters) and Crumble (cue `stomp`,
  extra cues `alarm`, `patrol`).
- `cue_agent squibb spot|alarm|summit|...`; `cue_agent crumble alarm` (both converge on Crumble's position);
  `cue_agent crumble patrol` (Crumble drops his goal and walks his guard route).
- `sense` on the placed scene gives Squibb's position, the chapter, `riding`, Crumble's goal, `yielded` and a short log.

## What was deleted (the #london-only patrol code)

The last commit with the old `#london` patrol is **111f7233** (parent of f8aab303):
https://github.com/danbri/glitchcan-minigam/tree/111f7233/lucidleangoose

- `startPatrol` in `src/worlds/patrol.js` and its branch in `src/worlds/index.js` (setup args `patrol`, `graph`,
  `match`, `chapter`).
- The `patrol` argument of `london()` in `src/worlds/london.js` (the beacon lamp, quay lights, pier, market and splats
  are now always on; the crown perch moved to the placed scene).
- Squibb in `wharfCrowd` (`src/worlds/street-crowd.js`) and Squibb as a threat in `src/worlds/wildlife.js`.
- The `patrol` route in `src/multiverse.js` (`WHERE.patrol`); the dragon's host is now `moglob`.
- The load-time patrol UI in `src/main.js` (now `patrolUI(world)`, run on placed focus).

Kept: `makePatrol`, `sky-route.js`, `flight-camera.js`, `flight-pose.js`, `patrol-shadow.js`, `dragon.js` (the
placed scene uses them).

**#london is now redundant for the patrol.** Everything the patrol showed there is in `#moglob` at Canary Wharf, on
real roads and terrain. `#london` is not deleted: `#rookstorm` builds on `london()`, and `#london` still opens.

## Cost

**Browser, software GPU (SwiftShader WebGPU), phone tier, 390 x 844**, the view
https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob?view=aerial&lon=-0.0195&lat=51.5049&range=420&heading=200&pitch=25&event=squibb-patrol.summit
with the patrol group shown and hidden, interleaved three times (`scripts/patrol-browser.mjs --only cost`), load
average about 60 on 4 cores:

| | frame (median) | CPU work per frame (median) |
|---|---|---|
| patrol hidden | 15,406 ms | 385 ms |
| patrol shown | 15,596 ms | 364 ms |

Difference: about +1 percent of frame time, inside the noise (the three pairs went 13.0/15.6, 15.4/15.2,
16.8/19.3 s). Squibb was not in that frame (he was on the crown, behind the camera's heading), so this is the cost
of the patrol present but off screen. Squibb in the frame was not measured on the software GPU: one frame took
15 to 25 s, so a fair close-up comparison needs a real GPU.

**Node, world step only (no GPU)**, load average about 50: without the patrol 1.9 to 3.0 ms a step, with the
patrol 7.3 to 7.7 ms (about +5 ms). A profile shows the SDF channel evaluation of the field programs (Squibb's
pose) is most of it; the patrol shadow is 10 to 13 percent, and only near the street.

## Captures (390 x 844, software GPU)

`scripts/patrol-browser.mjs` serves the built app and Moglob locally, steps the world by hand while paused, and waits
for presented frames (on this VM a frame took about 25 s under load). Pictures:

- The ride (`view=squibb`, the climb chapter): `docs/img/patrol-moglob-ride-20261215.jpg`
- The lure in flight, fire: `docs/img/patrol-moglob-lure-20261215.jpg`
- The alarm, Squibb circles over the street between the towers: `docs/img/patrol-moglob-overhead-20261215.jpg`.
  The script puts the eye 1.7 m above the plaza at the alarm point, but the picture is from about 30 to 50 m up:
  the camera did not stay at street level (cause not found).
- Crumble on the street during the alarm, the crowd round him: `docs/img/patrol-moglob-crumble-20261215.jpg`. The
  contact layer had a car near him (`bramble`), but no car is in the frame, and a walker stands near the lens.

## What is still wrong

- The circuit is still keyframed (`sky-route.js`). Only sorties fly on `flyer.js`.
- Crumble can walk with his back to the camera when the street camera looks along his route.
- The beacon lamp at the top of One Canada Square is near Squibb's perch.
- Squibb's lighting in the Moglob default environment is darker than in `#london`.
- Near Canary Wharf the patrol labels replace Crumble's home labels.
- The overhead and Crumble pictures miss what was asked: no street-level eye, no car in frame (see Captures).
- The yield to the rooftop stand is tested only in Node (`rooftopRunning`); no browser capture shows the hand-over.
