# One platform for Codex and Claude Code

2026-12-22. Owner direction: separate demo pages add technical debt and split the work. All visible work goes into the one platform, from Codex and from Claude Code.

## The rule
1. The platform is the Lucid Goose app: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/ (source `lucidleangoose/src/`, WebGPU).
2. New work that a person can see is a world, a view, a layer or an actor in the app. No new page under `docs/studies/`, no new renderer, light, camera, gesture code or control panel.
3. The study pages are frozen. They get corrections of faults only. When the app can do the same thing, the page becomes a redirect to the app link (the address stays, the code stays in git history). Nothing is deleted without the owner's agreement.
4. Reusable code lives in `src/engine/`. A world in `src/worlds/` only puts parts together. `src/` must stop importing from `docs/studies/`: move the shared part to `src/engine/` when you touch it, and let the old page import it from there.
5. One owner for each part (below). Another agent reads it, imports it, and asks for a change through this file or a commit message; it does not make a second copy.

## One Ana
Today there are at least three: the solved body of `rummage/` (17 or 34 links, 62 muscles and more, learned skills) in five study pages with WebGL and a skin on the CPU; the scan with an arm model in `#orchard`; the runner of `picture-house/run.html`. The target is one actor.

| Part | Place | State today | Owner |
|---|---|---|---|
| Body, muscles, senses, learned skills | `rummage/` (Rust), one WebAssembly file for all tasks, loaded by `src/engine/ana/` | five files, one for each page | Claude Code |
| Actor: `state` in, buffers out; no page, no DOM | `src/engine/ana/actor.js` | live with the task `push` | Claude Code |
| Skin of the body and clothes on the GPU | `src/engine/ana/` (WGSL), from `docs/studies/rummage/figure.js`, `twist.js`, `hands/hand-skin.js` | `person.js`, `skin.js`: WGSL, 0.0002 mm from the CPU version | Claude Code |
| Face muscles, expressions, reflexes | `src/engine/ana/face/`, from `docs/studies/faces/` | already shared with the orchard | Claude Code |
| Head picture (WGSL), hair (WGSL) | `src/worlds/orchard-head.js`; `docs/studies/faces/hair-gpu.js` | the orchard has the head; the new hair is not in it | Codex: head pass and lights; Claude Code: skin colour, hair |
| Layers: clothes, skin, fat, muscle, bone | `src/engine/characters/` | in work (`wip/body-layers`) | Claude Code |
| Camera and gestures | `src/navigation.js`, `src/engine/nav-rules.js` (skill `camera-gestures`) | shared limits | both, through the skill |
| Scenes, lights, shadows, retained layers, fast SDF, orchard | `src/worlds/`, `src/engine/fixed-layer.js` | live | Codex |

## One world for her skills: `#ana`
`#ana?do=dance|bin|push|hands|face` and `layers=...`, built with `atlasWorld` and `src/worlds/atlas.js` as `#orchard` is. One body, one light, one camera; `do` changes the task, the things round her and the few controls of that task. The body goes on when the task changes.

Actor interface (first version; change it here first):

```js
const ana = await createAna({ device, format, frame, asset, make }, { task: 'push', phone, calm })   // the helpers of atlas.js
await ana.change('dance', options)   // another task: loads its solver and network; ana.state is then the new task
ana.advance(dt)                 // physics, reflexes, network, face
ana.state                       // links (place and rotation), muscle activation, contacts, senses, task signals
ana.express({ zygomaticusMajor: .75 })   // muscle activation of the face, added to the reflexes
ana.layers.set('skin', false)
ana.pose({ eye, rt, up, fw, f }, width, height); ana.shadow(cmd); ana.render(pass)   // pass: depth32float, 'greater', 4 samples
ana.pivot('face' | 'body')      // for the camera
```

The orchard, Titan market and London can then use the same actor. Update of 2026-12-23: the owner asked the people side to bring `#orchard` up to date now; see "The orchard gets the shared Ana".

## Every layer of a person is a compositor node
Owner direction, 2026-12-22: every layer of a body is its own node in the compositor, so that it can be filtered and changed: organs, skin, tattoos, wounds, jewellery, underwear, shirts, outer clothes, shoes, coats and things that a person carries. Compositing in layers also helps against a doll-like look.

The compositor exists (`src/engine/compositor.js`, `docs/compositor-20261215.md`). Its `layers` node has only `skin` and `anatomy` for a character. It gets one node for each layer:

