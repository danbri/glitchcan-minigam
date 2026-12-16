oooOO`
// One Earth: a first story that ties Lucid Goose's places together. Greenland Dock (the whale), Ken Wood (the fox
// fight), the cab rank at Canary Wharf (Parkie 17), Earth -1 (east and west flipped, the deranged Parkie), three
// Earth -1 achievements in steps, and at the end the gate to the wizard battle. Stromboli and Squibb are a side trip.
// Since 2026-12-16 (docs/multiverse-20261215.md section 0h, owner: "Which earth- sure") the wizard battle and
// Squibb's home of fire are on Earth -1: the story crosses there (# goose.body: earth-1) before it goes to them.
// Owner, 2026-12-15: "a mirrored glitchiverse earth-1 where east and west are flipped and canary wharf has a
// derranged parkingbot and fink games ultimately tie it together ... wizard battle is also canary wharf for those
// ready to see it"; "Re reversed glitchy earth-1 in games we'll want to allow user to flip it back via achievements".
//
// In the foafos story runner the WORLD tag below opens Lucid Goose beside the story (registry row: goose,
// inklet/finkapp/apps/goose.jsonld; the page's adapter: lucidleangoose/src/fink-world.js). Tags for the world:
//   # goose.place: <id>          travel (greenland-dock, ken-wood, cab-rank, cab-rank-1, wizard-battle, stromboli)
//   # goose.body: earth|earth-1  cross between Earth and the mirrored Earth -1
//   # goose.event: <scene>.<event>   start a placed scene's event (whale.breach, fox-fight.bout ...)
//   # scene: <knot>              the knot the world may re-enter when it sees an event (story:steer)
// Variables both ways (the broker checks the row's lists): the story sets ready_for_wizards and the earth1_*
// achievements, and the world follows them; the world sets goose_here, goose_body and the saw_* variables.
// Every world event has a text route here (the story-game-sync skill): the story finishes with no world at all.
// Design: lucidleangoose/docs/multiverse-20261215.md, section 0e.
# title: One Earth
# WORLD: goose place=greenland-dock
// written by the world
VAR goose_here = ""
VAR goose_body = "earth"
VAR saw_breach = false
VAR saw_bout = false
VAR saw_clash = false
VAR woke_squibb = false
// read by the world: the gate and Earth -1's achievements (lucidleangoose/src/engine/earth-mirror.js)
VAR ready_for_wizards = false
VAR earth1_righted = false
VAR earth1_clear = false
VAR earth1_calm = false
// the gateway at the rank (lucidleangoose/src/engine/gateway.js): shut while this story runs, until Parkie tells you
// about the other rank; then tapping Parkie in the world offers the crossing too
VAR parkie_gate = false
// the story's own
VAR met_parkie = false
VAR parkie_tip = false
VAR read_plate = false
VAR squibb_coal = false
VAR shouted = false

-> dock

=== dock ===
# scene: dock
# goose.place: greenland-dock
{
- dock == 1:
    You stand on the lock gate at the east end of Greenland Dock, in Rotherhithe. The lock keeper says a humpback whale came up the Thames on the morning tide and swam in here before the gates shut. It has not come up since.
- else:
    You are back on the lock gate at Greenland Dock.
}
{saw_breach: The whale came up beside the lock. Its whole body left the water and it fell back on its side. The spray soaked the gate, and the moored boats are still rocking.}
+ {not saw_breach} [Wait on the gate and watch the water] -> dock_wait
+ {saw_breach} [Go north to Hampstead Heath] -> heath

=== dock_wait ===
# goose.event: whale.breach
~ saw_breach = true
You wait ten minutes with your hands on the cold rail. A dark back breaks the surface by the lock, and the whale drives itself up into the air, grey and crusted with barnacles.
-> dock

=== heath ===
# scene: heath
# goose.place: ken-wood
{
- heath == 1:
    You walk up from Kenwood House into Ken Wood, on the north edge of Hampstead Heath. A keeper told you two foxes share this glade, a heavy red dog fox and a small silver vixen, and that they fight over it most evenings.
- else:
    You are in the glade in Ken Wood.
}
{saw_bout: The foxes met in the leaf litter, up on their hind legs, mouths wide, screaming at each other. When it was over they went back into the trees, one to each side of the glade.}
+ {not saw_bout} [Stand still at the edge of the glade] -> heath_wait
+ {saw_bout} [Take the Tube east to Canary Wharf] -> rank

=== heath_wait ===
# goose.event: fox-fight.bout
~ saw_bout = true
You keep still and let your breath go quiet. The red fox comes out first. The vixen meets it in the middle of the glade.
-> heath

=== rank ===
# scene: rank
# goose.body: earth
# goose.place: cab-rank
~ met_parkie = true
{
- rank == 1:
    You come up out of the station beside One Canada Square. At the cab rank a teal robot as tall as you stands on one good leg and one bent strut, with a stop paddle in its claw. The plate on its hood says 17. This is Parkie, the rank marshal.
    "Queue on the left," Parkie says. "One at a time."
- else:
    You are at the cab rank. Parkie 17 waves a cab into slot three.
}
+ {not parkie_tip} [Ask Parkie why it limps] -> parkie_lamp
+ {not woke_squibb} [Ask Parkie about the dragon over the towers] -> squibb_ask
+ [Ask Parkie about the other rank] -> other_rank

=== parkie_lamp ===
~ parkie_tip = true
"A cab reversed into me the year they built me," Parkie says. "Strut never came straight." Its amber beacon stutters, and it hits the lamp with the flat of its paddle. "My lamp is fine. It is FINE."
It hums a low note, and the lamp holds steady.
"Forty years," it says. "A low note. Nobody else knows that."
-> rank

=== squibb_ask ===
"Green dragon," Parkie says. "Flies patrol over the towers every night. Goes home south to a volcano. Stromboli, the one on the other side of the mirror. Leaves scorch on my kerb."
+ [Follow the dragon south to Stromboli] -> hearth
+ [Stay at the rank] -> rank

=== hearth ===
# scene: hearth
# goose.body: earth-1
# goose.place: stromboli
{
- hearth == 1:
    You follow the scorch marks between two cabs, and the light goes out and comes back. You stand on the crater terrace of Stromboli on the far side of the mirror, off the north coast of Sicily. Every few minutes the summit vents above you throw red rock into the air with a bang. At your feet a shaft goes down into the ash, and hot air comes up out of it.
- else:
    You are on Stromboli's crater terrace, beside the shaft.
}
{woke_squibb: Down in the chamber under the terrace, Squibb lies beside a pool of lava with its head up, watching you. Nine embers glow in a ring on the floor.}
+ {not woke_squibb} [Climb down the shaft] -> hearth_down
+ {woke_squibb and not squibb_coal} [Ask Squibb for one of its embers] -> coal
+ [Go back to the cab rank at Canary Wharf] -> rank

=== hearth_down ===
# goose.event: squibb-hearth.wake
~ woke_squibb = true
You climb down two hundred metres of warm basalt into a chamber lit orange from below. Something big moves by the lava. Squibb lifts its head and looks at you.
-> hearth

=== coal ===
~ squibb_coal = true
You hold out your hand. Squibb looks at it, and at you, and pushes one ember across the floor with its snout. The ember is hot to look at and only warm to hold.
-> hearth

=== other_rank ===
~ parkie_gate = true
Parkie's eye bars narrow. "There is no other rank," it says. "There is a rank on the other side of the mirror, where east is west. Unit 17 there has not been oiled in forty years. Do not go there."
+ [Go through anyway] -> cross
+ [Stay on this side] -> rank

=== cross ===
# goose.body: earth-1
# goose.place: cab-rank-1
You step between two waiting cabs and come out at the same rank, the wrong way round. The towers that stood on your left now stand on your right, and the station sign reads backwards.
Parkie 17 is here too, brown with rust, three new dents in its hood. Its beacon flickers on and off.
"Closer. Closer. Too close," it says. "Queue on the right. The other right."
-> minus

=== minus ===
# scene: minus
# goose.place: cab-rank-1
{not earth1_righted: East and west are swapped here. The street names on the signs read backwards.}
{earth1_righted and not earth1_clear: The streets lie the right way round now, but the air still tears: bands of the view slide sideways and snap back.}
{earth1_clear and not earth1_calm: The air is clear. Parkie stands in the road with its paddle up and waves a cab in and out of slot nine.}
{earth1_calm: Parkie stands at the kerb with its paddle down, and the cabs wait in line.}
+ {not earth1_righted} [Read Parkie's number plate aloud] -> plate
+ {earth1_righted and not earth1_clear} [Pay at the machine] -> pay
+ {earth1_righted and not earth1_clear and squibb_coal} [Hold up Squibb's ember where the air tears] -> burn
+ {earth1_clear and not earth1_calm and parkie_tip} [Hum Parkie a low note, the one Parkie 17 hums at home] -> hum
+ {earth1_clear and not earth1_calm and not shouted} [Tell Parkie to calm down] -> shout
+ {earth1_calm} [Ask Parkie what it is pointing at] -> ready
+ [Go back through to Earth] -> rank

=== plate ===
~ read_plate = true
The plate on Parkie's hood says 71: the digits of 17, reflected.
+ ["Seventy-one."] -> plate_wrong
+ ["Seventeen."] -> plate_right

=== plate_wrong ===
"Seventy-one is me," Parkie says. "Who parked me?"
-> minus

=== plate_right ===
~ earth1_righted = true
"Seventeen," you say.
Parkie's eye bars open wide. "Seventeen is me," it says. The rank goes dark around you for a second, and when you can see again the towers stand on your left, where they belong.
-> minus

=== pay ===
~ earth1_clear = true
"Pay at the machine," Parkie says. "The machine is me." You feed a coin into the slot under its display. A ticket comes out with today's date printed the right way round, and the torn bands in the air close up one by one.
-> minus

=== burn ===
~ earth1_clear = true
You hold the ember up at arm's length. Where its heat reaches, the torn bands of air close like a zip. Parkie watches the ember go back into your pocket.
-> minus

=== shout ===
~ shouted = true
"Calm down," you tell it.
"Calm. Calm. Calm is the other way," Parkie says, and hits its own lamp. The beacon stutters faster. Parkie 17 on the other side may know what helps.
-> minus

=== hum ===
~ earth1_calm = true
You hum the note Parkie hummed to its lamp, low and steady. Parkie stops with the paddle half raised. Its beacon stutters twice and holds.
"Queue on the left," it says. "One at a time." It lowers the paddle and waves the first cab into slot one.
-> minus

=== ready ===
# goose.body: earth-1
# goose.place: cab-rank-1
~ ready_for_wizards = true
Parkie 17 looks at you and at the rust on your sleeve.
"You read my plate. You hummed my note," it says. It points its paddle up at the roof of Bank East. "Something up there. Two of them. Ice and fire. Only on this side of the mirror. Not everyone sees it. You will."
+ [Go up to the roof of Bank East] -> wizards

=== wizards ===
# scene: wizards
# goose.body: earth-1
# goose.place: wizard-battle
{wizards == 1: You come out on the roof of Bank East. Two wizards face each other across the roofs: Frost in blue, Ember in red. Rooks circle over both of them in two black flocks.}
{saw_clash: Frost and Ember cast at the same moment. Ice and fire meet over the gap between the towers, and the rooks scatter.}
+ {not saw_clash} [Stay low and watch them] -> clash
+ {saw_clash} [Leave them to their duel] -> finish

=== clash ===
# goose.event: wizard-battle.clash
~ saw_clash = true
You crouch behind a vent housing. Frost raises a hand, and Ember answers.
-> wizards

=== finish ===
The whale is in Greenland Dock, the foxes are in Ken Wood, and Parkie 17 is at its rank on both sides of the mirror. On the far side of the mirror the wizards duel on over Bank East. You know where to find them all now.
-> END
`;
