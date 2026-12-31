//! Ana in three dimensions: free pelvis, two legs, muscle pairs, a bin and loose objects. See docs/people-body/rummage-ana.md.
pub mod math;
pub mod body; pub mod hand; #[cfg(feature = "hands")] pub mod bench;
#[cfg(feature = "hands")] pub mod play;
pub mod people;
#[cfg(feature = "hands")] pub mod passive;
pub mod world;
#[cfg(feature = "paths")] pub mod paths;
pub mod task;
pub mod eye;
pub mod pose;
pub mod mood; pub mod brain; pub mod trial;
pub mod step;
pub mod human;
pub mod fall;
pub mod felt; pub mod comfort;
pub mod ears; pub mod pulse; pub mod bar; pub mod band; // hearing and the sense of the beat, and music for practice (docs/people-body/dance.md)
pub mod synth; pub mod book; pub mod tune; // music for the page (docs/people-body/dance-music.md)
pub mod dance; pub mod cells; pub mod turn; pub mod teach;
pub mod orchard; // one apple on a branch (docs/people-body/orchard-pick.md)
#[cfg(any(feature = "paths", feature = "hands"))] pub mod walk;
#[cfg(any(feature = "paths", feature = "hands"))] pub mod drill;
#[cfg(feature = "hands")] pub mod fingers;

#[cfg(feature = "hands")] pub mod stretch;
pub mod motor;
pub mod terrain;
#[cfg(feature = "hands")] pub mod trail;
#[cfg(feature = "hands")] pub mod rise;
#[cfg(feature = "hands")] pub mod motor_frame;
#[cfg(feature = "hands")] pub mod gpu_anatomy;
#[cfg(feature = "hands")] pub mod mass_motion;