| Group | Layers, from the inside | State of the data (22:25 UTC) |
|---|---|---|
| Inside | bones, joints and discs, sinew, organs (brain, heart, lungs, liver, stomach, bowel, kidneys and the rest), blood vessels, nerves | bones, discs, tendons: `wip/body-layers`. Organs, vessels, nerves: none |
| Flesh | muscles, fat | `wip/body-layers`; soft tissue solver in work |
| Surface | skin, wounds, tattoos, face hair, hair, eyes | skin, hair, eyes: live on the study pages. Wounds, tattoos: none |
| Worn | jewellery, underwear, shirt, trousers, outer clothes, shoes, coat | shirt, trousers and shoes are one mesh now and must be separated; underwear: `wip/body-layers`; jewellery, coat: none |
| Carried | items in the hands, on the back | core and fruit exist as objects of their tasks |

Rules:
1. A layer is a node `part` with a figure (`figure: 'ana'`) and a layer name. Nodes after it change only that layer: show, clear, colour, light, outline, cut plane, push outwards, glow, blur. A `join` node puts the layers together in depth order.
2. Every pixel knows its layer (a layer number beside colour and depth). Changes of colour, clearness, cut and outline then cost no extra pass. A layer gets its own colour and depth picture only when a node needs its neighbours (blur, glow), and only inside the pass budget of the device.
3. The normal picture uses the same nodes. This is where the doll look is repaired: soft light through skin, contact shadow of hair and lids on skin, wet edges of the eyes, soft hair edges, skin and cloth with different glow and grain.
4. The state is in the link (`comp=`) and in the tools for agents, as for the other nodes. A missing layer says "no data", it is never faked by another one.
5. A person is dressed by default. In a shipped app, underwear stays when skin is shown (see "Shipped or in development"). Presentation as in an anatomy atlas or a life class.

### State of the layers in `#ana` (23 December, 02:30 UTC)
Tested in software WebGPU only. No time was measured on a real GPU or a phone.
- **Work:** show, clear, colour, light, outline, cut, push, glow and blur of one layer; the list of layers (`panel=person`); the finish node; shirt, belt, trousers, shoes, hair and head leave the shadow when they are away; the paint of the parting follows the colour and clearness of the hair; the scalp is plain when the hair is away; the items in her hands (ball, cup, core) are the layer `carried`.
- **Looks for a person:** `portrait` and `portrait-dusk`. The finish on `#ana` uses them for the looks `day`, `morning` and `dusk` (`route.finishes.looks`). The curve `person` is the one of `src/engine/ana/light.js`, so the lit cheek stays under white and keeps its hue. An unchanged finish node keeps the present picture. Pictures: [looks](people-body/ana/looks-for-a-person.jpg), [carried](people-body/ana/carried-layer.jpg), [one layer](people-body/ana/one-layer-colour.jpg).
- **For Codex:** a world on the atlas path can declare `route.finishes = { near, far, looks }`. Then `field-gpu.js` gives it a linear target in `route.light` when the finish node has work. Worlds without it, such as `#orchard`, do not change.
- **Limits:** the shadow of a layer is there or not there (limit 60 % solid). Bones, joints and sinew share one shadow. The shadow of the hair starts 50 mm behind the hair, because the volume of the hair already shades the skin near it. Hair and eyes do not take `push`.
- **No data in the app:** body under the clothes, underwear, fat, muscles, bones, joints, sinew, all organs, vessels, nerves, wounds, tattoos, outer clothes, coat. The table has no row for uterus and ovaries. A clay form made from the clothed mesh was tried and rejected: it read as a grey overall with a torn collar.

### What real garments need
Now each garment is a part of one skin-tight mesh. It has a number for each triangle, but no inside, no cloth behind another cloth and nothing under it. For real garments:
1. **A body under them.** From build E on this is her own skin with plain underwear ([sdf-body.md](people-body/sdf-body.md)). Without it a garment has nothing to lie on and "shirt away" leaves a gap.
2. **One closed mesh or field for each garment**, in this order: shirt, trousers, belt, shoes, then the coat. Each goes on under its neighbour: the shirt tail 150 mm into the trousers, the trousers under the belt, the shaft of the shoe under the hem.
3. **Pattern pieces with seams** (shirt: two fronts, back, yoke, two sleeves, collar and stand, two cuffs, button band; trousers: two fronts, two backs, waistband, fly, pockets). Our own pattern in millimetres, so no outside data and no licence question.
4. **Thickness at every edge:** 0.3 mm cloth, 2 to 3 layers at hem, collar, cuff and band, and a rolled edge that shows at 0.4 m.
5. **Drape:** one offline cloth solve on the form in the rest pose; then in motion a fitted deformation, and cloth physics only for free parts (shirt tail, collar points, hem, coat).
6. **Contact between layers:** a rest distance for each pair (body to shirt 2 mm, shirt to trousers 1 mm, coat to shirt 5 mm), so that no cloth comes through another.
7. **Weave** for each cloth, in the coordinates of its pattern piece, so that the threads turn with the cut.
8. **Budget:** measure on the phone tier before a second garment goes in. A first estimate of 6,000 to 10,000 triangles for each garment is not measured.
9. **Test:** each garment alone, and each pair, at 0.4 m and 4 m, from front, side and back, in push, dance, bin and hands.
Not started. Decisions for the owner: the cut of the first shirt, and whether the coat comes before the trousers.

