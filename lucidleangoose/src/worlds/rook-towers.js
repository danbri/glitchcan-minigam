import { Vector3 } from 'three'

// Pad centres on the Docklands map extract (© OpenStreetMap contributors,
// ODbL 1.0, see public/london/credits.txt). Lots index map.json. Coordinates
// are world units, heights are metres above the 3.8 m quay. Keep the pad
// one metre above the roof, just clear of the parapet.
function tower(name, lot, height, x, z) {
  return { name, lot, height, position: new Vector3(x, (height * 10 + 38) / 100 + 0.1, z) }
}

// Approach the Wardian pair from the east, then turn up the waterfront.
// The lower intermediate roofs give a clear line around the taller towers.
export const towers = [
  tower('Bank West', 126, 153, -6.05, 25.37),
  tower('Bank East', 118, 153, -1.04, 26.1),
  tower('Wardian East', 1069, 183.7, -17.95, 37.28),
  tower('Wardian West', 1068, 167.6, -21.1, 40.3),
  tower('Westferry', 131, 140, -35.42, 32.05),
  tower('Middle Dock', 1102, 142.9, -36.55, 18.65),
  tower('Newfoundland', 1101, 218.6, -38.99, 10.53),
  tower('Landmark Pinnacle', 732, 233.5, -40.35, 23.75),
]
