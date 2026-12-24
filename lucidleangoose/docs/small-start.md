# A small start (2026-12-24)

What a phone downloads before Ana stands on the screen, measured on the public site (build J) with the real compression, `#ana?do=push`, 390 × 780:

| Part | MB |
|---|---|
| Main program, one file | 1.32 |
| Preview pictures of the menu (the menu is closed) | 0.55 |
| Face, clothes, skin, hair, body, her network and solver | 2.70 |
| Total | 4.57 |

Most of the main program was code of worlds that the person did not open: cities, animals, the dragon, the splat studio, the node editor.

## What changed

1. `src/worlds/index.js`: the code of a world loads when a person opens the world (`late`). The list of names, places and light settings stays in the main program, because the menu and the tools read it.
2. `src/main.js`: these parts load at their first use: the node editor, the splat studio and the splat bake, the dragon's file import, the entry of Drift City, and the link to a story (only in a story frame, `world=1`).
3. The pictures of the menu load when the menu opens (`loading = 'lazy'`).

The program that a visit to Ana needs at the start is now 0.78 MB in place of 1.31 MB (gzip, sum of all start files). With the pictures, a first visit downloads about 1.1 MB less.

## Rules

- A new world: write `build: late(() => import('./name.js'), 'name')` in the list. Do not import a world at the top of `main.js` or of a panel; one such line brings the whole world back into the start.
- What a panel needs from a world (a name, a number) goes into a small file without the world's code.
- The file for offline use packs all parts into one program (`scripts/offline.mjs`, `inlineDynamicImports`), so nothing loads later there.

## What is still in the start program

three.js (0.32 MB), the WebGPU stage of all worlds (`engine/field-gpu.js` and what it imports, 0.18 MB), the tools for agents (0.06 MB), the physics library cannon-es (0.06 MB; `engine/world.js` makes one for each world), the navigation, the compositor and the panels. The stage is the next large part: Ana draws with her own passes and needs only its device and its output.

## Check of 24 December 2026

24 addresses were opened in software WebGPU with the smaller start, and the frame beside a story in three forms. All worlds open, and the story frame works. One fault was found and corrected: `#nodes` and `?nodes` opened the node editor before its code was loaded ("is not a function"). `openNodes()` in `src/main.js` now loads the code itself, so every way in is safe. When a part becomes late code, look for each caller of its functions, not only for the button.
