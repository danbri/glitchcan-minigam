//! A second, stationary container. Both the sensor and contact solver see its
//! five walls. The trained policy still controls the approach, grasp and lift.
use super::*;

#[no_mangle]
pub extern "C" fn bin_basket(x: f64, z: f64, width: f64, span: f64, rim: f64) {
    let s = &mut app().env.sim;
    let mut basket = s.case;
    basket.near = x - width / 2.;
    basket.side = z;
    basket.width = width;
    basket.span = span;
    basket.rim = rim;
    basket.depth = rim - 0.025;
    s.walls = walls(&s.case);
    s.walls.extend(walls(&basket));
}

// Hand centre, velocity, finger pressure and thumb pressure. No object IDs.
#[no_mangle]
pub extern "C" fn bin_palm(index: usize) -> f64 {
    let e = &app().env;
    let s = &e.sim;
    let point = s.grip();
    match index {
        0..=2 => point[index],
        3..=5 => s.speed_at(PALM, point)[index - 3],
        _ if e.cut == Cut::Touch => 0.,
        6 | 7 => {
            // Suppress finger-on-finger pressure using paired skin contacts.
            // An edge, a scrap of paper and the core all register here.
            let fingers = rummage::d3::hand::HANDS[0].segments();
            let group = if index == 6 {
                &fingers[..12]
            } else {
                &fingers[12..15]
            };
            s.contacts
                .iter()
                .filter(|c| group.contains(&c.a) && !fingers.contains(&c.b))
                .map(|c| c.lam[0] * s.model.dim.mass / DT)
                .sum()
        }
        _ => 0.,
    }
}

// Guide a loaded hand above the remembered opening. Convert the desired
// corrective force to effort via the arm Jacobian, then the usual muscle
// allocator. This never applies an external force to the hand or the core.
#[no_mangle]
#[allow(static_mut_refs)]
pub extern "C" fn bin_carry(x: f64, z: f64, steer: f64, open: f64, relax: f64) {
    let a = app();
    if a.env.fell || a.env.sim.fallen() || a.mode != 0 {
        return bin_step();
    }
    let Some(p) = (unsafe { PI.as_ref() }) else {
        return bin_step();
    };
    if !a.env.sim.finite() {
        return;
    }
    let e = &mut a.env;
    e.t = e.t.min(LIMIT - 1);
    let mut obs = [0f32; NMOST];
    let obs = &mut obs[..p.nobs()];
    p.sense(e, obs);
    a.tr.flat = e.cut == Cut::Flat;
    p.run(obs, &mut a.tr);
    let mut u = drive(&a.tr.out()[..NACT]);
    Brain::mind(e, a.tr.out());
    let s = &e.sim;
    let g = s.grip();
    let velocity = s.speed_at(PALM, g);
    let mut force = sub(mul(sub([x, g[1], z], g), 135.), mul(velocity, 16.));
    force[1] = 0.;
    let force = mul(force, steer.clamp(0., 1.) * (14. / len(force).max(14.)));
    let wrench = Sf {
        n: cross(sub(g, s.x), force),
        f: force,
    };
    let mut extra = [0.; NJ];
    for j in ARM..ARM + 4 {
        extra[j] = s.kin.s[j + 6].dot(wrench);
    }
    let mut idle = a.picker.relax(s);
    for j in HAND..HAND + 3 {
        idle[j] = 2. * (0.12 - 0.50 * (1. - relax) - s.as_two(j).0);
    }
    let release = drive(&as_action(e, &idle));
    for m in 0..BM {
        let amount = if (HAND..HAND + 3).contains(&(m / 2)) {
            open
        } else {
            relax
        };
        u[m] += amount.clamp(0., 1.) * (release[m] - u[m]);
    }
    e.glance = Some([x, 0.50, z]);
    e.step(&u, &extra);
}
