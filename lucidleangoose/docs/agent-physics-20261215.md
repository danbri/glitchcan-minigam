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
| foxes with each other | yes (spar-physics.js, 2 foxes) | see section 2 |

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
