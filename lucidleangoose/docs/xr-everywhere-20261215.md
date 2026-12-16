# VR in every view (2026-12-15)

Owner, 2026-12-15, verbatim: "Make sure all views have webxr vr switch to try."

Status: **nothing in this document ran on a real headset.** Every result below comes from a stand-in WebXR session
in headless Chromium with software WebGPU (SwiftShader). Links to try on a Quest are at the end.

## 1. What changed

- **One VR control.** The toolbar's VR button (`#world-xr`, `src/xr-ui.js`) is the one control for every world and
  view. Its states are pure functions in `src/engine/xr-control.js` (`vrButton`, `xrReason`; tests in
  `tests/xr-control.test.js`). WebXR is detected once, when the page starts:
  - no `navigator.xr` (no WebXR, or the page is not on https): the button is **hidden**, and the "i" panel (Sources
    and credits) has a **VR** line with the reason;
  - `navigator.xr` exists but `isSessionSupported('immersive-vr')` is false (a desktop Chrome with no headset): the
    button is **shown and disabled**, with the reason as its title and in the "i" panel;
  - a headset browser: shown and enabled in every view once a scene (or a page that can hand over to one) is there.
  Before this change the button was hidden when `isSessionSupported` said no, hidden in the Rookstorm duel, disabled
  on the multiverse map opened by its link, and covered (not reachable) by the map, the Lucid gallery and the node
  studio.
- **Pages that cover the toolbar get a copy of the same button** (`addVRButton`, `[data-vr]`): the multiverse map's
  header (`.mv-vr`), the Lucid gallery's header (`.lucid-vr`) and the node studio's header (`.ne-vr`). `refresh()`
  keeps each copy's state; a tap runs the same `start()`. It is not a second VR path.
- **Over a page, VR closes the page and opens the headset's scene list** (X menu): the map, the gallery or the
  studio closes (`overlay.leave()` in `main.js`), the scene behind it is shown, and the scene list is open at the
  start, so the person picks a place in the headset. That list is the map in VR.
- **The map with no scene behind it** (the `#multiverse` link opened directly): `enterWorldXR` now asks for the
  session first, inside the tap (WebXR needs the user activation), then loads the default scene, Squibb
  (`#dragon`), through `ui.openWorld` (`xr-ui.js` `FIRST`). With no stage yet, the presentation path is chosen from
  `wantsXRAdapter()` (the stage that starts asks for an `xrCompatible` adapter exactly then, `field-gpu.js`), so the
  XRGPUBinding path is kept where it is detected.