## Lowest quality for people and clothes
Owner decision, 2026-12-22: the drawn "silk" outfit of `scripts/heath-wardrobe.mjs` is not acceptable and must not be used.
- Do not put the drawn outfits of `scripts/heath-wardrobe.mjs` (and its coat, tailor, layer files) on a person in the app or on a page of Ana: flat colour, tube sleeves, thick outlines, ribbon collars.
- A garment needs: real cut and seams, folds that follow the body, cloth with thickness at every edge, a weave or grain that shows at 0.4 m, and cloth physics or a fitted deformation. Sources: photographed or scanned cloth with a clear licence, or a simulated pattern.
- Look at each garment at 0.4 m and 4 m, from front, side and back, before it goes to `master`. If it looks like a cartoon, do not publish it; "no data" in the layer list is better.
- The outfits are still in the older picture-house and street studies. They go away when those people move to the app.

## Ana becomes a signed distance field
The owner asked on 2026-12-22 why Ana is a mesh and not an SDF. State on that day: the visible skin, face, clothes, bones and muscles of Ana are triangle meshes, the hair is strands, the simulation has capsules and muscle lines. SDF views of people exist only as coarse shapes (`reflex-bind.js`, `heath-screen.mjs`).

Target: each layer (section above) is a distance field in the rest pose, and the meshes are only its source.
1. **Fields.** Each closed layer mesh becomes a narrow band of bricks: about 1 mm on head and hands, 2 to 2.5 mm on the body. Clothes can be an offset of the skin with folds, a coat an offset of the shirt.
2. **Movement.** The tetrahedra round bone, muscle, fat and skin (soft tissue solver) carry the fields. A ray that enters a tetrahedron goes by one linear map into the rest pose and marches there. The face uses a thin shell of tetrahedra, moved by its 25 muscle pairs.
3. **What this gives and a mesh does not:** cut planes and wounds at any place, soft unions of skin and lids, exact thickness for light through ears and nose, contact shade, clothes that keep a distance from the skin, the same distance for contact of hair, hands and carried things.
4. **Proof before change:** the mesh stays until the field is as good at 0.4 m and 4 m and the time for a frame on the phone tier is measured. The first proof is head and neck: skin, skull and the space between them. Codex supplies the fast march (bricks, skipping, reuse); the person layers use its interface, not a second renderer.
5. The app may keep a mesh made from the field for far figures and shadow maps.

## Order
1. `#ana?do=push` with the solved body, clothes, face and hair in WebGPU: the smallest complete slice. Compare pictures and frame time with the study page.
2. `do=dance` (sound in, beat display), `do=bin`, `do=hands`, `do=face`. After each: its study page becomes a redirect.
3. Layers and tissue.
4. One WebAssembly file for all tasks.
5. The orchard's fruit as a learned task of the same body.

A step is finished when the app link works at phone size with touch, the browser test of the app covers it, and the old page redirects.

## State of `#ana` (2026-12-22)
Step 1 is in the app: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#ana?do=push (`&view=face` opens at her face). Dance, first version: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#ana?do=dance . Hands: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#ana?do=hands

