const freeWalk='carriers.html?walk=free&figure=II&angle=0&compliance=1.65'

// Every visitor sees this running order. The same list builds the downloadable print.
export const films = [
  ['reply','The reply','Eight early silhouettes exchange a greeting.','05-figures/shadows.html','reply.mp4','reply.jpg','figures-reply.mp4','19 s'],
  ['shift','The weight of a hand','Crumb leans back to lift a 35.5 kg parcel. Compare a 0.78 s shift with a 1.20 s shift.','05-figures/plate.html','shift.mp4','shift.jpg','Crumb-the-weight-of-a-hand.mp4','16 s'],
  ['glass','Through the floor','Look up through glass as Crumb presses down in four pairs of reaches. One ends in a new failure.','05-figures/press.html','press.mp4','press.jpg','Crumb-through-the-floor.mp4','24 s'],
  ['pressure','The other hand','One lift, two knee guides. Follow the pressure under the knuckles.','05-figures/drive.html','drive.mp4','drive.jpg','Crumb-the-other-hand.mp4','12 s'],
  ['step','The last step','The ground stops moving. Why does the hand keep rising?','05-figures/swing.html','swing.mp4','swing.jpg','Crumb-the-last-step.mp4','12 s'],
  ['catch','Forty-six millimetres','Two arms reach for the same weight. Only one catches it.','05-figures/grip.html','grip.mp4','grip.jpg','Crumb-forty-six-millimetres.mp4','12 s'],
  ['lamp','Wire wool','A light passes over the scratches.','02-metal/index.html','lamp.mp4','lamp.webp','metal-moving-light.mp4','2 s'],
  ['plant','A hand on the paving','Crumble rolls a hand onto the street.','03-hand/index.html','rolling/plant.mp4','rolling/poster.jpg','crumble-hand-plant.mp4','4 s'],
  ['turn','Red enamel','A turntable under a fixed light.','02-metal/index.html','turn.mp4','after-pack.webp','metal-enamel-turntable.mp4','3 s'],
  ['lift','The arm rises','An early shoulder study in three layers.','05-figures/index.html','lift.mp4','lift.png','figures-arm-lift.mp4','5 s'],
  ['return','On the return','Crumb lets the bot go by. Watch the hand as the bot comes back.','05-figures/delivery.html?rack=1&carry=1','return.mp4','return.jpg','Crumb-on-the-return.mp4','12 s'],
  ['recovery','After the stop','The player keeps pushing as the walker brakes. Follow the trail of the left ankle from two angles.','05-figures/recovery.html','recovery.mp4','recovery.jpg','Lucid-Goose-after-the-stop.mp4','24 s'],
  ['descent','Time to land','Follow three landings from two angles. Compare the briefest force peaks with the weight each foot carries over 50 milliseconds.','05-figures/descent.html','descent.mp4','descent.jpg','Lucid-Goose-time-to-land.mp4','24 s'],
  ['entry','The first frame','Compare a sudden arrival with a second of warning. Watch for the slide under the planted foot and the later spike in force.','05-figures/entry.html','entry.mp4','entry.jpg','Lucid-Goose-the-first-frame.mp4','24 s'],
  ['strike','Eleven milliseconds','Crumb bats a serve back to the moving bot in one shot. At impact, each frame shows one step of the simulation.','05-figures/delivery.html?volley=1','volley.mp4','volley.jpg','Crumb-eleven-milliseconds.mp4','7 s'],
  ['weight','Twelve walks','Twelve adults walk twice in step. Compare empty hands with ten kilograms split between them.','05-figures/carriers.html','carriers.mp4','carriers.jpg','Lucid-Goose-twelve-walks.mp4','24 s'],
  ['inertia','After the step','Two views show the same walk at half speed. On the right, the skin moves locally and settles after each step.','05-figures/'+freeWalk,'after-step.mp4','after-step.jpg','Lucid-Goose-after-the-step.mp4','18 s']
].map(([id,title,description,page,file,still,name,time])=>{
  const dir='../'+page.slice(0,page.lastIndexOf('/')+1)
  return {id,title,description,page,file,name,time,url:dir+file,image:dir+still}
})

