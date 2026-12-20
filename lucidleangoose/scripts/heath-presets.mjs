// Slider multipliers in the seven regions of reflex-tissue.js. The fitted
// mesh's rest thickness in heath-human.mjs stays fixed when presets change.
export const presets={
  kit:{
    M:{kg:109,impulse:22,depth:{thigh:.65,calf:1,arm:.25,abdomen:.75,glutes:.25,jaw:1.35,chest:.75}},
    F:{kg:109,impulse:22,depth:{thigh:.25,calf:.70,arm:.55,abdomen:.85,glutes:.25,jaw:1.30,chest:.85}}
  },
  human:{
    M:{kg:110,impulse:20,depth:{thigh:1,calf:1.5,arm:1.3,abdomen:.7,glutes:1,jaw:1.7,chest:.7}},
    F:{kg:110,impulse:20,depth:{thigh:1.05,calf:1.75,arm:2.2,abdomen:.65,glutes:1.05,jaw:1.8,chest:1.25}}
  }
}