| File | Contents |
|---|---|
| `src/worlds/ana.js` | floor, passes, camera places, taps, the followed pivot |
| `src/engine/ana/actor.js` | the interface above; the eyes look at the viewer when no task moves them |
| `src/engine/ana/push.js` | the task: WebAssembly in, links and muscles out |
| `src/engine/ana/dance.js`, `sound.js`, `ring.js` | the task dance: network, her ears, the band, file or microphone, the ring that lights on her beat |
| `src/engine/ana/hands.js`, `things.js` | the task hands: both hands with all joints (body 3), eight poses, a ball or a cup in the hands. `person.wear` changes the mesh to the real hands |
| `src/engine/ana/face.js` | the task face (button Moods): expressions as muscle activation, sliders for the state of the body, a startle |
| `src/engine/ana/speak.js`, `speech-mouth.js` | the task speak: a typed text with the voice of `geckopeach/`, loaded from the site while the page runs, no copy; lips and jaw follow it. Record: `docs/ana-speaks-20261224.md` of the repository |
| `src/engine/ana/bin.js` | the task bin: the bin, the apple core, balls of paper, her practised network |
| `scripts/ana-live.mjs` | opens every task in a build or on the live site and reads the state text. Run it on `app` before a push and on the live address after it |
| `src/ana-controls.js` | the panel: a task gives its own `actions` and `settings` |
| `src/engine/ana/person.js`, `skin.js`, `textures.js` | buffers, pipelines and WGSL of body, clothes, face, eyes, teeth, lashes; `hair-gpu.js` draws the strands |
| `src/engine/ana/light.js` | bind group 0: view, sun, sky, one shadow map of 2048 points |
| `src/engine/ana/files.js` | addresses of the data files. The study modules ask `docs/studies/faces/where.js` for an address, so page and app use the same module |
| `scripts/check-ana-wgsl.mjs` | compiles the shaders of Ana in some seconds, without a build |
| `scripts/ana-browser.mjs` | browser test at 390 x 780 with touch, WebGPU in software |

- One copy of each module: the app imports `head.js`, `body.js`, `figure.js`, `hair-gpu.js` from `docs/studies/`. `vite.config.js` maps their three.js file to the one of the app and removes the version marks. They move to `src/engine/ana/` with the redirects.
- The look of Ana is the one in `docs/people-body/look-of-people.md`, "Ana: the target look". `lookOf` in `head.js` gives its colours to both renderers.
- Why not `src/worlds/orchard-head.js`: its pass is tied to the light, the scan and the posture of the orchard. Nothing of the orchard is changed. A later step can give the orchard this head.
- Data (about 3.9 MB with the body) is fetched, not packed. `Lucid-Goose.html` finds it only beside the app.
- `faces/` stays a page: single muscles, skin controls, lights and the drawn muscles are not in the app. `rummage/ana.html` stays a page: her chances, what her eyes see, her inner sense and her body state are not in the app.
- `hands/` stays a page: the app does not yet have its touch map, muscle and bone views, sliders for groups of muscles and joint angles. `dance/` stays a page: muscle colours and the learned style list are not in the app.
- `ana-push/` stays a page: the app does not yet have its senses panel and the muscle colours.

### Start look, screen fit and frame cost (2026-12-23)
- **Layers button (24 December):** the stack icon opens the list of her layers; "Scene" in that list opens the layers of the scene. The two circles always open the compositor board. In a world without a person the stack icon opens the scene layers, as before.
- **Address:** `do=` follows the task. An unknown task opens Balance and says so.
- **Speed (2026-12-23, live in c4698feb):** rules for the frame rate, tests in `tests/ana-speed.test.js`. The controller of the picture size, the comparison of two builds and the causes: skill `frame-rate`.
  - The list of layers builds nothing when it opens. Shaders are made when a finger goes down on a row, if there is spare time (`spareTime`), or by the change itself. The stored forms of skin and underwear and their shaders load with the first garment that goes away (`planOf`, `bodyForm`).
  - A figure with the values of the start gives no layered picture (`changedFigures`, `changesPicture`), so "Dressed" goes back to the short path on phones, tablets, headsets (`SMALL_TIERS` in `governor.js`) and in Lite.
  - An opaque sheet from side to side over the bottom of the picture: the passes draw only the rows above it (`route.cover`). Not for a picture that somebody keeps, a headset, the editor, or a layer with a picture of its own.
  - When the list closes, it stays in sight until the first whole picture is there, at most 0.7 s (`.leaving` in `person-panel.css`, `ana-controls.js`). Before, a strip in the colour of the wall showed for one or two pictures. A device that needs more than about 0.3 s for a picture can still show it.
  - The eyes follow the viewer all the time. Since the change of 12:23 each small turn of the eyes also made the skin of the face again (1.0 ms on the server) and sent all its points (462,016 bytes). Now the skin is made only when muscles, jaw or lids moved (`skinWatch`), and only blocks of points that moved are sent (`changedPoints`).