const studio='studio.html'
const ape='ape-bones.html'
export const studies=[
  'Two adults',
  ['free','Free walk','Compare the same joint movement in both views. Watch the free arm swing and the shoulder tilt as each foot takes weight.',freeWalk,'after-step.jpg'],
  ['turns','Taking turns','Two new sitters in both roles, viewed from two angles.','recast.html','recast-front-1.png'],
  ['carriers','The same weight','Compare the same adult with and without downward force on the palms. Choose from twelve adult profiles and set arm strength separately.','carriers.html','carriers.jpg'],
  ['landing','The first 200 milliseconds','Slow a loaded step down 30 times. Compare the left sole and the force under both feet.','landing.html','landing.jpg'],
  ['shadow','Shadow theatre','Change the light over eight bodies.','shadows.html','shadow-surface-turn.png'],
  ['lead','Who goes first?','Cast the greeting and scrub through the exchange.','shadows.html#reply','reply.jpg'],
  ['anatomy','The life room','Turn the original adult pair and peel back the layers.',studio+'?view=surface','surface.png'],
  ['shoulder','Under the shoulder blade','Turn to the back and follow the muscles.',studio+'?view=muscle&focus=back','back-muscle.png'],
  ['first','The first plates','Compare bones, muscle, fat and surface.','./','greeting.png'],
  ['build','Proportions','Compare the early variations at the same scale.','./#proportions','proportions.png'],
  ['arm','The moving shoulder','Trace the arm lift.','./#lift','lift.png'],
  ['blades','The scapula','Compare the back in three layers.','./#shoulders','back-skeleton.png'],
  ['heel','Heel lift','Locate the pivot under the forefoot.','./#heels','heel-raised.png'],
  'Crumb at human scale',
  ['volley','Return serve','Crumb bats a falling ball back to the moving bot. Serve, then Strike on green.','delivery.html?volley=1','volley.jpg'],
  ['gaze','Line of sight','Watch Crumb follow the case. Compare the first render, the concept and the new face.','gaze.html','gaze/after-three.jpg'],
  ['carry','Hold the weight','Lift a 2.5 kg case and throw to the bot. Try Moving rack to catch the handle on the move.','delivery.html?rack=1&carry=1','carry.jpg'],
  ['rack','Off the rack','Reach for the handle. Grip with five digits. Send a single parcel to the moving bot.','delivery.html?rack=1','rack.jpg'],
  ['delivery','Night delivery','Play as Crumb. Time a throw to a moving cargo bot.','delivery.html','delivery.jpg'],
  ['press','Through the floor','Compare four pairs of reaches and see how Crumb presses into the floor.','press.html','press.jpg'],
  ['plate','Taking the weight','Turn the 3D ape and see which pads carry the load.','plate.html','plate-both-4.jpg'],
  ['crumb','The knuckle walk','Start the treadmill and orbit the ape.',studio,'ape.jpg'],
  ['reach','The reach','Move a hand off the ground.',studio+'?task=reach','stride.jpg'],
  ['hold','A high hold','Inspect the weight shift before the reach.',studio+'?task=hold&posture=high','high-shift.jpg'],
  ['bones','Gorilla or giant?','Change the length of the arm.',ape,'ape-bones.png'],
  ['support','Under gravity','Compare hand support across four body plans.',ape+'#support','profile.jpg'],
  ['balance','The supporting hand','Follow a 35.5 kg lift at three control rates.',ape+'#balance','hold.jpg'],
  ['brake','Which foot was down?','Stop the belt at four points in a stride.',ape+'#braking','high-neutral.jpg'],
  ['hip','Hip flexion','Compare the pull before and after moving an attachment.',ape+'#hip','hip-flexor.svg'],
  ['tendons','A guide at the hinge','Replay the wrist and knee. Watch the direction of pull.','tendons.html','hip-roots.svg'],
  ['drive','The other hand','Scrub the lift and change the knee guide at the same instant.','drive.html','drive.jpg'],
  ['swing','The last step','Compare five ways to stop and take weight.','swing.html','swing.jpg'],
  ['grip','Forty-six millimetres','Freeze the catch and change the wrist command.','grip.html','grip.jpg'],
  'The giant in Docklands',
  ['hand','A hand on the paving','Look under the palm at street level.','../03-hand/','../03-hand/rolling/paving-277.jpg'],
  ['stomp','The missing 0.8 seconds','Scrub from first contact to the dust cloud.','../03-hand/stomp.html','../03-hand/street-246.jpg'],
  ['ankle','The early footfall','Compare the original and revised step.','../04-ankle/','../03-hand/rolling/street-277.jpg'],
  'Cloth, light and metal',
  ['canvas','Under canvas','Follow the sag between seams from concept to game.','../01-canvas/','../01-canvas/concept.jpg'],
  ['metal','Hard wear','Inspect the cuts in the topcoat.','../02-metal/','../02-metal/after-pack-rake.webp'],
  ['distance','One red pack','Compare outlines in each eye at two distances.','../02-metal/distance/','../02-metal/phone-pack.webp'],
  ['fade','One frame too soon','Watch the collar flash as detail fades in.','../02-metal/distance/fade/','../02-metal/wire-shell.webp']
].map(item=>{
  if(typeof item==='string')return item
  const [id,title,description,page,still]=item
  return {id,title,description,url:'../05-figures/'+page,image:'../05-figures/'+still}
})
const git='https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/docs/'
export const lab=[
  'Lucid Goose',
  {id:'tour',title:'South Dock · Archive',description:'A 12-second tour of the former cinema at Canary Wharf.',url:'south-dock.mp4',name:'South-Dock-Picture-House.mp4'},
  {id:'log',title:'In the workshop',description:'The full worklog, earlier scenes and playable routes.',url:'../../../worklog.html'},
  'On GitHub',
  ...[
    ['The physical character','Bones, joints, soft tissue and internal signals.','physical-characters-20261216'],
    ['From the screen and back','How a generated still becomes a test in the engine.','visual-studies'],
    ['Inside the sprint','Decisions, measurements and open questions.','sprint-20261216'],
    ['A shared body','The people in the Canary Wharf crowd.','people-body-20261216'],
    ['Four points of contact','The fox in stance and flight.','fox-body-20261216'],
    ['Scenes within scenes','How the compositor works.','compositor-20261215'],
    ['The headset','Performance and WebXR on Quest.','quest-webxr-20261214']
  ].map(([title,description,file])=>({title,description,url:git+file+'.md',external:true}))
]

export function thumbnail(item) {
  return item.image.endsWith('.svg') ? item.image : 'thumbs/' + item.id + '.webp'
}
