// The muscles of her voice as parts of the layer "Voice muscles": names and numbers only. Forms and movement: voice-forms.js. Drawing: voice-muscles.js. Record: docs/voice-muscles-20261229.md.
// [number of the row in person-layers.js, id, name]. Never use a number again.
export const VOICE_MUSCLES = Object.freeze([
  [85, 'tongue', 'Tongue, own muscles and surface'],
  [86, 'genioglossus', 'Tongue forward (genioglossus)'],
  [87, 'hyoglossus', 'Tongue down (hyoglossus)'],
  [88, 'styloglossus', 'Tongue up and back (styloglossus)'],
  [89, 'mylohyoid', 'Floor of the mouth (mylohyoid)'],
  [90, 'geniohyoid', 'Tongue bone forward (geniohyoid)'],
  [91, 'stylohyoid', 'Tongue bone up and back (stylohyoid)'],
  [92, 'palate', 'Soft palate'],
  [93, 'levatorveli', 'Lifts the soft palate (levator veli palatini)'],
  [94, 'thyrohyoid', 'Lifts the larynx (thyrohyoid)'],
  [95, 'sternothyroid', 'Lowers the larynx (sternothyroid)'],
  [96, 'cricothyroid', 'Makes the pitch higher (cricothyroid)'],
  [97, 'vocalfolds', 'Vocal folds (thyroarytenoid)'],
  [98, 'foldsshut', 'Shuts the vocal folds (arytenoid muscles)'],
  [99, 'foldsopen', 'Opens the vocal folds (posterior cricoarytenoid)'],
])
export const VOICE_IDS = Object.freeze(VOICE_MUSCLES.map(([, id]) => id))