- **Start look:** desktops start with the whole portrait look (layers, a pass after the scene, light through the skin). Phones, tablets and headsets, and Lite, start with *portrait light*: the same colours, drawn on the direct path (`route.simple`, `F.params.z` in the frame uniform). `plain` is the old picture, for comparison only. When a layer changes on a phone the layer path starts with the same colours: the lit cheek changes by 0.02 %.
- **Screen fit:** `ana-controls.js` measures what lies over the middle of the screen (button bar, task buttons, open layer list). `route.refit` in `src/worlds/ana.js` keeps the whole body in the free part. Face and hands move only for an open sheet. The beat display is below the bar at the left, the Lite notice below the bar at the right.
- **Hair:** the outer 30 % of the strands and all short strands have light at each pixel and a soft edge. The inner ones are opaque with light at the vertices. Hair is about 58 % of the frame in the face view and 25 to 33 % in the whole view. Sorting the strands gave no gain. Phones and headsets have no hair shadow.
- **Frame cost, software WebGPU at 390 x 780, face view, 20 rounds in turn (lowest / first quarter / middle, ms):** portrait with the old hair 6375 / 9279 / 10972; portrait with the new hair 5421 / 7518 / 8658; portrait light with the new hair 4446 / 6113 / 7220; plain with the old hair 6517 / 7620 / 9851. The machine was busy. A real phone or headset is not measured.

### What goes with what when layers are away (2026-12-23)
The list of layers has the groups Worn and Body (and Carried, when she holds something). Clothes are never part of the body. A layer without data has no row.
The button "Layers" stands in Ana's bar in each task and opens the list; the icon at the top does the same. "Node board" in the list opens the nodes, one for each layer with data. A node that changes nothing is not in the address. Each row says how the layer is made: mesh, strands, distance field (stored distances, drawn by rays) or distance functions. Bones, organs and the plain suit are distance fields. Hands and clothes are meshes.
Organs (`ana-organs.bin`, `ana-tissue.bin`) are hidden at the start and load when a person asks for them. Their shapes are ours and their sizes are not checked. While layers load, the picture says "Loading the layers".
The group "SDF" is first in the list. "Body: distance field" takes the clothes away and cuts her body by a plane (side, front or height, with a slider): blue in the body, violet outside it, a line each 5 mm, white on the skin. The distances come from the bricks of `ana-skin.bin`, which keep them only near the surface; the dark middle has no numbers. The underwear is cut by the same plane. "Head: distance functions" draws head and neck from formulas; "Head: a colour for each part" shows skull, brow, cheeks, nose, lips, jaw, ears and neck. In the address: `skin:qs50` (side, 50 %; `form:qs50` of older addresses is left out), `skin:f1`, `skin:f1_1`. The view `trunk` goes near for the organs.
"Edit SDF" in the same group opens the shared node editor (the one of the dragon, the fox and the gull) on her head: `docs/people-body/head-tree.md`. "Muscles" is a quick view of its own; a muscle is not drawn below a covering that is on.
Build D of 2026-12-23: fitted clothes (`docs/people-body/garments.md`), hair with waves, one skin for the neck, tissue that fades out when the solver is late (before, in build C, belly and thigh could stand 25 mm out for a moment). Muscles show only when the skin and all clothes are off.
Build D is live since 2026-12-23, 58b3063d. The clothes mesh comes finished from `ana-clothes-mesh.bin` (`docs/people-body/clothes-mesh.md`). Time of a picture against the build before it (c4698feb), software GPU on a busy machine: whole body 1.04 to 1.05, face 1.03, hands 1.05 to 1.06. The fitted clothes cover 5.9 % more points of the picture; this explains a part.
Build E is live since 2026-12-23, 21:12 UTC, 89b7d0da: her complete body with skin and a fat layer, no plain suit, underwear as a garment as any other in a development build. Time of a picture against build D, dressed, software GPU: 0.99 for the whole body and for the face. New downloads, only when skin or underwear is drawn for the first time: `ana-skin.bin` 1.13 MB, `ana-underwear.bin` 0.49 MB. Not tested: a real phone, Safari.
Known faults of build E: the toes run together (work on `wip/feet`); it is not measured yet if the two hands are mirror images; a faint line at the lower forearm; single dark points on the chest; with the arms straight up the shoulder muscles fold.

