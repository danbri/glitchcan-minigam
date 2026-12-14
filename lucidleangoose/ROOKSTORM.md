# Rookstorm

[Play Rookstorm](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/?v=26#rookstorm) in a WebGPU browser. You are Frost, the blue wizard. Ember rises through the roof of Bank East and waits for your opening cast. Each duel is against a single scripted opponent. Sound begins on the first cast or when you enter VR. The **speaker** beside playback toggles all spell and bird sounds. [Hear a six-second stereo sample](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/rookstorm-charge.mp3).

## Building a storm

Hold **Cast** or the trigger for 2½ seconds at normal speed. The birds form three tilted loops above and around your roof. Look for the glow moving from cluster to cluster. The rumble rises, electrical arcs bridge the loops, and the pulses accelerate from 1.8 to 4.5 beats per second. You can hold at full charge. Releasing sends the flock across the gap in a succession of waves, with a burst of air followed by the birds’ calls. The rival's flock signals its own wind-up in its colours.

An unboosted tap deals about 21 damage on the first roof. A fully charged throw deals 34 and crosses the opening gap in about 1.17 seconds. You can still get a quick boost with an upward flick or a physical swing. If you use a keyboard, focus **Cast** and hold Space or Enter.

## Quest controllers

Every scene offers VR on supported headsets. Press **X** to pause and open the scene list. Move the left stick to browse, press **A** to visit, or press **X** to return to your duel. **Y** switches between first-person stereo and a stationary screen. Click the right stick to recenter. Switching the display mode keeps the duel. Leaving the world ends the current fight and keeps captured towers.

Hold **A** on the right Touch controller to gather birds, then release to cast at the rival. Press **B** to raise a ward, including while charging. After the duel, press **A** again to continue. The same keys work on a keyboard, and standard gamepads use buttons 0 and 1.

- In an ordinary 2D browser tab, tap the tower counter between the health bars to see whether the browser exposes a controller. A tab can only read buttons that the browser passes through.
- If the headset keeps A and B for itself, choose **Play on a flat screen in VR** in that menu. Or open [the flat-screen link](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/?v=26&screen=1#rookstorm) and select **2D VR**. Face forward when entering. A stationary screen shows both wizards and the familiar rooftop camera. This mode uses a WebXR session for direct access to the Touch buttons. Trigger and grip also work. Use the headset's system menu to leave.
- In the ordinary **VR** view, A and B are available alongside the motion controls. A aims at the rival automatically. A trigger throw uses your hand's direction and follow-through.

If gamepad input starts a silent duel, tap the speaker once. Some browsers require a click to begin audio.

## Casting with your hands

Open the link directly in a headset browser with WebGPU and immersive WebXR. Face your comfortable throwing direction and choose **VR**. This sets your initial heading. You can play seated or standing. Stay in place and use a small wrist motion.

1. Point either controller at the rival. Hold its trigger to gather the flock around your wand. Pull back a little. The ring marks the expected impact and turns red if your aim is wide.
2. Swing forward and release. Pull distance, hold time, wand speed and direction shape the throw. You can also use a quick trigger tap for a lighter cast.
3. Follow through with the same controller to bend the flock during the first 72% of its flight. The release sets a limit on how far you can turn.
4. When the incoming flock is close, briefly squeeze a grip or press the second trigger while holding the first. A ward lasts 1.38 seconds and recharges 2.65 seconds after activation. Haptics signal casting, wards and incoming impacts on supported controllers.
5. After the result, pull the trigger again to continue. Your new roof faces the next opponent. The headset's system menu can end VR and return you to the same duel on screen.

The headset displays both health bars, your towers, casting cues and delivered stereo frames per second. When tracking is lost, the duel pauses and a held charge is cancelled.

## Playing on a screen

Tap **Cast** for a quick aimed throw. A straight release is enough after a full hold. Drag sideways before releasing to adjust aim. Tap **Ward** when the incoming cue appears. The camera button cycles through both roofs, each individual wizard and an overhead shot. Drag the scene to orbit or pinch to zoom. Each wizard and each flock has its own Layers switch.

Tap the tower counter between the health bars for the route and controls. Choose **Replay** on a captured roof to face its wizard again. Choose **Face** on the first unclaimed roof to resume your campaign. Switching duels starts a fresh round. You can also [watch the original automatic duel](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/?v=26#rookstorm?watch) and use **Clash** to synchronise both casts. Selecting **Scenes → Rookstorm** returns to play.

## Winning towers

Start on Bank West. Each victory keeps your old towers and unlocks a new base. Each additional tower contributes **8 maximum health and 2 damage per hit**. Some roofs are lower than the last one. The bonus grows on every new capture. A defeat costs no towers. Progress is stored in this browser's local storage. Replaying after the final win keeps all eight roofs and the seven upgrades.

| Rival | Roof to claim | Mapped height | Casting style |
| --- | --- | ---: | --- |
| Ember | Bank East | 153 m | Low arc with a long wind-up |
| Amethyst | Wardian East | 184 m | High arc and short wards |
| Verdigris | Wardian West | 168 m | Wide sweep and uneven pace |
| Thorn | Westferry | 140 m | Low and fast |
| Sol | Middle Dock | 143 m | Highest arc |
| Tempest | Newfoundland | 219 m | Strongest sideways sweep |
| Eclipse | Landmark Pinnacle | 234 m | Short warning and long wards |

The roof locations and heights come from the Docklands map. Some names are descriptive. Figures and birds are deliberately oversized for readability across these distances. Only the active rival is built. All seven share a skinned rig with different headpieces, costumes, colours, timing, paths and defences. The skyline, sky reflections and night lighting share the Docklands renderer. Street-level foliage, small fittings and the additional planar water pass are omitted at this height.

## How the duel runs

The controller and touch paths feed the same simulation in `src/worlds/rook-duel.js`. It calculates a trajectory, aim assistance, target distance and ward timing for the flock as a whole. A throw can miss or be deflected. Damage is resolved once per cast. The showpiece flight paths in Watch mode live separately in `rook-flight.js`.

The stereo renderer uses the headset's two off-axis projection matrices and a common tracked origin. One simulation tick serves both eyes. The second eye reuses the bird state and computes visibility for its own view. VR uses lighter effects. Stereo starts at up to 75% of each requested eye dimension, capped at 1,100 pixels per side. Sustained low rates on Quest can reduce that by a fifth. The world, lighting and flocks render in WebGPU. A small WebGL pass copies the finished image to the browser's XRWebGLLayer. If the browser rejects a canvas transfer, the game retries inside the same session using asynchronous pixel transfers, capped at 704 pixels per side. This can add latency. The flat screen renders the duel once at 1024 × 576 on either transfer path. On Quest, the app updates the projected screen or corrects the latest stereo pair for head rotation on every tracked XR callback, including while the next scene render is busy. A large turn can still reveal a dark edge until the next pair arrives.

If the display stays blank, [force buffered presentation](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/?v=26&xr=buffer#rookstorm) and choose **VR**. After exiting, **Settings → Copy performance report** includes the last transfer method and any XR error. The report stays on your device until you share it.

The CPU updates 96 moving guides. A 3 KiB guide buffer carries their centres, velocities and impact cues to WebGPU. Each workgroup keeps a local neighbourhood of 32 birds. On each step the birds steer using their neighbours’ positions and velocities and a moving guide. They bank, glide, flap at independent rates and steer around both wizards. The controller choreographs the overall attack and return paths. Groups do not solve collisions between every pair of birds.

| Work per frame | Full | Lite |
| --- | ---: | ---: |
| Groups per caster | 48 | 16 |
| Birds across both flocks | 3,072 | 1,024 |
| Samples per bird, including self | 32 | 16 |
| Indirect bird draws | 3 | 3 |
| Extra draws while charging | 2 | 2 |

The compute pass culls by the camera frustum and projected size. It places the remaining birds into three buffers within a single allocation. Far silhouettes cost 6 triangles apiece, medium birds cost 30, and close birds cost 250. Nominal transitions are near 9.5 and 38 rendered pixels of wingspan. Per-bird variation staggers the switches. Lite favours coarser detail and slightly larger individual birds. Each tier interpolates the same twelve wing poses. Draw counts stay on the GPU during playback.

The GPU selects individual luminous birds after visibility and detail checks and compacts them for a single additive draw. In a second draw, both wizards share one dynamic mesh of arcs and fading trails. Its samples follow the same curve as the flight guides. Stereo uses a shared head position for close fades. The pulse clock drives light, pitch, stereo movement and crackle. The motion is in `src/worlds/rook-charge.js`, the trails in `rook-arcs.js` and the sustained sound in `rook-pressure.js`.

## Sound and source

See `src/engine/world-xr.js` for the shared headset session, `src/engine/rook-xr.js` for the duel camera and controls, `rook-gestures.js` for throwing, steering and drawing in `src/engine/gpu-rooks.js`, bodies in `rook-wizard.js` and `rook-model.js`, and the wards and shots in `rookstorm.js` under `src/worlds/`. The [source](https://github.com/danbri/glitchcan-minigam/tree/master/lucidleangoose) and the [offline viewer](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/Lucid-Goose.html) include the [recordings and credits](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/wildlife/audio/ROOKS.md). Both recordings are from North American corvids. The mix uses the projected centres of the flocks for stereo movement.

Run `npm test`, `npm run build` and `npm run test:rook` in the extracted source. The last command runs a Chromium WebGPU test using local files, samples the three draw counts, verifies touch controls, toggles Lite and checks that recorded audio plays. It measures scene behaviour on the test adapter, without estimating the frame rate on your phone.


Run `npm run test:rook-xr` for a simulated headset session in Chromium. This exercises the real GPU presentation path, compares the stereo images with the framebuffer and tests controller input, tracking loss and exit. It cannot establish comfort, haptic feel or performance on a physical headset.
