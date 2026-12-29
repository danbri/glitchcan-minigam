# Holosuite

[Open the standalone preview](https://danbri.github.io/glitchcan-minigam/ana-preview/holosuite/). Use HTTPS or localhost with WebGPU enabled. The startup image comes from the actual room. Wait for the WebGPU indicator and live measurements before judging motion. Software adapters and reduced-motion browsers start paused. Software shader compilation can take several minutes.

## Try a trial

1. Choose **Motion → Study → Chair squat**. Drag to orbit and use the wheel or pinch to zoom. Shift-drag or drag with two fingers to pan. Use the camera menu for a close view. Press F to frame the whole body.
2. Press Space to pause or play, and period to advance one 60 Hz frame. The physics clock runs at 240 Hz for the default body. P applies the selected impulse. R restarts the trial and removes the spheres.
3. Open **Anatomy → Explode layers**. All three views use one paused pose. Change the separation and orbit to check alignment. The room props and weather overlays disappear while inspecting. Reassemble to return to the previous layer mix.
4. Try **Room → Generate hill walk**, change the wind bearing, or send a gust. The three floor patterns change the markings. The hill course also changes the physical support surface. **Body** lets you change strength and recovery, relax the muscles and load the right boot. A boot change restarts the trial.
5. Under **Objects**, add fixed and movable spheres. Compare the same launch impulse on a light and a heavy sphere. Raise the water to 40 cm. A fully submerged 20 cm radius sphere displaces about 33.5 kg of water. Try 6 kg and 60 kg.
6. **Capture** saves a PNG of the rendered view. O toggles automatic orbit. G toggles floor markings.

## What is simulated

Holosuite opens one instance of the existing Ana world with a new site. The room has no pose driver or private body geometry. Motion choices change the shared studio motor's intent. A push or wind load enters through the external impulse input. Clinical accuracy and successful completion of a drill are not guaranteed. The trace samples mean activation of 72 body paths. Speed is the magnitude of total linear momentum divided by mass.

Explode renders the same actor through three compositor configurations, shifts the camera for each and resolves overlap by reversed depth. It does not disassemble the mechanical body or create three independently simulated bodies. The SDF-derived surfaces and existing presentation assets retain the limitations of the shared renderer.

The prop kernel runs on WebGPU. Up to eight spheres use inverse mass, ground and pair impulses, air drag, submerged spherical-cap buoyancy and water drag. The floor and the kernel use the same terrain samples as Ana. The water plane has visual ripples. The water forces act on spheres only. Body-to-prop contact, swimming and fluid flow are outside this version. The room uses a bulk wind load, with no skin pressure model.

## Build and check

Run from the lucidleangoose directory with the project's dependencies and generated Ana assets installed.

```sh
npm run dev
# Open /holosuite.html
SHIPPED=1 npm run build:holosuite -- --outDir /tmp/holosuite
node --test --test-isolation=none tests/{holosuite,ana-places,ana-speed,person-layers}.test.js
node scripts/holosuite-props.mjs
node scripts/holosuite-check.mjs /tmp/holosuite /tmp/holosuite-captures
```

The browser check uses Playwright Chromium with SwiftShader. Set CHROMIUM to override /usr/bin/chromium. The preview uses holosuite.html as index.html and its relative assets under ana-preview/holosuite/. Keep the main app and existing preview routes independent.


## Preview provenance

The isolated Pages build in 617c18935 was built from 288015573 with the experimental 60-link body, 82 axes and 150 muscle paths. The entry point on master reads topology from the installed shared engine. At integration that engine has 58 links, 80 axes and 146 paths. Keep the Body panel accurate when those change.

The larger engine change remains separate pending resolution of two CPU reference test regressions. The running test crossed a wrist stop and the recovery test reached phase 6 instead of the expected supported seat in phase 4. The existing Bin lift test also failed on the previous master. Holosuite exercises the unified WebGPU motor, with no Bin or Orchard activity. The room tests cover interface behaviour and prop mechanics, not successful running or recovery.