Build F is on `master` since 2026-12-23, 22:47 UTC, e710979a. New against build E: shoulders, back, armpits and ankles of the form corrected; toes apart; small forms and marks of the skin; one skin tone for face and body; a rested face; hanging hands that mirror each other (mean difference 1.0 mm). Muscles, fat, measures and clothes mesh are calculated from the same form. Time of a picture against build E, dressed, software GPU: 1.00 for the whole body, 1.01 for the face. The first try of the face was 1.07, because the marks of the skin were also calculated on the neck; they end below it now. The dressing check passed (19 of 19). Not tested: a real phone or headset.
Known faults of build F: a dark pinch at the left corner of the mouth; a line under the eyes; the parting of the hair is a dotted light line (corrected on `wip/ana-hair-next`, not merged); single pixels of holes at the edges of the skin (8 of about 300,000 in the test views). The places of the neck discs in `ana-chest.json` are from the form before (up to 15 mm off), so the skin of the neck breathes about a slightly wrong centre; corrected on `wip/body-real`.

Build G is on `master` since 2026-12-24, 00:38 UTC, a00a6a35. New against build F: a very light resting smile (the dark pinch at the mouth came from too much pull, not from the groove of the face model); new parting and outline of the hair; ten finger nails as form (`nails.js`); no line at the wrist (`wrist.js`); redder skin in place of grey between the knuckles; the numbers of the breathing chest made again. All tests ran before the build: 1,795, none failed, 21 skipped (20 without a stated reason in the log, one needs a table of another branch). Dressing check 19 of 19. Time against build F, software GPU, 7 rounds: whole figure 1.00; face 0.77 (medians 3530 and 3389 ms, so the ratio is noisy: read it as "not slower"). No test on a real phone.

Known faults of build G: when she lies on her right side, too many light hairs lie on her ear (7,658 of a million points, limit 3,000; seen in the CPU picture only), because the groom takes its roots from the face mesh and the mouth correction arranged the locks again, and the hair checks were scripts that the release did not run; two or three hairs make a loop under the left jaw in the side view; the forearm ends in a ragged edge inside the rolled sleeve, seen from the front in the task "hands"; a small hole in the belt, left of the buckle; short hairs at the forehead have a green tone; the eyebrows are patchy at their outer ends; a line under the eyes.
A lesson from this release: one rule stood in two places. `shipped.js` was changed, but `peel()` in `person-panel.js` had its own exception for the underwear, so the button "Skin" did not follow. The check of the built app found it, the Node tests did not. Run `scripts/ana-dressed-check.mjs` on each build in which a rule for a layer changes.
Build H, 2026-12-24. New against build G:
- The front of her bare feet is drawn. In builds F and G it was missing on the live page, because the place and size of the box of the feet were not sent to the GPU. Checks since then: `scripts/ana-feet-check.mjs` on the built app, and a test with a false device.
- Live toes: "Edit toes" in the group "SDF" opens the shared node editor at her feet. A changed number makes only the near blocks again (`docs/people-body/feet.md`, "Live foot"). New view: `view=feet`.
- Hair: the roots do not move with the expression or with the form of the face; the outer end of the brows is thin and light; the short hairs are less olive; the hair checks run with `npm test` (`docs/people-body/hair.md`).

Known faults of build H: the groom of the hair still stops the page for about 0.6 s at the start; a light band of single hairs in front of the right ear; the shadow on the floor and the bones do not follow an edited toe; the forearm ends in a ragged edge inside the rolled sleeve; a small hole in the belt left of the buckle.

Build J, 2026-12-24. New against build I:
- Pick apples (`#ana?do=pick&place=orchard`): Ana finds an apple, holds it and pulls it off with her muscles. The orchard is a place of the page of Ana: grown trees (`docs/orchard-trees.md`), grass, basket, sky, the light of the place on her skin, hair and clothes. `#orchard` opens it. The files of the old orchard page stay in the source until the owner decides; their removal is ready on `wip/orchard-old-away`.
- Records: `docs/people-body/orchard-pick.md`, and the times against the studio in the same folder.

Known faults of build J: she misses about one apple in five, nearly always the one at her right side; the final test of this skill is not done; the longest single picture while the camera turns can take twice the time of the studio; a thick branch very near the camera is cut by a straight line; the collar stands away behind her neck when she looks down.

Build I, 2026-12-24. New against build H:
- Dance: a network that learned to step (stage 13, seed 1). In 240 new songs she did not fall, and she stays upright; the network before it stood bent to one side by 13 degrees on average. Her face has a light smile while she is sure of the beat (`dance-face.js`), and her hands take forms (`dance-hands.js`). Record: `docs/people-body/dance.md`.
- The toenails can be seen.

Known faults of build I: her knees stay a little too bent (22 to 24 degrees, limit 22); the steps are small; in some music she needs 15 s or more to find the beat; the tall style has a low seat; a short dark line at the right corner of the mouth when she smiles; folds under the eyes when her chin is down.

