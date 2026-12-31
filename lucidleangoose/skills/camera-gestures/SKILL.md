---
name: camera-gestures
description: The one camera and touch definition for every 3D view of Lucid Goose (lucidleangoose/) - the gesture table (one finger turns, two fingers slide, pinch zooms, twist turns, tap, double tap to centre, mouse, trackpad, keys), its limits and speeds in one file (src/engine/nav-rules.js), and the two implementations that use it - navigation.js for places (Moglob, Docklands, worlds) and docs/studies/faces/orbit.js for pages with one figure (Ana at the bin, push, dance, hands, faces). Use when a page needs a camera, when a gesture feels wrong, when the owner asks to change how a view moves, or before you write any pointer, wheel or key code for a 3D view.
---

# Camera gestures

For Ana read [Ana and Holosuite](../ana-holosuite/SKILL.md) first. Every Holosuite shortcut needs a phone control. Reframe in the unobscured viewport and test touch gestures with the panel open and closed.

Owner, 2026-12-22: "We need a single camera / touch screen paradigm. Classic moglob ie docklands worked ok enough. Get a
definition into a skill plus code and we can refine it centrally". Before that: "We need to be able to move face into
centre, pivot, zoom, slide etc."

**Do not write pointer code in a page.** Use one of the two implementations. To change a limit or a speed, change
[`nav-rules.js`](../../src/engine/nav-rules.js). To change what a gesture does, change this table and both implementations.

## The table

| Input | Action |
|---|---|
| One finger, left button | Turn and tilt about the pivot. The figure or the ground follows the finger. |
| Two fingers together | Slide. The point under the fingers stays under them. |
| Pinch | Zoom about the point between the fingers. Starts after a change of 12 %, then counts from the start. |
| Twist | Turn the heading. Starts after 0.22 rad (12.6 degrees). |
| Double tap on something | That point goes to the centre and becomes the pivot (0.8 s in a place). |
| Double tap beside the figure | The start view (figure pages only). |
| Tap | Place: set the pivot. Figure: the page may use it (push Ana); it waits until it cannot be a double tap. |
| Long press | Place: what is here. Figure: nothing. |
| Right, Shift or Ctrl drag | Slide. |
| Mouse wheel | Zoom about the pointer. |
| Trackpad | Two fingers slide, pinch zooms about the pointer. |
| Arrows or W A S D | Slide. Q and E turn, + and - zoom, Escape leaves. |
| Figure pages also | Shift + arrows turn and tilt, 0 start view, F face. |

Rules for all:

- A new touch, wheel or key stops any motion that is still going.
- After a release the motion dies away (time constant 0.35 s). A finger that stopped first leaves nothing.
- When one of two fingers lifts, the last finger does nothing. This prevents a jump.
- Reduced motion: no glide; a flight becomes a jump.
- The page never zooms or scrolls from a gesture on the canvas: load `docs/studies/picture-house/gestures.css` and
  `gestures.js` (rules: [goose-visual-studies](../goose-visual-studies/SKILL.md#pinches-stay-in-the-demo)).
- Each important view has a button too ("See the face", "Whole body"). A gesture is never the only way.

## Which implementation

| View | Code | Pivot |
|---|---|---|
| A place: ground, buildings, globe | `src/navigation.js` + `nav-math.js` | any picked point; slide over the ground |
| One figure that moves | `docs/studies/faces/orbit.js` | the centre of the picture; follows the body or the head; slide in the plane of the picture |

The two differ in one point on purpose: a slide on a place moves over the ground, a slide on a figure moves in the
picture, because the usual wish there is "bring the face to the middle".

## Use orbit.js

```js
import { orbit, buttons } from '../faces/orbit.js?v=1'
const cam = orbit(T, canvas, camera, { yaw: .3, pitch: .1, far: 4, face: 1, pick: () => [mesh], body: () => hips(), head: () => face() })
buttons(cam, $('#face'), $('#whole'))      // the pressed button shows which part the view follows
cam.draw(dt, width, height)                // once for each picture, before render
```

`body()` and `head()` return points in the world, for each picture. The view follows the chosen one softly, and the slide
stays relative to it. So a dancer's face stays in the centre while the dancer moves. The file header lists all options.
Raise `?v=` in every page that imports it after a change.

## Test

- Rules and place geometry: `node --test tests/navigation.test.js tests/nav-drive.test.js tests/xr-navigation.test.js` (needs `three`).
- Gestures of a page: send real touch points with CDP `Input.dispatchTouchEvent` and read `cam.view` and `cam.pivot` from the
  page's test hook (`__dance.cam`, `__ana.cam`, `__hands.cam`, `__faces.cam`). One finger must change only yaw and pitch, a slide only
  the pivot, a pinch only the distance (and a little pivot), a twist only yaw.
- Software rendering of strand hair takes seconds for one picture. Two CDP taps can then be too far apart for a double tap;
  send pointer events inside the page for that check.

Not done yet: not tried with a finger on a real phone (2026-12-22). Moglob's worlds and Ana's pages use the shared rules.
Older studies under `docs/studies/picture-house`, the tongue page, the chance cube and the Drift City expedition still have
their own code. Background and reasons of the table: [`docs/navigation-20261215.md`](../../docs/navigation-20261215.md).
