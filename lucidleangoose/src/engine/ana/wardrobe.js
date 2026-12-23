// What Ana can wear: one entry for each garment, and each goes with the others. The first of each row is what she wears at the start; the others are in the file of the orchard outfit (outfit.js), which loads when one of them is chosen.
// The rows have the names of the layers in person-layers.js. Record: docs/people-body/garments.md, "Orchard outfit".
export const WARDROBE = Object.freeze({
  shirt: { label: 'Shirt', choices: [['navy', 'Navy shirt'], ['linen', 'Linen shirt, sleeves rolled']] },
  trousers: { label: 'Trousers', choices: [['brown', 'Brown trousers'], ['jeans', 'Jeans']] },
  shoes: { label: 'Shoes', choices: [['black', 'Black shoes'], ['boots', 'Brown boots']] },
})
const rows = Object.entries(WARDROBE)
export const PLAIN = Object.freeze(Object.fromEntries(rows.map(([k, { choices }]) => [k, choices[0][0]])))
/** All garments of one place in one word, for the address. */
export const SETS = Object.freeze({ orchard: Object.freeze({ shirt: 'linen', trousers: 'jeans', shoes: 'boots' }) })
/** The text in an address (wear=orchard, wear=linen.jeans) as a full choice. A name that does not exist changes nothing. */
export function wearing(text) {
  const names = String(text ?? '').split('.'), out = { ...PLAIN, ...(SETS[names[0]] ?? {}) }
  for (const [k, { choices }] of rows) for (const n of names) if (choices.some(([id]) => id === n)) out[k] = n
  return out
}
/** The text for the address, or null for what she wears at the start. */
export function wearText(choice) {
  const other = rows.filter(([k]) => choice[k] !== PLAIN[k]).map(([k]) => choice[k]); if (!other.length) return null
  return Object.keys(SETS).find((s) => rows.every(([k]) => SETS[s][k] === choice[k])) ?? other.join('.')
}