Known faults of build D, both older than it: a wrong dark blue triangle in the trousers at the inner right thigh, only in a wide step; two holes of one point and some dark points at the edge in the plain suit, back of the right thigh. The step of one cell in an empty brick (`suit-body.js`) did not remove these. Both are corrected in the source after build D, in no build yet, and checked in Node only: `docs/people-body/garments.md`, "Faults".
A change of the form of the head must wait for its shaders: `prepare()` makes them, `show()` changes the form. A picture that fails stops the page (`player.suspended`). Test before each release: `node scripts/ana-editor-taps.mjs app` (both ways to the head from distance functions, and a tap on every row of the list). Two more checks of the built app, by numbers and without a picture of the body: `node scripts/ana-dressed-check.mjs app` (dressed at the start, the rule for the underwear by the list, the address and the agent tools, no plain suit, no double sign in a shader; its expected values follow `src/engine/shipped.js`, so change both together) and `node scripts/ana-dance-check.mjs app` (first picture with head and feet, 10 s of a fixed song, 5 s without music, one push). Two builds with the same dancer write the same `dance.json`.
Until build D her body stood in a plain suit (`src/engine/ana/suit-body.js`) where clothes were away. On 23 December 2026 the owner decided that nobody needs it. From build E on it is out of the list, the quick views, the picture and the files of the app; her own skin fills the place and gives the shadow. She wears real clothes, or none: the underwear is a garment as any other, and only a shipped app fixes it (`DRESSED`). If a file of her body does not load, her clothes stay on. Old addresses that name the suit open without it. Pictures: `docs/people-body/ana/layer-isolation-suit.jpg` (software WebGPU; before the repair of the ankle in the shoe).
Rules in `src/engine/person-layers.js` (`resolveFigure`, `needsForm`), tested for all 128 combinations in `tests/person-isolation.test.js`. Pictures: `docs/people-body/ana/layer-isolation.jpg`.
- Cuffs and collar are part of the shirt, hems part of the trousers. The belt goes with the trousers. Hair, brows and lashes go with the skin. Eyes, mouth and jewellery go when both skin and bones are away. A person can still ask for one of them alone.
- Her skin stands where clothes or shoes are away, with toes. Under a garment that shows it is drawn 30 mm deeper, so that it does not come through.
- The shadow is that of the visible layers. A partly clear layer lets the same share of the light through. Exceptions: hair is all or nothing (limit 0.5), and phones and headsets have no hair shadow.
- On cloth and form the half shadow is at least 14 points of the shadow map (25 mm) wide. Before, the shadow of her fingertips on the thigh looked like a stain.

### Two ways to the field (22 December, 23:30 UTC)
The owner corrected the sentence "Spheres and smooth unions cannot give this face", accepted that some layers such as hair are special, and asked to continue the move to SDF and to show the layers soon. The sentence was wrong: Inigo Quilez's "Selfie Girl" (2020) is a whole animated face from distance functions, smooth unions and small displacements.
- **Analytic head** (branch `wip/sdf-head`): a list of parameters, fitted to the present face. Few bytes, sharp at each distance, and the muscles move the parameters. Method only: the code of complete Shadertoy scenes is not free to copy.
- **Stored field** (branch `wip/body-layers`): bricks of the present layers, carried by tetrahedra. Good for shapes that have no short formula: bones, muscles, folded cloth.
- Both give the same thing to the compositor: colour, depth and layer number for each layer. Compare them by error in mm, time, bytes and by eye, and keep the better one for each layer.
- Special layers: hair (strands), lashes and brows.

### The body without clothes: a life drawing standard (23 December)
Owner direction: a complete body at the level of a life drawing class is necessary; anything sexual is out; the work must be realistic and respectful.
- **Aim:** one complete adult body with natural form and proportion: weight, folds, asymmetry, hair and skin, as in a life class or a classical sculpture. The figure study shows it without underwear. The rule in the layer code that always adds underwear applies only to a shipped app.
- **Limits:** neutral standing, sitting and reaching poses; even light; whole figure or parts that teach form; nothing sexual in pose, camera, text or motion; form at the level of a sculpture, no explicit genital detail. An invented person, never a copy.
- **First condition:** face, hair and body must read as an adult of 33 without doubt, in clay, before any bare figure is made. Until then: underwear, clay parts, muscle and bone. An earlier version looked too young, so this is a real gate and not a form.
- **Place:** a named study that a person opens on purpose. The normal app starts dressed.
- **Source:** our own SDF body, fitted and shaped in this repository.

