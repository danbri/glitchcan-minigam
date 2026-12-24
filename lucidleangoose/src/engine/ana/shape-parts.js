// The parts of Ana whose shapes a person can see and edit, as data for the shared list (person-panel.js), stage (ana-stage.js) and editor (main.js). Those files name no part of a body.
// Another figure gives its own table in the same form: world.shapeParts. No GPU and no DOM.
//   label, about: a row with a switch. on: what the switch sets; op: an operation on a layer { layer, op, set }, or bare: layers that go away.
//   edit: { label, title, needs, view, first, note }: a button that opens the node editor. needs: an operation that the picture must have while the part is edited. first: the node that is open at the start, { group, type }; none: no node.
//   off: layers that go away before (a layer id, or '*worn' for all that is worn), keep: except these. view: the view of the camera.
const FORM = Object.freeze({ layer: 'skin', op: 'form', set: { analytic: 1 } })
export const SHAPE_PARTS = Object.freeze([
  { id: 'field', needs: 'slice', label: 'Body: distance field', about: 'Distances kept in blocks near the surface. A plane cuts the body: a line each 5 mm, white on the skin', on: { layer: 'skin', op: 'slice', set: {} }, off: ['*worn'], view: 'whole', sliders: true },
  { id: 'body', needs: 'slice', off: ['*worn'], keep: ['underwear'], view: 'whole', edit: { label: 'Edit body', title: 'Edit the shapes of the body', first: { group: 'trunk', type: 'outline' }, note: 'The body comes from distance functions; the hands are still a mesh. A change shows on the skin and the underwear, not on the clothes.' } },
  { id: 'head', needs: 'form', label: 'Head: distance functions', about: 'The head from formulas, no mesh and no stored distance', on: FORM, view: 'face', edit: { label: 'Edit SDF', title: 'Edit the distance functions of the head', needs: FORM, note: 'The head comes from distance functions. Tap a shape in the picture to choose it.' } },
  { id: 'features', needs: 'form', label: 'Head: a colour for each part', about: 'Skull, brow, cheeks, nose, lips, jaw, ears and neck, each made of ellipsoids and round cones', on: { layer: 'skin', op: 'form', set: { analytic: 1, parts: 1 }, unset: { analytic: 1, parts: 0 } }, view: 'face' },
  { id: 'toes', needs: 'form', label: 'Toes: live shapes', about: 'Five toes as numbers. A change makes only the near blocks again', on: { bare: ['shoes'] }, off: ['shoes'], view: 'feet', back: 'whole', edit: { label: 'Edit toes', title: 'Edit the shapes of the toes', first: { group: 'toes' }, note: 'A change makes only the near blocks of both feet again. Tap a toe to choose it.' } },
])
/** The part that opens when a link or a tool names none. */
export const FIRST_PART = 'head'
