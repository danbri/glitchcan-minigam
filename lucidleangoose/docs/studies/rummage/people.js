// The twelve adults. Written by: people3 json (rummage/src/d3/people.rs). look: the everyday clothes of scripts/heath-presets.mjs (a choice).
const ALL = [
  {name: "Ana", form: "F", age: 31, tall: 1.793, mass: 74, len: 1, shape: [-49.0, 0.957, 1.045, 0.948, 0.94, 1.035, 0.95, 1.055]},
  {name: "Anya", form: "F", age: 24, tall: 1.611, mass: 50.9, len: 0.92, shape: [-91.0, 0.91, 0.92, 0.94, 0.93, 0.93, 0.9, 0.89]},
  {name: "Nell", form: "F", age: 35, tall: 1.813, mass: 80.7, len: 0.96, shape: [47.0, 1.08, 1.12, 0.98, 1.02, 1.06, 1.12, 1.18]},
  {name: "Jules", form: "F", age: 46, tall: 1.624, mass: 68, len: 0.91, shape: [-57.0, 0.95, 0.99, 1.16, 1.15, 1.01, 1.13, 1.03]},
  {name: "Ruth", form: "F", age: 58, tall: 1.685, mass: 88.8, len: 0.93, shape: [-30.0, 0.98, 1.09, 1.21, 1.42, 1.15, 1.16, 1.17]},
  {name: "Alma", form: "F", age: 76, tall: 1.616, mass: 56.6, len: 0.875, shape: [5.0, 1.03, 0.95, 1.05, 1.09, 1.03, 1.0, 1.01]},
  {name: "Eli", form: "M", age: 22, tall: 1.717, mass: 63.5, len: 0.97, shape: [-55.0, 0.97, 0.9, 0.93, 0.9, 0.93, 0.9, 0.85]},
  {name: "Leon", form: "M", age: 28, tall: 1.825, mass: 86.8, len: 1, shape: [0.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0]},
  {name: "Omar", form: "M", age: 41, tall: 1.805, mass: 99, len: 1, shape: [-20.0, 0.98, 1.16, 1.0, 1.04, 1.15, 1.16, 1.2]},
  {name: "Robin", form: "M", age: 52, tall: 1.816, mass: 117.7, len: 0.98, shape: [28.0, 1.03, 1.11, 1.13, 1.34, 1.12, 1.12, 1.14]},
  {name: "Ian", form: "M", age: 67, tall: 1.917, mass: 92, len: 1.01, shape: [73.0, 1.09, 0.97, 1.02, 0.98, 0.96, 0.97, 0.92]},
  {name: "Finn", form: "M", age: 78, tall: 1.642, mass: 86.2, len: 0.94, shape: [-78.0, 0.93, 1.04, 1.11, 1.29, 1.06, 1.06, 1.02]}
]
const LOOK = { Anya: 'denim', Nell: 'breton', Jules: 'crew', Ruth: 'cardigan', Alma: 'parka', Eli: 'hoodie', Leon: 'oxford', Omar: 'blouson', Robin: 'rollneck', Ian: 'overshirt', Finn: 'henley' }
// The last three shape numbers: cheek, jaw and nose of the picture (heath-presets.mjs). They have no physics.
const FACE = { Ana: [.965, .942, 1.045], Anya: [.96, .94, 1.04], Nell: [1.01, .98, .96], Jules: [1.04, .97, 1.06], Ruth: [1.06, 1.14, .93], Alma: [.94, 1.06, .92], Eli: [.96, .91, 1.04], Leon: [1, 1, 1], Omar: [1.04, 1.08, 1.06], Robin: [1.07, 1.11, .96], Ian: [.95, .92, 1.09], Finn: [1.08, 1.04, .91] }
// Complexion, hair dye and hair contrast: `complexion` in scripts/heath-faces.mjs. Leon keeps the colours of the source.
const SKIN = { Robin: [1.16, 1.01, .93], Ruth: [.66, .4, .31], Eli: [.81, .6, .47], Anya: [1.21, 1.1, .99], Nell: [.39, .22, .16], Omar: [.53, .37, .28], Jules: [1.02, .84, .73], Ian: [1.28, 1.16, 1.12], Alma: [.52, .31, .22], Finn: [1.16, .95, .88] }
const HAIR = { Robin: [.86, .61, .48, .82], Ruth: [.89, .85, .88, .59], Eli: [.48, .38, .35, 1.2], Anya: [1.85, .9, .57, .85], Nell: [.28, .30, .36, 1.16], Omar: [.38, .30, .24, 1.21], Jules: [.62, .46, .42, 1], Ian: [1.62, 1.42, 1.22, .6], Alma: [1.23, 1.13, 1.05, .59], Finn: [1.68, 1.59, 1.55, .57] }
ALL[0].skinAge = ALL[0].age; ALL[0].age = 33 // Ana is 33 (decision of 23 December 2026). skinAge, and the age in people.rs, only feed the skin, the blinks and the strength; they stay, so that she looks and moves as before.
for (const p of ALL) { p.look = LOOK[p.name]; p.skin = SKIN[p.name]; p.hair = HAIR[p.name]; p.shape = [...p.shape, ...FACE[p.name]] }
// Only Ana is shown (owner, 2026-12-22: "Suspend all characters except Ana as they are lower quality"). To show others again, add their names. Ana must stay the first: the index is also the index of the body in the simulation.
const SHOWN = ['Ana']
export const EVERYONE = ALL, PEOPLE = ALL.filter(p => SHOWN.includes(p.name))
if (PEOPLE.length < 2) for (const e of globalThis.document?.querySelectorAll('#who, label[for=who]') ?? []) (e.closest('label') ?? e).style.display = 'none' // no choice of person
