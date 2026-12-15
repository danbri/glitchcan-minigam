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
| Crumble | trunk 3 circles from 4 m up; 4 limb ends 0 to 4.7 m | 12.7 m (19 m before section 4) | 4.0e5 kg | his anatomy: 4.0e5 kg |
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
| ape | 1,345,612 kg (about 400,000 kg since section 4) | `crumbleBody.trunk.mass`: his 19 m (now 12.7 m) scene body at a filled density | about 6 m/s in a charge | a hand 13 m ahead of the shoulder (the anatomy's hands swept to 17.4 m ahead of his centre), 4 m behind it; a foot 6 m from the hip |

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

## 4. Seven big foxes, Crumble at 2/3, a camera the person keeps (2026-12-15, evening)

The owner tested section 3 and wrote: "Camera position seems beyond our control so after the foxes flee it looks v
weird and nothing for us to do. Can we try witb sevon foxes. Make these okes v strong and 4 times bigger than normal.
Also resize Crumble defaults across entire system to be 2/3 its current height." Then, with a phone screenshot of the
end of the fight: "This is afterrmath. Visually it is awkward, hard to get orientation".

Links (the pack size is the event's parameter; `crumble` is 7 foxes, `crumble-<n>` is n foxes, 1 to 12):

- https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob?view=aerial&lon=-0.1645&lat=51.5733&range=7&heading=210&pitch=18&event=fox-fight.crumble
- https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob?view=aerial&lon=-0.1645&lat=51.5733&range=7&heading=210&pitch=18&event=fox-fight.crumble-3
- https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob?view=aerial&lon=-0.1645&lat=51.5733&range=7&heading=210&pitch=18&event=fox-fight.crumble&follow=kenwoodCrumble

### Crumble at 2/3 (one default, no switch)

`CRUMBLE_SIZE = 2/3` in [src/worlds/crumble-c-body.js](../src/worlds/crumble-c-body.js). The body is still authored
at 19 m; `similar(body, L)` scales it once by Froude similarity under the same gravity (the rule for animals of one
shape and different size that keeps their motion alike):

| quantity | rule | 19 m (authored) | 12.7 m (now) |
|---|---|---|---|
| lengths (bones, shapes, reach, stride) | L | stride 9.5 m, belly 6 m | 6.3 m, 4 m |
| masses, muscle forces | L³ (force stays the same multiple of body weight) | trunk 1.35e6 kg | 4.0e5 kg |
| inertias | L⁵ | | x 0.13 |
| times (gait period, activation) | √L | | x 0.82 |
| speeds | √L | street walk 3.8 m/s, charge 6 m/s | 3.1 m/s, 4.9 m/s |
| turn rates | 1/√L | 0.7 rad/s | 0.86 rad/s |
| contact stiffness, damping | L², L^2.5 | | |

The integration step stays 1/720 s. Code that places things by his size reads `crumbleM(x)` (a length as authored,
in metres now): the field build (scripts/fields/crumble.mjs; `public/wildlife/crumble*.json` and `.sexpr` rebuilt),
his street camera and dust (crumble.js; the soft shadow is drawn as authored in a group scaled by `CRUMBLE_SIZE`),
the contact shapes (contact.js), the patrol sweep (moglob.js `SWEEP`), the belly clearance for walkers and crowns
(moglob-contact.js `BELLY`, 4 m), the crowd mover (street-crowd.js), the node preview, the fight model's ape
(spar-physics.js `SPECIES.ape`, `ARM`, `LEG`, `SLAM`) and the tests. There is no flag for the old size.

### The pack: seven foxes at 4x

`packFox(size = 4, strong = 1.5)` in [src/worlds/spar-physics.js](../src/worlds/spar-physics.js), on the same N-animal
model (`createMelee`; no second model):

| | red fox (`fox`) | pack fox (`packfox`) | rule |
|---|---|---|---|
| shoulder height | 0.4 m | 1.6 m | x 4 |
| mass | 6 kg | 384 kg | x 4³ = 64 |
| muscle force | 96 N | 9,216 N | x 64 x 1.5 ("very strong") |
| take-off thrust | 121 N | 11,616 N | x 64 x 1.5 |
| top speed | 9 m/s | 18 m/s | x √4 |
| bite reach | 0.73 m | 2.9 m | x 4 |

Against him (4.0e5 kg) a pack fox is 1/1000 of his mass (it was 1/225,000): close enough to matter in numbers.
Tactics (`mob` in spar-physics.js): the pack rings him at 13 m; with 5 or more foxes two have the turn at once; they
dart in and bite at a foot, and two bites on one side within 0.8 s put him **off balance** (stagger). A fox that is
hurt (a swat, a stamp, a slam, a hold) limps and retreats; a fox he charges breaks off. Each bite adds to his hurt;
at 0.6 he **backs off** for 8 s. When fewer than 2 foxes are left in the fight the pack **regroups** in the wood
(36 m out), heals, and comes back after 10 s when 3 are fit again: the glade is never empty. Crumble swats (a
sideways sweep, new), grabs, stamps and slams. No gore: hurt shows as a limp and retreat only.

Run, Node, 600 s, 60 Hz, deterministic:

| roster | bites | swats | stamps | grabs (held) | off balance | backs off | regroups | foxes in the fight, mean | his top hurt | fight model, ms a frame |
|---|---|---|---|---|---|---|---|---|---|---|
| 3 pack foxes (`crumble-3`) | 28 | 56 | 16 | 3 (1) | 0 | 0 | 8 | 1.9 | 0.56 | 0.06 |
| 7 pack foxes (`crumble`) | 47 | 56 | 16 | 6 (4) | 8 | 10 | 4 | 3.8 | 0.65 | 0.10 |

(Counts are label changes; a regroup lasts about 10 s and comes every 110 to 150 s.)

### The camera the person keeps

Cause: in #moglob the page calls the lent scene camera's `follow` every frame. The old follow set the eye absolutely
(a watcher 38 m out and 30 m up); OrbitControls' `start` event, which was to hand the camera to the person, never
fires because navigation.js owns the input. So every gesture was undone at the next frame.

Fix, in the shared code: `followRig` ([src/engine/cameras.js](../src/engine/cameras.js); [cameras-20261214.md](cameras-20261214.md)
section 5). A view frames only until the person moves the camera (`controls.personMoves`, counted by navigation.js
for every committed gesture and by the webmcp glide of the person's view); then a follow view carries the person's
framing with its subject and never sets the pose again. The encounter's views (sparring.js):

- **Low** (default): 22 m from him on the pack's side, 3.5 m up, looking up at his chest; while the pack regroups,
  30 m out on his other side and 6 m up, looking past him to the wood, so his size shows against the foxes and the
  trees.
- **Crumble**: follows him, 22 m out and 6 m up.
- **Fox n**: follows one fox, 9 m behind it, looking past it at him; a fox out by the wood is seen from the
  clearing's side. "Fox ›" goes to the next fox.
- **Free**: the rig does nothing.

All eyes stay inside the clearing (22 m from the middle). The clearing (`hole_m` 30) now has no tree of any wood in
it: the OSM wood at Ken Wood put trees 20 m from the middle, and the owner's "bush blobs" were the low eye inside a
crown (moglob.js passes the clearings to `placeTrees`, moglob-greens.js).

Things to do: a tap on a fox or Crumble follows it (navigation.js `tapFollow`, main.js); the long-press card has a
**Follow** button; the chips under the title are the view (Low, Crumble, Fox n, Free), "Fox ›", and "Call pack"
(during a regroup: `rally`) or "Restart" (in the fight: `restart`). They replace Spar and Grapple, which belong to the
two-fox bout. Agents: `steer_character` takes the pack (`redFox`, `silverFox`, `thirdFox`, `fox4` ... `fox7`; spar or
grapple) and `kenwoodCrumble` (stomp: a grab at the nearest fox); `list_characters` gives their real positions in the
page; `go_to` with `follows: fox5` or `follow=fox5` in a link chooses the follow view. No new URL key: the pack size
is in the event (`fox-fight.crumble-5`), the followed character in `follow=`.

### Captures (390 x 844, `?tier=ios-phone` and `lite`, Chromium headless shell, WebGPU on SwiftShader)

The owner's moment, before and after: the end of the fight, default camera.

![The aftermath, before and after](img/fox-pack-aftermath-before-after-20261215.jpg)

Before: Crumble seems to float, no ground line, two tree crowns fill the lower half (the eye was in one), the chips
are Spar and Grapple, the label says "Foxes gone". After: ground, the wood's trunks and the sky line, Crumble whole,
the pack resting in the wood behind him, "Pack regroups", and the chips Low, Fox ›, Call pack.

The views at the start, mid-fight (two foxes hurt, he backs off) and after the rally:

![Low, Crumble and fox views at start, mid-fight and after a rout](img/fox-pack-views-20261215.jpg)

### Cost

| | 3 foxes, 19 m Crumble (section 3) | 7 pack foxes, 12.7 m Crumble |
|---|---|---|
| Node, the scene alone (World, sparring.js), ms a 72 Hz frame, median / p95, 4 runs | 6.5 / 12.7, 5.0 / 10.2, 6.1 / 11.8, 4.7 / 9.6 | 9.1 / 16.8, 11.5 / 23.7 |
| the fight model alone (Node), ms a frame, median | 0.04 | 0.07 to 0.09 |
| page (software GPU), `updateWorld` ms, median | 30.1 | 24.6, 38.1, 43.8, 29.3 (four runs) |
| page, `workMs` (CPU of a frame), median | 40.6 | 30.6, 47.4, 54.3, 39.8 |

Seven full Gaussian-splat coats (5,644 strands each) first took the Node scene to 15 to 18 ms; in the encounter the
coats now use a quarter of the strands (the Lite count), which gives the numbers above: about 4 ms a frame more than
the 3-fox encounter. The page numbers are from SwiftShader on a shared machine and spread more than the difference;
GPU cost is not measured. On a Quest 3 (3 to 4 times slower CPU) the encounter would cost 30 to 45 ms of CPU a frame:
it is not for the headset yet.

### Still wrong

- The fox view can have Crumble's leg or a trunk in the near frame for a moment (after the rally, fox 1 view).
- A low eye 3.5 m over the height tiles shows, on some frames, a pale band at the bottom of the phone frame (the
  terrain mesh is 0.8 m under the height tiles here; at 2.2 m the band was larger).
- The edges of the SDF figures are coarse on the phone tier (half-resolution fields): section 3's look, not changed.
- Bramble's lane beside Crumble (street-bramble.js, 2.5 units out) was not changed for his new size.
- Not checked on a phone or a Quest; all captures are SwiftShader in a headless shell.

## 5. Silver fox 5: a held fox drawn many metres long, and a long press that gave Crumble (2026-12-15, night)

The owner played the encounter on an iPhone (Lite tier):
https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob?view=aerial&lon=-0.1645&lat=51.5733&range=7&heading=210&pitch=18&event=fox-fight.crumble
and wrote: "Bug in silver fox 5. I couldnt select it to dig into details- it just picks Crumble". The three
screenshots show fox 5 (silver) with a grey-blue tube many metres long from its body (the coat colour of the spine
sweep and a foreleg), across the low view's foreground and out of the fox view's frame, at "Swat", "Bite at the
right foot" and "Charge".

### The body: a hold read as a bite at the world origin

Evidence (Node, `World` + `sparring.js`, 7 pack foxes, 260 s, 60 Hz): the pose channels of every fox stay in a fox's
range until Crumble holds one. At 190.3 s fox 1 is `held`, `caught` 1, `grabPoint` (0, 0, 0), at 16 m from the
fox; its chest channel goes to x = 2.58 (a rest of 0.1). In the page (Lite, fast-forwarded 10 s at a time, fox 5
followed) fox 5 is the first fox held, at 80 s; its CPU program's longest sweep then is 7.6 m, 21.4 m at 91 s,
27.2 m at 111 s (the body frame; 4 times that drawn), and it never comes back. The same run with the fix: 0.7 m
at most.

Cause, in [src/worlds/spar-physics.js](../src/worlds/spar-physics.js) and [spar-body.js](../src/worlds/spar-body.js):

- The N-animal model (`createMelee`, the encounter) sets `caught = 1` on the fox Crumble holds but never sets its
  `grabPoint` (the duel's grapple does, `spar-grapple.js gripPose`). `sparPose` reads `grabPoint` as the point the
  held foreleg is pinned to (`localBite`, `heldForeleg`, the chest's lean) whenever `caught` is set: the default
  vector, the world origin (the clearing's middle), 10 to 20 m from the fox.
- `fling()` never set `caught` back to 0 (only a slip did), so a flung fox kept the hold's pose for the rest of
  the run: through "Swat", "Bite" and "Charge", as in the screenshots.
- `localBite` turned a world offset into the body's frame without dividing by the body's size: a pack fox is the
  sparring fox's field scaled 4 times, so even a right point would have been 4 times too far.

Why fox 5: the run is deterministic and fox 5 is the first fox Crumble holds in the default 7-fox run in the page;
any held fox did it (in the Node runs: fox 1 at 190 s, fox 2 of a 2-fox pack at 99 s). Not a coat variant, a
scale left out of one part, a soft link, a channel index offset or the Lite coat budget.

Fix (shared code, the model and the pose; no fox-specific branch): `hold()` sets the held foreleg's wrist as
`grabPoint` (in front of the shoulder on the held side, at the fox's size); `fling()` sets `caught` to 0; each
animal of the model carries `size` (`SPECIES[species].size`), and `localBite` divides by it and brings any point
further than 0.8 m (body metres; a neck and a foreleg) in to that reach, so a stale point can bend a fox but not
draw a limb metres long.

Test: [tests/fox-pack-anatomy.test.js](../tests/fox-pack-anatomy.test.js): packs of 1 to 12 foxes, 120 s each, red
and silver builds; every fox's pelvis, chest, neck, paws, wrists, elbows, hocks and knees stay within bounds, the
brush's six segments stay 0.089 m, and at least one fox is held in the runs; a held fox's `grabPoint` is within a
foreleg's reach and a flung fox is not `caught`. Before the fix: "2 foxes: fox 2 chest 11.14 m (limit 0.3)" and
"grabPoint 6.23 m from the held fox".

### The pick: the field under the finger at the end of the press won

Evidence (headless, the pre-fix build, a real touch by CDP on each fox in its fox view, with the encounter run on
0.55 s while the finger is down, as on a phone at full speed): 2 of 7 cards named the open ground behind the fox,
none offered Anatomy. Two causes, in [src/navigation.js](../src/navigation.js) and the foxes' providers:

- `holdPick` took the field under the finger when the long press completed (0.55 s after the touch began) and
  used the field seen at the touch's start only when nothing else was there. A pack fox darts at up to 18 m/s:
  by then the finger is on what was behind it (Crumble, who fills the frame behind the foxes in the low and fox
  views) or on another fox that ran between. The touch's start also took a near miss within 12 px (`SLOP`)
  before the field right under the finger, so a large character beside the finger could win.
- The foxes had no anatomy provider, so the card had no Anatomy button, and the Anatomy panel (the toolbar's
  button) could open only Crumble, the one provider of the encounter: "it just picks Crumble".

Not the causes: the foxes' fields are in the pick's targets (`fieldTargets` lists all seven), their boxes are
right at 4 times (`pickAt` on fox 5's body names fox 5), the pick does not prefer the largest character, Crumble's
box does not cover them, and the follow view's subject is not left out.

Fix: the touch's start takes the field right under the finger (2 px) before a near miss (12 px); at the long press,
a different field under the finger now does not replace the one pressed (the same field gives its point now; a
building nearer than the pressed field still wins, as before). Each fox registers an anatomy provider
(`sparring.js`, [src/worlds/fox-anatomy.js](../src/worlds/fox-anatomy.js)): "Fox 5 · silver", its bones (spine,
neck, skull, each leg's three segments, the brush's six) and joints (elbow, carpus, stifle, hock; limits approximate)
from the pose channels and the field's rest points, in the body's frame (the sparring fox's metres; `extra.size` 4
and `shoulder_m` 1.6 for a pack fox). The card: name, distance, **Follow**, **Anatomy**. Also: the card opens
under the finger that held, and Chromium sent the lift of that finger to the button under it as a click (the
Anatomy panel opened by itself in the check); a card button now acts only on a press that began on it, or a key.

Check: `node scripts/pick-foxes-browser.mjs [--dist <built app>] [--shots <dir>]` (390 x 844, `?tier=lite`, WebGPU
on SwiftShader): for each of the seven foxes, from the low view and from its fox view, a point of the fox that the
pick sees in front, a real touch held there while the fight runs on 0.55 s; the touch's start must have seen that
fox (else up to three presses); the card must read "Fox n · red|silver" with Follow and Anatomy. Result
(2026-12-15): all passed.

| fox | low view: card | fox view: card |
|---|---|---|
| 1 | Fox 1 · red, 30 m, Follow, Anatomy | Fox 1 · red, 11 m, Follow, Anatomy |
| 2 | Fox 2 · silver, 22 m, Follow, Anatomy | Fox 2 · silver, 11 m, Follow, Anatomy |
| 3 | Fox 3 · red, 31 m, Follow, Anatomy | Fox 3 · red, 11 m, Follow, Anatomy |
| 4 | Fox 4 · red, 25 m, Follow, Anatomy | Fox 4 · red, 9 m, Follow, Anatomy |
| 5 | Fox 5 · silver, 20 m, Follow, Anatomy | Fox 5 · silver, 9 m, Follow, Anatomy |
| 6 | Fox 6 · red, 18 m, Follow, Anatomy | Fox 6 · red, 5 m, Follow, Anatomy |
| 7 | Fox 7 · red, 53 m, Follow, Anatomy | Fox 7 · red, 11 m, Follow, Anatomy |

Also passed: no panel opened by the lifted finger; over 90 s of the fight the longest part of any fox was a
spine of 0.36 m (body metres; limit 0.6); no page errors. Two earlier runs of the check, before the press kept
the touch's start (the field at the end of the press won), gave Crumble for fox 6 in the low view and fox 5 for
fox 3 in the fox view. The check holds a touch for 3 s, not 0.55 s: running the fight on 0.55 s takes the page
seconds here, and the start of a press is kept for 4 hold times.

### Captures (390 x 844, Lite, headless Chromium, WebGPU on SwiftShader)

![Fox 5 before and after, and its card](img/fox5-pole-before-after-20261215.jpg)

Left: before, fox 5's view at 82 s, after Crumble held and flung it (the long pale body across the frame, as on the
owner's phone). Middle: after, the same moment of the same run. Right: the long press on fox 5 in its view.

### Still wrong

- The pose's other inputs are world-metre quantities too (`speed` for the gait and the paws' catch-up speed,
  `velocity` in `pivotStep`, `position.y` for the soft tissue): for a pack fox they are 4 times too large in the
  body's frame. They are bounded, so they do not stretch a fox, but its gait and tissue are not scaled by
  similarity. Not changed here.
- In the fast-forwarded run the fox view once had fox 5's rump filling the lower half of the frame (the eye eases
  after the fox; a 10 s jump of the fight left it 3 m behind). Not seen in the checks at the encounter's own pace;
  the eye's distance to a fox that runs at it is not bounded.
- The crowd's fault ("a crowd long-press shows the largest near person, not the pressed one") has another cause:
  the crowd has one provider, and `crowdAnatomy` (src/engine/characters/body.js) chooses the near person largest
  on the screen; the hit's fleet instance (the person pressed) is not passed to it. Not fixed here (that file is
  being changed by the people's motion work); the way: map `hit.instance` of the near fleet to the person in that
  slot and let the provider take it.
- Not checked on a phone.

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
