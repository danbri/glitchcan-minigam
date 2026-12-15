# Physics between agents (2026-12-15)

Owner's question (2026-12-15): "Do we have physics between agents yet? The ape was walking thru walls and trees
earlier. Could it fight 3 foxes? Realistically?"

Short answer before this work: no. People pushed each other and stalls (crowd.js), at near and mid levels only.
Crumble followed the road's centre line with no collision at all: in #moglob his footprint was inside a wall or a
trunk on 39 % of his walk, up to 6.7 m deep. The fox fight was a detailed force model for exactly two foxes.

## 1. One contact layer

Code: `src/engine/contact.js` (no three.js; Node runs it), `src/worlds/moglob-contact.js` (the #moglob statics and
bodies), `src/engine/characters/crowd.js` (now on the shared static field). Tests: `tests/agent-physics.test.js`.
Bench: `node scripts/contact-cpu.mjs`.

### Bodies

A body is a set of circles in its own frame (+z forward), each with a height range `[lo, hi]`, a mass and a kind.
Mass = density x fill x the volume of a cylinder per part (`massOf`, `shapeMass`); the fill is the share of that
cylinder the animal or machine fills. The test checks the results against real masses:

| kind | parts | height | mass from size | real |
|---|---|---|---|---|
| person | 1 circle, r 0.25 m | 1.75 m | 71 kg | 60 to 90 kg |
| fox | 2 circles (chest, haunch) | 0.4 m | 6.7 kg | red fox 5 to 8 kg |
| Crumble | trunk 3 circles from 6 m up; 4 limb ends 0 to 7 m | 19 m | 1.35e6 kg | his anatomy: 1.35e6 kg |
| cab | 3 circles r 0.95 m | 1.8 m | 1,470 kg | London taxi about 1,500 kg |
| Parkie | 1 circle r 0.35 m | 1.6 m | 152 kg | (a fiction; a hollow robot) |
| donkey (Bramble) | 2 circles r 0.32 m | 1.3 m | 204 kg | a donkey 180 to 250 kg |

Height ranges matter: a fox or a person passes under Crumble's belly (from 6 m up) and collides with his hands and
feet, which `crumble.js` moves to the anatomy's limb ends each frame. A static trunk has the tree's height, so a
part above it passes over.

### Statics

`StaticField` (4 m grid): boxes (stalls, benches), circles (trunks), segments with a thickness (walls, building
edges, quays). In #moglob (`moglobStatics`): the London world's footprints within 1.3 km of the site (map.json and
context.json; 0.4 m walls), the registered plane-tree trunk batches (`reactive-trees.js trunkPoints`) and the
Moglob trees in OSM greens (`placeTrees`). Measured in the page: 12,256 statics, 2,456 of them trunks. Quays: the
type exists; #moglob does not add the `land` outline as walls yet, because the road loop crosses bridges that the
land polygons do not cover.

### Contact