### Ana is 33, and her body is complete without clothes (23 December)
Owner direction: Ana must read as an adult with no doubt at all, so her target age is 33, with hair and clothes of a woman in her late 20s to mid-30s. Several bodies will be made, combined and changed, so no garment may be part of a body. The inside is wrapped in one volume of tetrahedra, after the method of Houdini 21.

The rules, the order of the layers, the earlier attempts with tetrahedra and their numbers are in the skill [person-bodies](../skills/person-bodies/SKILL.md). Target girths: [adult-measurements.md](people-body/adult-measurements.md).

### For Codex: one orchard check is older than Ana's eyes (2026-12-23)
`scripts/orchard-browser.mjs`, line 92 (the eyes turn inward when she grips), fails with the present Ana. Her pupils now stand 0.07 rad
outward each, 0.14 rad together, because the line of sight does not pass through the middle of the pupil. An apple at 0.6 m needs only
about 0.10 rad inward. So the check must first take away the 0.14 rad. The people side did not edit the check; the orchard files are yours.

### Shipped or in development (23 December)
Owner direction, 2026-12-23: the rule that underwear is always drawn with skin is for a shipped app. A shipped app is a site for users: production, early access, alpha or beta. Until then the app has one user, the owner, who develops it, and fixed underwear slows the work on the body.
- **Setting:** the environment variable `SHIPPED=1` when the app is built (`SHIPPED=1 npm run build`). `scripts/offline.mjs` reads the same `vite.config.js`, so set it for that command too. Not set, or 0: development. The value is fixed in the build; no address and no button can change it.
- **Code:** `src/engine/shipped.js` exports `SHIPPED`. Every rule that is only for users asks this file.
- **Uses now:** underwear with skin or fat (`person-layers.js`), the locked row in the layer list (`person-panel.js`), the warnings on the node board (`compositor.js`). These use `DRESSED`, which is the same as `SHIPPED`. For a few hours of 23 December the agents also locked it on every built page of the development site; that was not the owner's rule, cost about half a day with the other stops, and is out again. Do not add it back. The rule holds for each operation and each way in (list, address, tools), not only for the switch: `withGarment()`; check of a build made with `SHIPPED=1`: `scripts/ana-dressed-check.mjs`.
- **The same in both:** the app starts dressed; the life drawing standard above; adults only without clothes, by age and by measured proportions of the result; children and teenagers always clothed; no committed picture of the bare body before the forms pass.
- **Note:** the development build on GitHub Pages has a public address. The owner knows this and has decided that the lock stays off there. Before anybody is invited to it as a user, build it with `SHIPPED=1`.

### The orchard gets the shared Ana (2026-12-23)

The owner asked for an update of the orchard: the newest Ana with her hair, body, looks, behaviours and better clothes, and trees from a growth model in place of the present ones. The people side (Claude Code) does this work. **For Codex:** please do not edit `src/worlds/orchard*.js`, `src/engine/orchard*.js` and `scripts/orchard-browser.mjs` until this section says that it is finished. The Thames, Titan, the fast march and `src/engine/fixed-layer.js` stay yours.

| Part | Branch | State |
|---|---|---|
| Place and task apart: `#ana?do=pick&place=orchard`; every task of Ana works in the orchard; `#orchard` opens it when it is at least as good | `wip/orchard-place` | started |
| Learned picking: she finds the apple with her own eyes and pulls it off; physics decides | `wip/orchard-pick` | practice runs; not approved yet |
| Apple trees from a growth model: boughs that arch under the fruit, spurs, leaves in rosettes, three levels of detail | `wip/orchard-trees` | started |
| Clothes for the orchard: washed shirt with rolled sleeves, jeans, flat boots | `wip/clothes-orchard` | started |
| Her body and face | `wip/body-real` | shoulders, back and armpits corrected; face next |

Rules: one light and one shadow map for her and the trees. A frame in the orchard costs at most 1.15 times the present `#orchard`, and the studio stays as fast as it is. The old arm model, the scan and the old head pass of the orchard go away in one separate commit, after the new scene is live. The basket is scenery until she has learned to put an apple into it.

## Studio light (2026-12-24)
Three lamps in `src/engine/ana/light.js` (`STUDIO`): the main lamp (`SUN`, with the shadow), a weak cool lamp from the other side (`FILL`), and one high behind her (`RIM`) for the edge of hair, shoulders and arms. The room light is about 20 % lower than before. All three go round with the viewer. The rim has no shadow map, so the floor does not get it. A place without `rim` (the orchard) has no such lamp.
