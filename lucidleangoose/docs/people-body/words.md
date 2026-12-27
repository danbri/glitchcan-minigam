# The scene of Ana in words

Added on 24 December 2026. A person who does not see the picture gets the same facts as text.

- **Description of the scene:** the 3D view points with `aria-describedby` to one paragraph: who, where, what she does, the count of apples, and what the camera shows. It changes with the task, the place, the view and the count, and it is not a live line.
- **Live line:** the short state text of the task ("Reaching", "She has an apple", "She fell") goes to a polite live line. It is said only when the state has stayed for 0.8 s and the last words are 3 s old. A new number alone (the tempo) is not said. So quick changes do not flood a screen reader.
- **Speed button:** its name now starts with the visible text ("1×, playback speed"), so speech control finds it.

Code: `src/ana-words.js`, connected in `src/ana-controls.js`. Test: `tests/ana-words.test.js`. A new task or a new place needs its words there; the test fails without them.

Audit of the same day with axe-core 4 on the orchard page (390 × 780): all buttons have names, the keyboard reaches all of them in a sensible order, and all show a focus ring. Left as they are: the page blocks its own zoom by pinch because a pinch belongs to the 3D view (zoom by keyboard and by the system still works). Not done yet: a test by a person with VoiceOver or TalkBack.