`createContactWorld({ statics, nearRadius })`. Each frame the owners write `x, z, yaw, vx, vz`; `step(dt, { eye })`
then: bodies within `nearRadius` of the eye (120 m in #moglob) are near; a hash grid over their bounding circles
is the broadphase; each overlapping pair of parts at overlapping heights is separated by mass shares; each part is
pushed out of each static it overlaps. A kinematic body (a cab, the Parkie: their drivers own them) keeps its
position and its share is dropped, so a 1,470 kg cab cannot shove a 1.35e6 kg Crumble; a person is moved fully by
him. A contact with a closing speed over 0.3 m/s is an event `{ a, b, kind, static, speed, impulse, nx, nz, x, z }`
given to both owners (`onContact`). Far bodies get no contact; their owners keep clear at the route level.

People keep their crowd solver (squeeze, the person, bumps to minds) but on the same static field, so walls and
trunks hold them too; the other bodies near them are their movers (`contact.movers`: only the parts below 1.75 m,
so people walk round Crumble's hands and feet and under him).

### Crumble

- Route level (far or near): `planRoute(points, statics, CRUMBLE_ROUTE)` moves each 3 m sample of his loop
  sideways (at most 14 m, half a metre per sample) by dynamic programming over the overlap of his footprint over a
  stride with the statics, then checks each sample with the planned line's own heading and solves again (a 19 m
  long body's ends swing out on a bend). His footprint over a stride was measured in the page: hands 4.2 to 7.6 m
  either side and 0.6 to 17.4 m ahead, feet 1.6 to 5.7 m either side and -8.0 to 3.1 m.
- The block: `walkingLoop(..., { cost })` scores the first eight block loops by the share of samples where no
  offset is clear and takes the cheapest. The first loop (1,262 m) cannot be fixed by an offset: some streets are
  narrower than 13 m between the building faces.
- Near: his body is in the contact world; a correction pushes him off the route and decays back in about 2 s; a
  contact makes him flinch (alert up to 0.45, arms come up a little), look at the point, and a trunk he hits shakes
  (reactive-trees gust).

### Bramble, the cabs, the crowns and the camera (owner's report, 16:05: "Ape and cars and trees and donkey all overlap")

- Bramble (street-bramble.js) is a `donkey` body. It walks 24 m ahead of Crumble and 2.5 m to the side of his route;
  walls, trunks and his hands and feet push it off that line, and the push fades back in about 2 s.
- Cab drivers stop for a body in their lane: `contact.ahead(x, z, yaw)` gives the metres to the nearest part of
  Crumble (his whole footprint, belly included) or Bramble within 40 m and 1.2 m either side of the lane; the
  drivers' `hold` hook (vehicles.js) brakes for it. They wait; they do not turn round or take another road.
- Crowns: the contact has trunks only (crowns bend). Crumble's route is planned on `routeField(statics)`, which adds
  each tree's crown (radius 0.3 of its height, at most 6 m) for trees that reach his belly (6 m), so his fur keeps
  out of the crowns where the street allows.
- The eye for the near band is now taken in the scene's frame (it was the camera's world position: the same in
  #moglob today, where the scene is not moved).
- The patrol camera (crumbleCamera) starts at least 32 m from him. On the chosen short loop the point 33 m along
  the route was round a corner and close, and the camera was inside his hands.

Measured in the page, default #moglob (Chromium headless shell, WebGPU on the SwiftShader adapter), 60 s of steps
(1,800 x 1/30 s) with the eye kept on Crumble:

| | after b4870a2e and e5be0ed4 (trunks only) | with crowns in the route |
|---|---|---|
| route samples / centre line overlapping / blocked | 120 / 81 / 8 | 120 / 104 / 15 (2,177 crowns) |
| frames with his trunk in a crown | 367 of 1,800 (20.4 %), up to 1.7 m deep | 6 of 1,800 (0.3 %), up to 1.4 m |
| frames with a wall or trunk correction on him | 25 | 20 |
| his hands or feet in Bramble, a cab or the Parkie | none | none |

A first headless run showed Bramble up to 1.1 m inside his hand: there the eye stayed where the page started while
the steps moved him 200 m away, so Bramble was outside the near band (no contact). With the eye on him: none.

![Default #moglob before (top, the commit before b4870a2e) and now (bottom), at load and after 15, 30, 45 s](img/moglob-default-before-after-20261215.jpg)

### Before and after (#moglob, Canary Wharf)

Footprint over a stride against the London footprints and park trees (Node, `walk` along the loop curve every
0.5 m):

| | loop | length | path inside a wall or trunk | deepest |
|---|---|---|---|---|
| before: first loop, road centre line | 1 | 1,262 m | 39.1 % | 6.7 m |
| first loop, planned offsets | 1 | 1,268 m | 16.7 % | 6.7 m |
| after: chosen loop, planned offsets | 3 | 353 m | 9.5 % (narrow spots, the hands' sweep) | 1.4 m |

In the page (60 s of walking, all statics, the actual limb ends): 12 frames of 1,800 (0.7 %) had a correction,
at most 0.95 m; 6 contact events, all his hands on trunks. People: 1,386 bumps in those 60 s (people with people,
with walls and with his hands and feet).

What collides with what now:

| | before | after |
|---|---|---|
| Crumble with buildings | no | yes: route plan, then contact |
| Crumble with trees | no (they only swayed on a stomp) | yes: trunks; a hit shakes the tree |
| Crumble with people | people stepped round a 3 m circle at his centre | people meet his hands and feet (4 circles) and walk under him |
| people with buildings and trees | no (stalls and benches only) | yes (shared static field) |
| people with cabs and the Parkie | no | yes (movers) |
| Crumble with cabs, the Parkie | no | events; the mass shares leave him on his way (the drivers do not yield yet) |
| foxes with each other | yes (spar-physics.js, 2 foxes) | yes, N foxes and the ape in one model (section 2) |

### CPU (Node 22, warm, 72 Hz steps, `scripts/contact-cpu.mjs`, 10,648 statics)

| bodies | all near: median / p95 ms | 120 m band: near / median / p95 ms |
|---|---|---|
| 1 | 0.015 / 0.027 | 1 / 0.004 / 0.005 |
| 10 | 0.026 / 0.066 | 3 / 0.009 / 0.012 |
| 100 | 0.15 / 0.26 | 25 / 0.046 / 0.071 |
| 1,000 | 1.4 / 2.1 | 262 / 0.21 / 0.32 |

Budgets: a Quest 3 or a mid phone runs this code 3 to 4 times slower than this machine's Node (the crowd's rule,
goose-crowds skill). The 120 m band keeps 1,000 bodies under about 1 ms there; every body near at 1,000 (4 to 8 ms)
takes a third to a half of a 13.9 ms frame at 72 Hz: keep the band. In the #moglob page the layer's step was 0.0 to 0.1 ms (7 bodies; the
timer's resolution). Choosing Crumble's block costs about 0.2 to 0.3 s once at load (eight loops planned).

## 2. One fight model for N animals

File: `src/worlds/spar-physics.js`
(https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/src/worlds/spar-physics.js). Tests:
`tests/spar-melee.test.js`, `tests/spar-physics.test.js`.

- `createMelee(roster)` is the one entry. `createSparring()` is `createMelee(['fox', 'fox'])`. Two foxes go to the
  duel controller; a roster with the ape goes to the mob controller. The body physics (Hill muscles, the fixed
  1/120 s step, compliant contact, balance, slip and skid) is one code path for both.
- The duel is the same as before to the bit: three set-ups, 40 s each, maximum difference 0 in position and yaw
  against the committed code.
- `SPECIES` holds the body parameters:

| species | mass | source | top speed | reach of a blow |
|---|---|---|---|---|
| fox | 6 kg (setParams 3 to 12) | red fox 5 to 8 kg | about 9 to 10 m/s in a gallop (real: about 13 m/s) | bite at 0.7 m |
| ape | 1,345,612 kg | `crumbleBody.trunk.mass`: his 19 m scene body at a filled density | about 6 m/s in a charge | a hand 13 m ahead of the shoulder (the anatomy's hands swept to 17.4 m ahead of his centre), 4 m behind it; a foot 6 m from the hip |

### The ape

- Hands at x ±5.8 m, z +8 m; feet at x ±3.8 m, z -3 m; each swings with his stride (9.5 m). His belly is 6 m up, so
  the foxes run under him.
- Modes: watch, charge (when annoyed, at a fox 13 to 28 m in front), slam (a hand up 9 m and down on the aim at
  1.5 s, the aim follows for 0.9 s), stamp (a foot, 1.0 s, the aim follows for 0.3 s), grab, recover. He turns at
  0.7 rad/s at most and his centre stays within 17 m of the glade's middle (`GLADE`: his body, 11 m to his rump, keeps off a wood 30 m out).
- A slam or a stamp gives every fox near the point an impulse: a direct blow inside 2.2 m (hand) or 1.8 m (foot)
  throws it at 6 to 7 m/s and adds 0.5 to its hurt; the shock out to 2.5 m more throws it less and hurts it a
  little.
- The grab is a constraint. When a fox bites or darts in within that hand's reach, the hand on its side goes to it
  (0.6 s). If the fox is within 1.9 m of the hand then, it is held: its body is pinned to the hand 4 m up. At 1.9 s he
  flings it (5 m/s sideways, 3 m/s up). A strong fox can twist free first (`slips`).
- A limb that comes down on a fox pushes it out at 6 m/s at most (`LIMB_SPEED`). Without that cap the stiff contact
  corrected a 1.7 m overlap in one 1/120 s step and threw a fox at 410 m/s.

### The foxes

- Modes: circle (each fox keeps its own slot on a ring at 15 m), feint, dart (a gallop, gear 3.5), bite (0.35 s),
  retreat, flee, leave, held, gone.
- One fox at a time has the turn (a token). The others circle and feint. Real foxes and dogs that mob a large animal
  do this: they take turns at the heels and keep out of reach of the front.
- They choose the limb to bite by distance; a hand costs 1.5 m more. In the runs they bit the hind feet (the heels)
  every time.
- They brake at the surface of a limb, and they flee when he charges or turns on them.
- No gore. Hurt (0 to 1) shows as a limp (a shorter stride, less force: `1 - 0.45 hurt`) and as flight. A fox leaves
  at hurt 0.45, and the last fox leaves when fewer than two are active.

### Runs (Node, 60 Hz render steps, deterministic)

| fox mass | duration | bites | slams / stamps | blows that hit | grabs (held) | flings | hurt at the end |
|---|---|---|---|---|---|---|---|
| 5 kg | 75 s (time limit) | 9 | 12 / 2 | 0 | 0 | 0 | 0.18, 0.11, 0.00 |
| 6 kg | 75 s (time limit) | 6 | 9 / 4 | 0 | 0 | 0 | 0.03, 0.03, 0.19 |
| 8 kg | 45 s (all three left) | 5 | 5 / 2 | 2 | 0 | 0 | 0.06, 0.53, 0.54 |

Over 15 pairings of fox masses (4.2 to 9.5 kg, 1,070 s in all): 110 bites, 98 slams and 62 stamps, 11 direct hits, 2 grabs tried and none held. Before his reach was limited (a hand went to any aim), grabs held 1 to 2 times a run; a fox at his heels is now out of his hands' reach, which is why the foxes bite there. The grab and the hold are tested on a cue (tests/spar-melee.test.js: a fox 10 m in front is held on the hand, 4 m up, and flung; one at his heels is missed).

The encounter is one-sided in the
way it is in nature: the foxes cannot hurt the ape (a bite is a sting to a 1,300 t animal, and his only response is
to get annoyed and charge), and he seldom touches them, because they are fast, they keep out of reach and a 1.5 s
slam is easy to see. When he does touch one, it is thrown, it limps and it leaves. CPU: 0.04 to 0.06 ms a rendered
frame for the four animals (two 1/120 s steps).

### A fault found and fixed

The limb table was copied with `x: 0, z: 0`, so all four limbs were on his centre line. The foxes bit there, no hand
was ever on a side, and no grab could happen. Now the limbs are at their places; the tests check that a grab
happens and that the held fox stays on the hand.

## 3. The placed event: Crumble and three foxes

Link (Ken Wood, Hampstead Heath; the fox fight's place):
https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob?view=aerial&lon=-0.1645&lat=51.5733&range=7&heading=210&pitch=18&event=fox-fight.crumble

- Registry: a manual event `crumble` ("Crumble and three foxes") of `fox-fight` (`src/engine/placed-scenes.js`).
  `list_places` gives each manual event of a place with its link (`events` on the row; `src/multiverse.js`).
- `sparring.js` has two rosters on the one model: `setRoster('duel')` (two foxes, as before) and
  `setRoster('crumble')`: three foxes (the red dog fox, the silver fox, a red vixen of 5.4 kg) and Crumble. Crumble
  is the same SDF character as in the street (`startCrumble` with `unit: 1` and `drive`: the fight model moves him;
  his own anatomy, dust and stomps run on). His systems run only in the encounter. A bout event (`bout`,
  `bout-red` ...) goes back to the duel.
- The duel's glade (a 26 m floor and its grove 4.9 to 14.8 m out) is a set for two foxes: in the encounter it is
  hidden and the animals stand on the Heath's own ground (`gladeTerrain`). The stand-in wood's hole is now 30 m
  (was 14 m), and the ape's centre stays within 17 m of the middle, so his body (11 m to his rump) keeps off the
  wood.
- Camera: a watcher 38 m out and 30 m up, over the crowns, on the downhill side; it moves round the edge away from
  him when he comes within 24 m. `focus_m` of the fox fight is now 60 m (was 45 m) so that the panels stay on it.
- Agents: `steer_character` takes `redFox`, `silverFox` and `thirdFox`: `spar` gives that fox the turn, `grapple`
  makes the giant grab at it (it misses if the fox is out of reach). Checked in the page through a stub
  `navigator.modelContext`: list_places gives the event and its link; both cues were accepted; a grab at a fox
  16.8 m away missed (`grab-miss`).

Captures (390 x 844, 21 June 12:00, Chromium headless shell with WebGPU on SwiftShader; steps of 1/30 s with the
player paused, then a few rendered frames): circling at 3 s, a dart at 15.5 s, a slam winding up at 20 s, a bite at
30.7 s and the slam's dust, the foxes gone at 75 s. The foxes are the small dots near his feet: that is their real
size against a 19 m ape.

![Crumble and three foxes, five frames](img/crumble-foxes-20261215.jpg)

### Cost

| A/B, 48 interleaved samples each | duel | encounter |
|---|---|---|
| Node, the scene alone (World, sparring.js), ms a 72 Hz frame, median / p95 | 2.5 / 4.9 | 4.9 / 8.9 |
| page, the whole #moglob world step, ms, median (three runs; the machine was shared) | 6.3, 5.4, 14.6 | 12.3, 9.3, 14.8 |
| the fight model alone (Node), ms a frame | 0.02 to 0.06 (duel) | 0.02 to 0.07 |

The encounter adds about 2.4 ms a frame on this machine, almost all of it Crumble's anatomy (bones, muscles, soft
tissue) and his field channels. A Quest 3 runs this code 3 to 4 times slower: 7 to 10 ms more, too much for its
13.9 ms frame next to the city. The page's rendered frame interval did not separate the two in SwiftShader
(12.3 against 12.6 ms; requestAnimationFrame does not wait for the GPU there): GPU cost is not measured.

## What is not realistic yet

- Grabs are rare: in 15 runs (1,070 s) the ape tried 2 and held none. The foxes bite his heels, which his hands
  cannot reach (4 m behind the shoulder); a real gorilla would wheel round faster than 0.7 rad/s.
- A bite does nothing to him but annoy him (true to scale); the foxes' hurt shows as a limp and leaving only.
- The foxes have no fear memory between encounters and do not use the wood as cover.
- He does not collide with the wood's trees in the glade (a radius limit stands in for them).
- Cars stop for him and wait; they do not turn round or reroute. People walk under his belly.
- Tree crowns are not contact statics: where a street is narrower than he is, his fur still passes through crowns
  (0.3 % of frames in the default view).

## Not verified

- On a Quest or a phone: no device here. CPU budgets are scaled from this machine.
- WebGPU in a real browser: all captures are SwiftShader in a headless shell; some frames came out blank and were
  taken again.
- The look of the encounter in XR.