- **The Rookstorm duel** keeps its own VR button in the battle panel (`#rook-xr`, the duel's own rig); the toolbar
  button now shows there too and starts the same duel VR (`rook.prepareVR()`).

## 2. Comfort in stereo

Before: in stereo with the default setting ("Stereo motion: Follow the scene camera") the XR origin followed the
scene camera on every scene frame, so flights, tour glides, follow cameras and auto-rotation moved the world round a
person who stood still, in steps at the scene rate (docs/quest3-vr-findings-20261214.md, section 2). The right
stick turned smoothly.

Now (`src/engine/world-xr.js`; numbers in `xr-control.js` `COMFORT`):

| motion | Follow the scene camera (default) | Fixed place (setting) |
|---|---|---|
| right stick left/right | snap turn, 30 degrees a flick, short blink | same (unchanged) |
| right stick up/down | zoom step a flick, short blink | same (unchanged) |
| left stick | smooth move over the ground (the shared navigation's `xrMove`); the origin goes with it, with a **vignette** (edges darkened to 40 %) while the stick moves | one step a flick, blink (unchanged) |
| scene camera moves by itself (a flight, an agent's `go_to`, a tour stop, a follow camera) | **no continuous motion**: when the camera has been still for 250 ms, or every 2 s while it keeps moving, the view fades (150 ms dark blink) to the camera's new place, re-centred with its scale. Drifts under 0.25 m are ignored | the origin stays; it moves on a stick, B, a stick press, a scene change, or a tour stop (A) |
| a headset camera cut (`xr.blink()`, the shared flight system: a flight in a headset is a jump) | the same fade, at once | `snapOrigin()` (unchanged) |
| the orbit's auto-rotation (`#orbit`) | paused in stereo, restored on the screen view or on exit | same |

The stationary screen (the default start view on a headset, Settings: VR start view, Automatic) is unchanged: the
scene moves inside a still, world-locked panel, which is the comfortable way to watch a cinematic camera.

The vignette is in both presentation paths: the WebGPU layer's eye pass (`xr-gpu-layer.js`, uniform `d.y`) and the
copy path's blit (`rook-present.js`, uniform `vignette`). Its cost is one `smoothstep` per layer pixel. Untested on a
Quest; the [docs] basis is Meta's comfort guidance (vendored `hz-immersive-designer` skill).

Not changed: the deferred stereo model (scene pairs slower than the display, rotation-only reprojection). A smooth
left-stick move still shows the scene's position in steps at the scene rate; the vignette lowers the vection, it
does not remove the steps. Positional reprojection is option 3 in docs/quest3-vr-findings-20261214.md.

## 3. What each kind of view does in XR

The rig (`rook-xr.js` `centerScene`) puts the scene camera's target 3.8 m in front of the person: `units` = camera
to target distance / 3.8 world units a metre. That one rule gives every view a sane default scale:

| view | in XR |
|---|---|
| pocket worlds (`#dragon`, `#donkey`, `#loris`, `#rig`), Lucid artworks (`#lucid/...`) | the subject 3.8 m away, life-size or a table model by its size; horizon +Y |
| geo worlds on a globe (`#moglob` street and aerial, placed scenes, Earth -1, `#titancity`) | the floor on the ground: the rig levels to the camera's up (the body normal); the sky from the head's place (`world.updateSky`) |
| planetary scale (`#titancity?place=saturn`, `rings`, `orbit`) | the same rule makes the view a model: the Saturn system with its target 3.8 m away; the depth range is `XR_DEPTH` scaled by `units` |
| rooms (`#titancity?place=cold_tap`) | as a street view; the room's door view is the start |
| the multiverse map (`#multiverse`) | the map closes; the scene behind it (or Squibb) shows with the scene list open |
| the Lucid gallery (`#lucid`), the node studio (`#nodes`) | the page closes; the scene behind it shows with the scene list open; the studio's applied edits stay |
| compositor outputs (`comp=`) | the insets and panels are not drawn in XR (`compositor-view.js`); the headset gets the main camera with the main output's finish (`stage.xrFinish`) |
| `#expedition` (being retired) | the stationary screen always (its own renderer), A next stop |
| Rookstorm duel | the duel's own rig and HUD (`createDuelView`) |

## 4. The route inventory

Check: `scripts/xr-everywhere-browser.mjs`. For each route it opens the page in headless Chromium with a stand-in
`navigator.xr` (isSessionSupported, requestSession, a session with Touch controllers, a stand-in `XRGPUBinding`
whose layer is a real WebGPU texture array), finds the VR control a person can see and reach
(`document.elementFromPoint` at its centre; Playwright's tap), enters VR, renders XR frames until three scene
submissions, sends a right-stick flick and a left-stick push, and leaves. Then two pages without a headset: no
`navigator.xr` (button hidden, the reason in the "i" panel) and no immersive-vr (button shown, disabled, reason as
its title).

    npx vite build --outDir <dir>                    # never commit app/
    SITE_ROOT=<dir> node scripts/xr-everywhere-browser.mjs             # the headset's default: the screen view
    SITE_ROOT=<dir> STEREO=1 node scripts/xr-everywhere-browser.mjs    # stereo: rig, comfort, vignette
    ONLY=multiverse,dragon ... · OUT=rows.json ... · INVENTORY=1 (record, no assertions) · COPY=1 (copy path)

The copy path (XRWebGLLayer) cannot run in this container's browser: in Chromium 1243 with SwiftShader the WebGL
context and the WebGPU device are lost together at the first XR frame, on master before this change too
(`scripts/xr-tour-browser.mjs` fails the same way). The check uses the WebGPU layer path by default.

Result of the stereo run (`STEREO=1`, WebGPU layer path, 2026-12-16; the container restarted during the run; see section 4a). "scene submissions" counts `stage.render` calls into
the headset surface; the eye images are 120 px (a stand-in layer of 160 px, 75 %). The before column: the special
views were run on a build of master before the change (`INVENTORY=1`); the five first worlds were run on master
too; the other worlds were not run on master (the load average of 20-70 made one route take 1-4 minutes), and the
code before the change gave them the same enabled toolbar button.

| route | before: a VR control a person can reach | after: control | after: entered, XR frames, exit (stereo) | s |
|---|---|---|---|---|
| `#dragon` | yes (run on master: #world-xr, entered, 5 submissions) | #world-xr | yes, 12 scene submissions, gpu, exit closed | 66 |
| `#donkey` | yes (run on master: #world-xr, entered, 5 submissions) | #world-xr | yes, 10 scene submissions, gpu, exit closed | 6 |
| `#loris` | yes (run on master: #world-xr, entered, 5 submissions) | #world-xr | yes, 12 scene submissions, gpu, exit closed | 27 |
| `#rig` | yes (run on master: #world-xr, entered, 5 submissions) | #world-xr | yes, 12 scene submissions, gpu, exit closed | 100 |
| `#titan` | yes (run on master: #world-xr, entered, 5 submissions) | #world-xr | yes, 12 scene submissions, gpu, exit closed | 102 |
| `#frontier` | not run; by the code: the toolbar button, enabled | #world-xr | yes, 12 scene submissions, gpu, exit closed | 75 |
| `#drift` | not run; by the code: the toolbar button, enabled | #world-xr | yes, 12 scene submissions, gpu, exit closed | 47 |
| `#splats` | not run; by the code: the toolbar button, enabled | #world-xr | yes, 10 scene submissions, gpu, exit closed | 26 |
| `#london` | not run; by the code: the toolbar button, enabled | #world-xr | yes, 12 scene submissions, gpu, exit closed | 182 |
| `#london?view=pier&time=night` | not run; by the code: the toolbar button, enabled | #world-xr | yes, 12 scene submissions, gpu, exit closed | 188 |
| `#patrol` | not run; by the code: the toolbar button, enabled | #world-xr | yes, 12 scene submissions, gpu, exit closed | 196 |
| `#fox` | not run; by the code: the toolbar button, enabled | #world-xr | yes, 12 scene submissions, gpu, exit closed | 121 |
| `#gull` | not run; by the code: the toolbar button, enabled | #world-xr | yes, 12 scene submissions, gpu, exit closed | 109 |
| `#crumble` | not run; by the code: the toolbar button, enabled | #world-xr | yes, 12 scene submissions, gpu, exit closed | 163 |
| `#crumble?view=bramble` | not run; by the code: the toolbar button, enabled | #world-xr | yes, 12 scene submissions, gpu, exit closed | 123 |
| `#rookstorm` | yes (#rook-xr) | #rook-xr | yes, 12 scene submissions, gpu, exit closed | 107 |
| `#rookstorm?watch` | not run; by the code: the toolbar button, enabled | #world-xr | yes, 12 scene submissions, gpu, exit closed | 80 |
| `#moglob` | not run; by the code: the toolbar button, enabled | #world-xr | yes, 12 scene submissions, gpu, exit closed | 178 |
| `#moglob?view=aerial` | not run; by the code: the toolbar button, enabled | #world-xr | yes, 12 scene submissions, gpu, exit closed | 169 |
| `#moglob?view=aerial&lon=-0.03756&lat=51.49499&range=40&heading=200&pitch=10` | not run; by the code: the toolbar button, enabled | #world-xr | yes, 12 scene submissions, gpu, exit closed | 116 |
| `#moglob?view=aerial&lon=-0.1645&lat=51.5733&range=7&heading=210&pitch=18` | not run; by the code: the toolbar button, enabled | #world-xr | yes, 10 scene submissions, gpu, exit closed | 137 |
| `#moglob?view=aerial&point=-35.45,157.8,257.35&range=80&heading=350&pitch=8&vars=ready_for_wizards:true` | not run; by the code: the toolbar button, enabled | #world-xr | yes, 12 scene submissions, gpu, exit closed | 157 |
| `#moglob?view=aerial&lon=-0.019498&lat=51.504902&range=420&heading=200&pitch=25` | not run; by the code: the toolbar button, enabled | #world-xr | yes, 12 scene submissions, gpu, exit closed | 210 |
| `#moglob?view=aerial&lon=15.211&lat=38.7937&range=260&heading=160&pitch=35` | not run; by the code: the toolbar button, enabled | #world-xr | yes, 12 scene submissions, gpu, exit closed | 76 |
| `#moglob?view=aerial&lon=-0.03612&lat=51.49526&range=12&heading=200&pitch=25` | not run; by the code: the toolbar button, enabled | #world-xr | yes, 12 scene submissions, gpu, exit closed | 79 |
| `#moglob?view=aerial&body=earth-1&lon=0.0195&lat=51.5049&range=900&heading=110&pitch=25` | not run; by the code: the toolbar button, enabled | #world-xr | yes, 12 scene submissions, gpu, exit closed | 267 |
| `#moglob?comp=main@person.vz:3.pixel:4~minimap@person.top` | not run; by the code: the toolbar button, enabled | #world-xr | yes, 12 scene submissions, gpu, exit closed | 184 |
| `#dragon?comp=pixel` | not run; by the code: the toolbar button, enabled | #world-xr | yes, 10 scene submissions, gpu, exit closed | 26 |
| `#titancity` | not run; by the code: the toolbar button, enabled | #world-xr | yes, 12 scene submissions, gpu, exit closed | 206 |
| `#titancity?place=market_1` | not run; by the code: the toolbar button, enabled | #world-xr | yes, 12 scene submissions, gpu, exit closed | 157 |
| `#titancity?place=cold_tap` | not run; by the code: the toolbar button, enabled | #world-xr | yes, 12 scene submissions, gpu, exit closed | 163 |
| `#titancity?place=aerial` | not run; by the code: the toolbar button, enabled | #world-xr | yes, 10 scene submissions, gpu, exit closed | 82 |
| `#titancity?place=orbit` | not run; by the code: the toolbar button, enabled | #world-xr | yes, 8 scene submissions, gpu, exit closed | 26 |
| `#titancity?place=saturn` | not run; by the code: the toolbar button, enabled | #world-xr | yes, 12 scene submissions, gpu, exit closed | 21 |
| `#titancity?place=rings` | not run; by the code: the toolbar button, enabled | #world-xr | yes, 12 scene submissions, gpu, exit closed | 46 |
| `#expedition` | not run | `#titan-city #vr` (the shell's own bar; it clicks #world-xr) | yes, 1 city frame on the screen view (the city draws its own surface), exit closed; after the city reports running | 37 |
| `#multiverse` | no: button covered by [object SVGAnimatedString] | .mv-vr | yes, 12 scene submissions, gpu, exit closed | 182 |
| `#lucid` | no: button covered by BUTTON | .lucid-vr | yes, 12 scene submissions, gpu, exit closed (smoke run) | 368 |

| `#lucid/ablation/whale-parametric-v3` | not run; by the code: the toolbar button, enabled | #world-xr | yes, 12 scene submissions, gpu, exit closed | 15 |
| `#lucid/nature/sunflower` | not run; by the code: the toolbar button, enabled | #world-xr | yes, 10 scene submissions, gpu, exit closed | 8 |
| `#nodes` | no: button covered by ne-side | .ne-vr | yes, 8 scene submissions, gpu, exit closed | 4 |

Since 2026-12-16 (docs/multiverse-20261215.md section 0h) the wizard battle and Squibb's home of fire are on Earth -1;
their rows in the table above were measured on Earth 1, before the move. Their links now:
`#moglob?view=aerial&lon=0.020109&lat=51.502598&height=157.8&body=earth-1&range=80&heading=10&pitch=8&vars=ready_for_wizards:true`
and `#moglob?view=aerial&lon=-15.211&lat=38.7937&body=earth-1&range=260&heading=200&pitch=35`.

Totals: 41 routes. Before the change, 3 had no VR control a person could reach (the map, the gallery and the node
studio: the toolbar button was under the page), and a desktop browser with WebXR but no headset showed no button
and no reason. After: 41 of 41 routes entered VR, rendered XR frames, took a
right-stick flick and a left-stick push, and left with the session closed and no page errors.

No headset, two pages (`NOXR=1`): with no `navigator.xr` the button is hidden and the "i" panel says "This browser has
no WebXR (navigator.xr) ..."; with `navigator.xr` and no immersive-vr the button is shown, disabled, with the title
"VR not available: This browser has WebXR but reports no immersive-vr headset ...".

### 4a. The run and the restart

The container restarted at about 00:20 UTC on 2026-12-16, during the stereo run, after 37 rows; the gallery row came
from the smoke run before it, and the last four routes and the two no-headset pages were run again after the
restart (same build). `#expedition` needed the check to wait for the city's renderer (`lucidGoose.titan.status`),
as `xr-tour-browser.mjs` does.


## 4b. The one-tap headset test after the change

`HEADSET=1 XRGPU=1 CHROMIUM=/opt/pw-browsers/chromium SITE_ROOT=<dist> node scripts/xr-tour-browser.mjs`, 2026-12-16
01:23 UTC, load average about 70 on 4 cores. The test ran all six steps, left VR by itself and wrote its report
(`path gpu (XRGPUBinding detected)`, 90 Hz of 72/90, half-resolution fields on the quest tier):

    1 dragon 1100 168x168 90 8 0 13.9/13.9,13.9 1 3 | 1432/1503 705/768 134/150 549/619 24.2/28.0 | 9.5/21.6 - | 6 16k
    2 dragon 1440 168x168 90 5 0 13.9/13.9,13.9 1 0 | 1566/1665 756/813 140/164 593/648 29.2/33.9 | 14.1/31.0 - | 6 16k
    3 patrol 1100 168x168 90 0 0 -/-,- 0 0 | - - - - - | - - | - -
    4 patrol 1440 168x168 90 0 0 -/-,- 0 0 | 8456/8456 4694/4694 4692/4692 - - | 158/158 - | 31 468k
    5 london 1100 168x168 90 0 0 -/-,- 0 0 | - 7071/7071 7071/7071 - - | - - | - -
    6 london 1440 168x168 90 0 0 -/-,- 0 0 | 10239/10239 5289/5289 5289/5289 - - | 39.8/39.8 - | 46 390k

The script then failed only on its "no page errors" assertion: five `Failed to load resource: net::ERR_FAILED`
lines, files the local stand-in site does not have (other hosts' data). The `patrol` and `london` steps got 0 or 1
scene frames in their 10 s at this load, so their numbers mean nothing; not compared with a master build at the same
time (docs/bench-20261214.md, section 7: compare only builds run together). On a Quest: not run.

## 5. On the Quest (not tried)

Live after the owner's rebuild of `app/`:

- the map, then VR (the scene list opens in the headset):
  https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#multiverse
- Moglob street, then Y for stereo, a left-stick walk (vignette), a flick of the right stick (snap turn):
  https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob
- the fox fight placed scene:
  https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob?view=aerial&lon=-0.1645&lat=51.5733&range=7&heading=210&pitch=18
- Drift City, A for the next stop (a fade, not a flight):
  https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?place=market_1
- Saturn at planetary scale:
  https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?place=saturn
- a Lucid artwork: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#lucid/nature/sunflower
- the node studio's VR button: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#nodes
- the headset test (must still work): https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/?bench=headset#dragon

What to report: does the VR button show in each, does the snap turn and the fade feel right, is the vignette too
strong (0.6 at the edge), and does anything judder that did not before.
